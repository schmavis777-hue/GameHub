const fs = require('fs');
const path = require('path');
const { parseVdf } = require('./vdf');
const { regValue } = require('../registry');

// Werkzeuge/Redistributables, die keine Spiele sind
const IGNORE_APPIDS = new Set(['228980', '1070560', '1391110', '1628350', '1493710', '1826330', '2180100', '250820']);

async function findSteamRoot(override) {
  const candidates = [override];
  candidates.push(await regValue('HKCU\\Software\\Valve\\Steam', 'SteamPath'));
  candidates.push(await regValue('HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam', 'InstallPath'));
  candidates.push('C:\\Program Files (x86)\\Steam', 'C:\\Program Files\\Steam');
  for (const c of candidates) {
    if (c && fs.existsSync(path.join(c, 'steamapps'))) return path.normalize(c);
  }
  return null;
}

function libraryFolders(root) {
  const folders = new Set([root]);
  const file = path.join(root, 'steamapps', 'libraryfolders.vdf');
  if (fs.existsSync(file)) {
    const data = parseVdf(fs.readFileSync(file, 'utf8'));
    const lf = data.libraryfolders || data.LibraryFolders || {};
    for (const entry of Object.values(lf)) {
      const p = typeof entry === 'string' ? entry : entry && entry.path;
      if (p && fs.existsSync(p)) folders.add(path.normalize(p));
    }
  }
  return [...folders];
}

function steamGame(appid, extra = {}) {
  return {
    id: `steam:${appid}`,
    platform: 'steam',
    key: String(appid),
    cover: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/library_600x900.jpg`,
    coverAlt: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`,
    hero: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/library_hero.jpg`,
    launchUri: `steam://rungameid/${appid}`,
    installUri: `steam://install/${appid}`,
    uninstallUri: `steam://uninstall/${appid}`,
    storeUrl: `https://store.steampowered.com/app/${appid}`,
    ...extra,
  };
}

async function scanSteam(opts = {}) {
  const root = await findSteamRoot(opts.steamPath);
  if (!root) return [];
  const games = [];
  for (const lib of libraryFolders(root)) {
    const appsDir = path.join(lib, 'steamapps');
    let files = [];
    try { files = fs.readdirSync(appsDir); } catch { continue; }
    for (const f of files) {
      if (!/^appmanifest_\d+\.acf$/.test(f)) continue;
      try {
        const st = parseVdf(fs.readFileSync(path.join(appsDir, f), 'utf8')).AppState;
        if (!st || IGNORE_APPIDS.has(st.appid)) continue;
        const flags = Number(st.StateFlags || 0);
        games.push(steamGame(st.appid, {
          title: st.name,
          installed: true,
          needsUpdate: (flags & 4) === 0 || (flags & 2) !== 0,
          installPath: path.join(appsDir, 'common', st.installdir || ''),
          sizeBytes: Number(st.SizeOnDisk || 0),
          lastPlayed: st.LastPlayed ? Number(st.LastPlayed) * 1000 : null,
        }));
      } catch { /* kaputtes Manifest überspringen */ }
    }
  }
  return games;
}

// ---------- In Steam versteckte Spiele ----------
const STEAMID64_BASE = 76561197960265728n;

// Welches Steam-Konto? Angemeldetes GameHub-Konto, sonst das zuletzt in Steam benutzte, sonst alle
function accountFolders(root, steamId64) {
  const dir = path.join(root, 'userdata');
  let all = [];
  try { all = fs.readdirSync(dir).filter((d) => /^\d+$/.test(d) && d !== '0'); } catch { return []; }
  if (steamId64) {
    const id32 = String(BigInt(steamId64) - STEAMID64_BASE);
    if (all.includes(id32)) return [path.join(dir, id32)];
  }
  try {
    const users = parseVdf(fs.readFileSync(path.join(root, 'config', 'loginusers.vdf'), 'utf8')).users || {};
    const recent = Object.entries(users).find(([, u]) => u.MostRecent === '1' || u.mostrecent === '1');
    if (recent) {
      const id32 = String(BigInt(recent[0]) - STEAMID64_BASE);
      if (all.includes(id32)) return [path.join(dir, id32)];
    }
  } catch { /* ohne loginusers.vdf weiter */ }
  return all.map((d) => path.join(dir, d));
}

// Neuer Steam-Client: Sammlungen in cloud-storage-namespace-1.json, Schlüssel "user-collections.hidden"
// Die Datei *.modified.json enthält lokale Änderungen, die Steam noch nicht hochgeladen hat – sie gewinnt.
function hiddenFromCloudStorage(folder, info = {}) {
  let ids = null;
  const dir = path.join(folder, 'config', 'cloudstorage');
  for (const name of ['cloud-storage-namespace-1.json', 'cloud-storage-namespace-1.modified.json']) {
    const file = path.join(dir, name);
    if (!fs.existsSync(file)) continue;
    (info.files = info.files || []).push(name);
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      const entries = Array.isArray(raw) ? raw : Object.entries(raw);
      for (const entry of entries) {
        const [key, data] = Array.isArray(entry) ? entry : [entry.key, entry];
        if (key !== 'user-collections.hidden' || !data) continue;
        if (data.is_deleted) { ids = new Set(); continue; }
        if (!data.value) continue;
        const v = typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
        ids = new Set((v.added || []).map(String));
        for (const id of v.removed || []) ids.delete(String(id));
      }
    } catch (e) {
      info.errors = [...(info.errors || []), `${name}: ${e.message}`];
    }
  }
  return ids || new Set();
}

// Älterer Steam-Client: sharedconfig.vdf mit "Hidden" "1"
function hiddenFromSharedConfig(folder) {
  const ids = new Set();
  try {
    const cfg = parseVdf(fs.readFileSync(path.join(folder, '7', 'remote', 'sharedconfig.vdf'), 'utf8'));
    const pick = (o, k) => o && (o[k] || o[k.toLowerCase()]);
    const apps = pick(pick(pick(pick(cfg.UserRoamingConfigStore || cfg.UserLocalConfigStore, 'Software'), 'Valve'), 'Steam'), 'apps') || {};
    for (const [id, a] of Object.entries(apps)) if (a && (a.Hidden === '1' || a.hidden === '1')) ids.add(id);
  } catch { /* nicht vorhanden */ }
  return ids;
}

async function scanSteamHidden(opts = {}) {
  const info = opts.info || {};
  const root = await findSteamRoot(opts.steamPath);
  info.root = root;
  if (!root) return new Set();
  const hidden = new Set();
  info.accounts = [];
  for (const folder of accountFolders(root, opts.steamId)) {
    const acc = { folder: path.basename(folder) };
    const cloud = hiddenFromCloudStorage(folder, acc);
    const shared = cloud.size ? new Set() : hiddenFromSharedConfig(folder);
    acc.hidden = cloud.size + shared.size;
    acc.source = cloud.size ? 'cloudstorage' : shared.size ? 'sharedconfig' : '-';
    info.accounts.push(acc);
    for (const id of [...cloud, ...shared]) hidden.add(id);
  }
  return hidden;
}

module.exports = { scanSteam, scanSteamHidden, steamGame, findSteamRoot, libraryFolders };
