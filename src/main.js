const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const store = require('./store');
const { scanSteam, scanSteamHidden } = require('./scanners/steam');
const { scanEpic } = require('./scanners/epic');
const { scanEa } = require('./scanners/ea');
const { scanUbisoft, folderSize } = require('./scanners/ubisoft');
const { scanGog } = require('./scanners/gog');
const gogAccount = require('./accounts/gog');
const eaAccount = require('./accounts/ea');
const ubisoftAccount = require('./accounts/ubisoft');
const steamAccount = require('./accounts/steam');
const steamFamily = require('./accounts/steamFamily');
const epicAccount = require('./accounts/epic');
const demo = require('./demo');
const { applyCovers } = require('./covers');
const shop = require('./shop');
const { translateError } = require('./i18n-main');
const mc = require('./minecraft/core');
const mcAuth = require('./minecraft/auth');
const { translateMc } = require('./minecraft/i18n');

const lang = () => (store.load().settings.lang === 'en' ? 'en' : 'de');
const tr = (de, en) => (lang() === 'en' ? en : de);

const DEMO = process.argv.includes('--demo') || process.platform !== 'win32';

// Netzwerkanfragen nie ewig hängen lassen
const nativeFetch = globalThis.fetch;
globalThis.fetch = (url, opts = {}) => nativeFetch(url, { signal: AbortSignal.timeout(25000), ...opts });

// Fehler zur Fehlersuche in %APPDATA%\GameHub\gamehub.log protokollieren
function log(...args) {
  try {
    const line = `[${new Date().toISOString()}] ${args.map((a) => (a instanceof Error ? a.stack : String(a))).join(' ')}\n`;
    const file = path.join(app.getPath('userData'), 'gamehub.log');
    if (fs.existsSync(file) && fs.statSync(file).size > 2 * 1024 * 1024) fs.renameSync(file, file + '.old');
    fs.appendFileSync(file, line);
  } catch { /* Logging darf nie stören */ }
}
let win;
let splash;
let library = new Map();

const LAUNCHERS = {
  steam: { name: 'Steam', open: 'steam://open/games', exe: ['C:\\Program Files (x86)\\Steam\\steam.exe'] },
  epic: { name: 'Epic Games', open: 'com.epicgames.launcher://store', exe: ['C:\\Program Files (x86)\\Epic Games\\Launcher\\Portal\\Binaries\\Win64\\EpicGamesLauncher.exe', 'C:\\Program Files\\Epic Games\\Launcher\\Portal\\Binaries\\Win64\\EpicGamesLauncher.exe'] },
  ea: { name: 'EA app', open: 'origin2://', exe: ['C:\\Program Files\\Electronic Arts\\EA Desktop\\EA Desktop\\EADesktop.exe'] },
  gog: { name: 'GOG Galaxy', open: null, exe: ['C:\\Program Files (x86)\\GOG Galaxy\\GalaxyClient.exe'] },
  ubisoft: { name: 'Ubisoft Connect', open: 'uplay://', exe: ['C:\\Program Files (x86)\\Ubisoft\\Ubisoft Game Launcher\\UbisoftConnect.exe', 'C:\\Program Files (x86)\\Ubisoft\\Ubisoft Game Launcher\\upc.exe'] },
};

// ---------- Ladebildschirm ----------
// Erscheint sofort beim Start und zeigt, welche Launcher schon durchsucht sind.
// Das Hauptfenster kommt erst, wenn die Bibliothek fertig gezeichnet ist.
const SPLASH_MIN_MS = 1700; // so lange, dass die Animation einmal durchläuft
const SPLASH_MAX_MS = 20000; // spätestens dann kommt das Hauptfenster trotzdem
let splashShownAt = 0;
let splashEnding = false;

function createSplash() {
  splash = new BrowserWindow({
    width: 580, height: 380, frame: false, transparent: true, resizable: false, movable: true,
    maximizable: false, fullscreenable: false, center: true, show: false, backgroundColor: '#00000000',
    title: 'GameHub', icon: path.join(__dirname, '..', 'renderer', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'splash-preload.js'), contextIsolation: true, sandbox: true },
  });
  splash.loadFile(path.join(__dirname, '..', 'renderer', 'splash.html'), { query: { lang: lang() } });
  splash.once('ready-to-show', () => {
    splashShownAt = Date.now();
    splash.show();
    splash.webContents.send('splash:info', { version: app.getVersion() });
  });
  splash.webContents.on('will-navigate', (e) => e.preventDefault());
  splash.on('closed', () => { splash = null; });
  setTimeout(endSplash, SPLASH_MAX_MS);
}

function splashProgress(key) {
  if (splash && !splash.isDestroyed()) splash.webContents.send('splash:progress', key);
}

function showMain() {
  if (win && !win.isDestroyed() && !win.isVisible()) { win.show(); win.focus(); }
  if (splash && !splash.isDestroyed()) splash.destroy();
}

function endSplash() {
  if (splashEnding) return;
  splashEnding = true;
  if (!splash || splash.isDestroyed()) return showMain();
  const wait = Math.max(0, SPLASH_MIN_MS - (Date.now() - (splashShownAt || Date.now())));
  setTimeout(() => {
    if (!splash || splash.isDestroyed()) return showMain();
    splash.webContents.send('splash:done');
    // Der Ladebildschirm meldet das Ende seiner Ausblende-Animation; sicherheitshalber auch per Zeit
    ipcMain.once('splash:finished', showMain);
    setTimeout(showMain, 2500);
  }, wait);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 880, minWidth: 980, minHeight: 620, show: !splash,
    backgroundColor: '#0d0f14', autoHideMenuBar: true, title: 'GameHub', icon: path.join(__dirname, '..', 'renderer', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  // Sicherheit: Hauptfenster navigiert nie weg, Links gehen in den normalen Browser
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

// ---------- Library aufbauen ----------
async function buildLibrary() {
  const data = store.load();
  const s = data.settings;
  let installed;
  const steamHidden = DEMO
    ? new Set(['1145360', '413150'])
    : await scanSteamHidden({ steamPath: s.steamPath, steamId: data.accounts.steam && data.accounts.steam.steamId }).catch(() => new Set());
  if (DEMO) installed = demo.installed();
  else {
    // Jeder fertige Launcher leuchtet im Ladebildschirm auf
    const tick = (key, p) => p.finally(() => splashProgress(key));
    const results = await Promise.allSettled([
      tick('steam', scanSteam({ steamPath: s.steamPath })),
      tick('epic', scanEpic({ epicManifests: s.epicManifests })),
      tick('ea', scanEa()),
      tick('ubisoft', scanUbisoft()),
      tick('gog', scanGog()),
    ]);
    installed = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  }
  const owned = DEMO ? demo.owned() : [...(data.owned.steam || []), ...(data.owned.steamFamily || []).filter((f) => !(data.owned.steam || []).some((o) => o.id === f.id)), ...(data.owned.epic || []), ...(data.owned.gog || []), ...(data.owned.ea || []), ...(data.owned.ubisoft || [])];

  const map = new Map();
  for (const g of owned) map.set(g.id, { ...g, installed: false, owned: true });
  for (const g of installed) {
    const prev = map.get(g.id) || {};
    map.set(g.id, {
      ...prev, ...g,
      cover: g.cover || prev.cover, hero: g.hero || prev.hero,
      lastPlayed: Math.max(g.lastPlayed || 0, prev.lastPlayed || 0) || null,
      storeUrl: prev.storeUrl || g.storeUrl,
      owned: true, installed: true,
    });
  }
  // EA: gekaufte Spiele über die Content-ID mit installierten Spielen zusammenführen
  for (const o of [...map.values()].filter((g) => g.platform === 'ea' && !g.installed && g.contentId)) {
    const inst = [...map.values()].find((g) => g.platform === 'ea' && g.installed && (g.offerId || '').split(',').includes(o.contentId));
    if (inst) { inst.title = o.title || inst.title; map.delete(o.id); }
  }
  // In Steam versteckte Spiele, die sonst nirgends auftauchen (z. B. nie gespielte Gratisspiele), trotzdem aufnehmen
  const names = data.steamNames || {};
  const unknown = [...steamHidden].filter((id) => !map.has(`steam:${id}`));
  for (const id of unknown) if (names[id]) map.set(`steam:${id}`, { ...steamGameEntry(id, names[id]), owned: true, installed: false });
  const missingNames = unknown.filter((id) => !(id in names));
  if (missingNames.length && !DEMO) fetchSteamNames(missingNames);
  for (const g of map.values()) {
    g.favorite = data.favorites.includes(g.id);
    g.hidden = data.hidden.includes(g.id);
    g.steamHidden = g.platform === 'steam' && steamHidden.has(g.key);
    const local = data.lastPlayed[g.id];
    if (local && local > (g.lastPlayed || 0)) g.lastPlayed = local;
  }
  // Minecraft-Profile (Schmavis) als Spiele in der Bibliothek
  for (const p of (DEMO ? demo.minecraft() : mc.loadProfiles())) {
    map.set(`minecraft:${p.id}`, {
      id: `minecraft:${p.id}`, platform: 'minecraft', key: p.id, title: p.name,
      mcVersion: p.gameVersion, mcLoader: p.loader, installed: true, owned: true,
      installPath: p.gameDir, lastPlayed: Math.max(p.lastPlayed || 0, data.lastPlayed[`minecraft:${p.id}`] || 0) || null,
      favorite: data.favorites.includes(`minecraft:${p.id}`), hidden: data.hidden.includes(`minecraft:${p.id}`),
    });
  }

  // Epic: fällige Updates über die Versionsliste erkennen
  const epicVersions = data.epicVersions || {};
  for (const g of map.values()) {
    if (g.platform === 'epic' && g.installed && g.version && epicVersions[g.key] && epicVersions[g.key] !== g.version) g.needsUpdate = true;
  }
  library = map;
  const list = [...map.values()];
  if (!DEMO) applyCovers(list, () => win && !win.isDestroyed() && win.webContents.send('library:changed'));
  return list;
}

function game(id) {
  const g = library.get(id);
  if (!g) throw new Error('Spiel nicht gefunden.');
  return g;
}

function runExec(x) {
  if (DEMO) return { demo: true, uri: `${x.file} ${x.args.join(' ')}` };
  const child = spawn(x.file, x.args, { cwd: x.cwd, detached: true, stdio: 'ignore', windowsHide: false });
  child.on('error', () => {});
  child.unref();
  return { ok: true };
}

async function openUri(uri) {
  if (DEMO) return { demo: true, uri };
  await shell.openExternal(uri);
  return { ok: true };
}

// ---------- Konten ----------
function publicAccounts() {
  const a = store.load().accounts;
  const launcherInstalled = (k) => DEMO || LAUNCHERS[k].exe.some((p) => fs.existsSync(p));
  return {
    steam: a.steam ? { name: a.steam.name, avatar: a.steam.avatar, steamId: a.steam.steamId, hasKey: !!a.steam.apiKey, family: !!a.steam.family } : null,
    epic: a.epic ? { name: a.epic.name } : null,
    gog: a.gog ? { name: a.gog.name, avatar: a.gog.avatar } : null,
    ea: a.ea ? { name: a.ea.name } : null,
    ubisoft: a.ubisoft ? { name: a.ubisoft.name } : null,
    launchers: Object.fromEntries(Object.keys(LAUNCHERS).map((k) => [k, launcherInstalled(k)])),
    counts: { family: (store.load().owned.steamFamily || []).length, steam: (store.load().owned.steam || []).length, epic: (store.load().owned.epic || []).length, gog: (store.load().owned.gog || []).length, ea: (store.load().owned.ea || []).length, ubisoft: (store.load().owned.ubisoft || []).length },
    demo: DEMO,
  };
}

function steamGameEntry(appid, title) {
  return require('./scanners/steam').steamGame(appid, { title });
}

let namesBusy = false;
async function fetchSteamNames(ids) {
  if (namesBusy) return;
  namesBusy = true;
  const found = {};
  try {
    for (const id of ids.slice(0, 60)) {
      try {
        const r = await fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic&l=${lang() === 'en' ? 'english' : 'german'}`);
        const j = await r.json();
        found[id] = (j[id] && j[id].success && j[id].data && j[id].data.name) || null;
      } catch { /* später nochmal */ }
      await new Promise((res) => setTimeout(res, 300));
    }
    if (Object.keys(found).length) {
      store.update((d) => { d.steamNames = { ...(d.steamNames || {}), ...found }; });
      if (Object.values(found).some(Boolean) && win && !win.isDestroyed()) win.webContents.send('library:changed');
    }
  } finally { namesBusy = false; }
}

async function syncSteam() {
  const acc = store.load().accounts.steam;
  if (!acc) return;
  const key = store.decrypt(acc.apiKey);
  const [prof, games] = await Promise.all([steamAccount.profile(acc.steamId, key), steamAccount.ownedGames(acc.steamId, key)]);
  store.update((d) => {
    d.accounts.steam = { ...acc, ...prof };
    d.owned.steam = games;
  });
}

async function syncSteamFamily() {
  const acc = store.load().accounts.steam;
  if (!acc || !acc.family) return;
  // Mit Shop-Anmeldung holt GameHub jedes Mal ein frisches Token; sonst das eingefügte
  const token = (acc.family === 'session' && await steamFamily.tokenFromSession()) || store.decrypt(acc.familyToken);
  if (!token) throw new Error('Familienbibliothek: bitte neu verbinden.');
  const { games } = await steamFamily.familyGames(token, acc.steamId);
  store.update((d) => { d.owned.steamFamily = games; });
}

async function syncEpic() {
  const acc = store.load().accounts.epic;
  if (!acc) return;
  const t = await epicAccount.refresh(store.decrypt(acc.refreshToken));
  const games = await epicAccount.ownedGames(t.accessToken);
  const versions = await epicAccount.latestVersions(t.accessToken).catch(() => ({}));
  store.update((d) => {
    d.accounts.epic = { name: t.name, accountId: t.accountId, refreshToken: store.encrypt(t.refreshToken) };
    d.owned.epic = games;
    d.epicVersions = versions;
  });
}

async function syncGog() {
  if (!store.load().accounts.gog) return;
  const games = await gogAccount.ownedGames();
  store.update((d) => { d.owned.gog = games; });
}

async function syncEa() {
  const acc = store.load().accounts.ea;
  if (!acc) return;
  const t = await eaAccount.refresh(store.decrypt(acc.refreshToken));
  store.update((d) => { d.accounts.ea.refreshToken = store.encrypt(t.refreshToken || store.decrypt(acc.refreshToken)); });
  const games = await eaAccount.ownedGames(t.accessToken);
  store.update((d) => { d.owned.ea = games; });
}

async function syncUbisoft() {
  const acc = store.load().accounts.ubisoft;
  if (!acc) return;
  const s = await ubisoftAccount.refresh(store.decrypt(acc.rememberMe));
  const games = await ubisoftAccount.ownedGames(s);
  store.update((d) => {
    d.accounts.ubisoft = { ...acc, name: s.name || acc.name, rememberMe: store.encrypt(s.rememberMe) };
    d.owned.ubisoft = games;
  });
}

// ---------- Minecraft (Schmavis) ----------
const mcSend = (channel, msg) => { if (win && !win.isDestroyed()) win.webContents.send(channel, translateMc(msg, lang())); };
mc.setProgress((msg) => mcSend('mc:progress', msg));

// Anmeldung verschlüsselt in GameHub; einmalige Übernahme aus dem Schmavis Client (account.json)
function mcLoadAccount() {
  const saved = store.load().minecraft && store.load().minecraft.account;
  if (saved) { try { return JSON.parse(store.decrypt(saved)); } catch { return null; } }
  try {
    const legacy = JSON.parse(fs.readFileSync(path.join(mc.baseDir(), 'account.json'), 'utf8'));
    if (legacy && legacy.username && legacy.refreshToken) { mcSaveAccount(legacy); return legacy; }
  } catch { /* kein Schmavis-Konto */ }
  return null;
}
function mcSaveAccount(acc) {
  store.update((d) => { d.minecraft = { ...(d.minecraft || {}), account: acc ? store.encrypt(JSON.stringify(acc)) : null }; });
}
const mcValid = () => mcAuth.validAccount(mcLoadAccount, mcSaveAccount);

let mcLaunching = false;
async function mcLaunch(profileId, offlineName) {
  if (mcLaunching) throw new Error('Minecraft wird bereits vorbereitet.');
  const p = mc.getProfile(profileId);
  if (mc.running.has(p.id)) throw new Error('Minecraft läuft bereits.');
  mcLaunching = true;
  try {
    let account;
    let offline = false;
    const acc = mcLoadAccount();
    const name = offlineName || (!acc ? (store.load().minecraft || {}).offlineName : null);
    if (name) {
      const n = String(name).trim();
      if (!/^[A-Za-z0-9_]{1,16}$/.test(n)) throw new Error('Offline-Spielername: 1 bis 16 Zeichen, nur A-Z, 0-9 und _ erlaubt.');
      account = { username: n, uuid: mc.offlineUuid(n), accessToken: '0' };
      offline = true;
    } else {
      mcSend('mc:progress', 'Microsoft-Anmeldung wird geprüft…');
      account = await mcValid();
    }
    const result = await mc.prepareAndLaunch(p, account, offline, (message, failed) => {
      mcSend('mc:exited', message);
      if (failed) log('Minecraft', message);
      if (win && !win.isDestroyed()) win.webContents.send('library:changed');
    });
    store.update((d) => { d.lastPlayed[`minecraft:${p.id}`] = Date.now(); });
    return translateMc(offline ? `${result} Offline-Modus: Einzelspieler verfügbar; Online-Server funktionieren damit nicht.` : result, lang());
  } finally {
    mcLaunching = false;
  }
}

const mcT = (fn) => async (...args) => translateMc(await fn(...args), lang());
handle('mc:state', () => {
  const acc = mcLoadAccount();
  return {
    profiles: DEMO ? demo.minecraft() : mc.loadProfiles().map((p) => ({ ...p, managed: mc.isManaged(p.gameDir) })),
    account: acc ? { name: acc.username, uuid: acc.uuid } : null,
    offlineName: (store.load().minecraft || {}).offlineName || 'Player',
    running: [...mc.running.keys()],
    launching: mcLaunching,
    baseDir: mc.baseDir(),
  };
});
handle('mc:createProfile', (input) => {
  if (!input || !String(input.name || '').trim()) throw new Error('Profil-Name fehlt.');
  const p = mc.createProfile({ ...input, name: String(input.name).trim() });
  if (win && !win.isDestroyed()) win.webContents.send('library:changed');
  return p;
});
handle('mc:removeProfile', mcT(async (id, deleteFiles) => {
  const msg = await mc.removeProfile(id, deleteFiles);
  if (win && !win.isDestroyed()) win.webContents.send('library:changed');
  return msg;
}));
handle('mc:versions', () => mc.getMinecraftVersions());
handle('mc:fabricVersions', () => mc.getFabricLoaderVersions());
handle('mc:search', (query, kind, profileId) => {
  const p = profileId ? mc.getProfile(profileId) : { gameVersion: '1.21.1', loader: 'fabric' };
  return mc.searchModrinth(query, kind, p.gameVersion, p.loader);
});
handle('mc:projectVersions', (projectId, profileId, kind) => {
  const p = mc.getProfile(profileId);
  return mc.getProjectVersions(projectId, p.gameVersion, kind === 'mod' ? p.loader : 'vanilla');
});
handle('mc:install', mcT((projectId, profileId, versionId) => mc.installProject(projectId, profileId, versionId)));
handle('mc:installLoader', mcT((profileId) => mc.installLoader(profileId)));
handle('mc:launch', (profileId, offlineName) => mcLaunch(profileId, offlineName));
handle('mc:login', async () => {
  const acc = await mcAuth.login((url) => shell.openExternal(url));
  mcSaveAccount(acc);
  return acc.username;
});
handle('mc:logout', () => { mcSaveAccount(null); return true; });
handle('mc:skin', async () => mcAuth.getSkin(await mcValid()));
handle('mc:uploadSkin', mcT(async (data, variant) => mcAuth.uploadSkin(await mcValid(), data, variant)));
handle('mc:setOfflineName', (name) => {
  store.update((d) => { d.minecraft = { ...(d.minecraft || {}), offlineName: String(name || '').slice(0, 16) }; });
  return true;
});
handle('mc:openFolder', (profileId) => (DEMO ? { demo: true } : shell.openPath(mc.getProfile(profileId).gameDir)));

// ---------- Shop & automatische Übernahme von Käufen ----------
const SYNC = { steam: () => syncSteam(), epic: () => syncEpic(), gog: () => syncGog(), ea: () => syncEa(), ubisoft: () => syncUbisoft() };

// Wer sich im Shop anmeldet, wird – wo möglich – automatisch auch in GameHub verbunden
async function autoConnect(platform) {
  const acc = store.load().accounts;
  if (acc[platform] && (platform !== 'steam' || acc.steam.apiKey)) return true;
  try {
    if (platform === 'epic') {
      const a = await epicAccount.loginFromSession();
      if (!a) return false;
      store.update((d) => { d.accounts.epic = { name: a.name, accountId: a.accountId, refreshToken: store.encrypt(a.refreshToken) }; });
      return true;
    }
    if (platform === 'gog') {
      const u = await gogAccount.userData();
      if (!u.isLoggedIn) return false;
      store.update((d) => { d.accounts.gog = { name: u.username, userId: u.galaxyUserId || u.userId, avatar: u.avatar ? `${u.avatar}_t.jpg` : null }; });
      return true;
    }
  } catch (e) {
    log('autoConnect', platform, e);
  }
  return false; // Steam braucht den API Key, EA und Ubisoft die Anmeldung unter „Konten“
}

async function onPurchase(platform) {
  if (DEMO) return { added: 0 };
  const before = new Set((store.load().owned[platform] || []).map((g) => g.id));
  if (!(await autoConnect(platform))) return { needAccount: true };
  await SYNC[platform]();
  const added = (store.load().owned[platform] || []).filter((g) => !before.has(g.id));
  if (win && !win.isDestroyed()) {
    win.webContents.send('library:changed');
    if (added.length) {
      const names = added.slice(0, 3).map((g) => g.title).join(', ');
      win.webContents.send('app:toast', tr(`Neu in der Bibliothek: ${names}`, `New in your library: ${names}`));
    }
  }
  return { added: added.length };
}

function openShop(platform, url) {
  shop.open(platform, url, { lang: lang(), onPurchase });
}

// ---------- IPC ----------
function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try { return { ok: true, data: await fn(...args) }; }
    catch (err) {
      log(`IPC ${channel}:`, err);
      const msg = err.name === 'TimeoutError' || err.name === 'AbortError' ? 'Zeitüberschreitung – keine Antwort vom Server.' : err.message || String(err);
      return { ok: false, error: translateMc(translateError(msg, lang()), lang()) };
    }
  });
}

handle('library:get', buildLibrary);
// Die Bibliothek ist zum ersten Mal gezeichnet: Ladebildschirm ausblenden
ipcMain.on('app:ready', () => endSplash());
handle('game:launch', async (id) => {
  const g = game(id);
  store.update((d) => { d.lastPlayed[id] = Date.now(); });
  if (g.platform === 'minecraft') return { mc: await mcLaunch(g.key) };
  if (g.launchUri) return openUri(g.launchUri);
  if (g.launchExec) return runExec(g.launchExec);
  if (g.exePath && !DEMO) return shell.openPath(g.exePath);
  throw new Error('Für dieses Spiel ist kein Startbefehl bekannt.');
});
handle('game:install', async (id) => {
  const g = game(id);
  if (!g.installUri) return openUri(LAUNCHERS[g.platform].open);
  if (g.platform === 'gog' && !DEMO && !LAUNCHERS.gog.exe.some((p) => fs.existsSync(p))) return shell.openExternal('https://www.gog.com/account');
  return openUri(g.installUri);
});
handle('game:update', async (id) => {
  const g = game(id);
  if (!g.installed) throw new Error('Das Spiel ist nicht installiert.');
  switch (g.platform) {
    case 'steam': await openUri('steam://open/downloads'); return { how: tr('Steam-Downloads geöffnet – Steam lädt das Update dort.', 'Opened Steam downloads – Steam downloads the update there.') };
    case 'epic': await openUri(g.launchUri.replace('silent=true', 'silent=false')); return { how: tr('Epic Games prüft und installiert das Update vor dem Start.', 'Epic Games checks for and installs the update before launching.') };
    case 'gog': await openUri(`goggalaxy://openGameView/${g.key}`); return { how: tr('In GOG Galaxy geöffnet – dort „Aktualisieren“ wählen.', 'Opened in GOG Galaxy – choose “Update” there.') };
    case 'ea': await openUri(g.launchUri); return { how: tr('Die EA app aktualisiert das Spiel vor dem Start.', 'The EA app updates the game before launching.') };
    case 'ubisoft': await openUri(g.launchUri); return { how: tr('Ubisoft Connect aktualisiert das Spiel vor dem Start.', 'Ubisoft Connect updates the game before launching.') };
    default: throw new Error('Unbekannter Launcher.');
  }
});
handle('game:uninstall', async (id) => {
  const g = game(id);
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning', buttons: [tr('Abbrechen', 'Cancel'), tr('Deinstallieren', 'Uninstall')], defaultId: 0, cancelId: 0,
    message: tr(`„${g.title}“ deinstallieren?`, `Uninstall “${g.title}”?`),
    detail: g.uninstallExec
      ? tr('Das Deinstallationsprogramm des Spiels wird geöffnet.', 'The game’s uninstaller will open.')
      : tr(`Die Deinstallation läuft über ${LAUNCHERS[g.platform].name}.`, `Uninstalling runs through ${LAUNCHERS[g.platform].name}.`),
  });
  if (response !== 1) return { cancelled: true };
  if (g.uninstallExec) return runExec(g.uninstallExec);
  return openUri(g.uninstallUri || LAUNCHERS[g.platform].open);
});
handle('game:folder', async (id) => {
  const g = game(id);
  if (DEMO || !g.installPath) return { demo: true };
  return shell.openPath(g.installPath);
});
handle('game:size', async (id) => {
  const g = game(id);
  if (g.sizeBytes || !g.installPath || DEMO) return g.sizeBytes || null;
  g.sizeBytes = folderSize(g.installPath);
  return g.sizeBytes;
});
handle('game:store', (id) => {
  const g = game(id);
  openShop(g.platform, g.storeUrl);
});
handle('game:favorite', (id) => store.update((d) => {
  d.favorites = d.favorites.includes(id) ? d.favorites.filter((x) => x !== id) : [...d.favorites, id];
}).favorites.includes(id));
handle('game:hide', (id) => store.update((d) => {
  d.hidden = d.hidden.includes(id) ? d.hidden.filter((x) => x !== id) : [...d.hidden, id];
}).hidden.includes(id));

handle('app:diagnose', async () => {
  const data = store.load();
  const a = data.accounts;
  const lines = [];
  const add = (...x) => lines.push(x.join(' '));
  add('GameHub', app.getVersion(), '·', process.platform, process.arch, '· Electron', process.versions.electron, DEMO ? '· DEMO' : '');
  add('Sprache:', lang());
  add('');
  add('== Konten ==');
  add('Steam:', a.steam ? `verbunden (SteamID ${a.steam.steamId}, API-Key: ${a.steam.apiKey ? 'ja' : 'nein'}, Familie: ${a.steam.family || 'nein'})` : 'nicht verbunden');
  for (const k of ['epic', 'gog', 'ea', 'ubisoft']) add(`${k}:`, a[k] ? `verbunden (${a[k].name || '?'}${k === 'ea' ? `, Refresh-Token: ${a.ea.refreshToken ? 'ja' : 'nein – neu anmelden'}` : ''})` : 'nicht verbunden');
  add('Gekaufte Spiele gespeichert:', Object.entries(data.owned).map(([k, v]) => `${k}=${(v || []).length}`).join(', '));
  add('');
  add('== Steam: versteckte Spiele ==');
  const info = {};
  const hidden = await scanSteamHidden({ steamPath: data.settings.steamPath, steamId: a.steam && a.steam.steamId, info }).catch((e) => { add('Fehler:', e.message); return new Set(); });
  add('Steam-Ordner:', info.root || 'NICHT GEFUNDEN');
  for (const acc of info.accounts || []) add(`  userdata/${acc.folder}: ${acc.hidden} versteckt (Quelle: ${acc.source}; Dateien: ${(acc.files || []).join(', ') || 'keine'}${acc.errors ? `; Fehler: ${acc.errors.join(' | ')}` : ''})`);
  add('Versteckt insgesamt:', hidden.size, hidden.size ? `(${[...hidden].slice(0, 15).join(', ')}${hidden.size > 15 ? ' …' : ''})` : '');
  const inLib = [...hidden].filter((id) => library.has(`steam:${id}`)).length;
  add('Davon in der Bibliothek:', inLib, '· Namen noch unbekannt:', [...hidden].filter((id) => !library.has(`steam:${id}`)).length);
  add('');
  add('== EA ==');
  if (a.ea && a.ea.refreshToken) {
    try {
      const t = await eaAccount.refresh(store.decrypt(a.ea.refreshToken));
      add('Token erneuern: OK');
      const g = await eaAccount.ownedGames(t.accessToken);
      add('Bibliothek abrufen: OK –', g.length, 'Spiele');
    } catch (e) { add('Fehler:', e.message); }
  } else add('Nicht (neu) angemeldet – unter Konten → EA anmelden.');
  add('');
  add('== Minecraft (Schmavis) ==');
  add('Datenordner:', mc.baseDir());
  add('Profile:', mc.loadProfiles().map((p) => `${p.name} (${p.gameVersion} ${p.loader})`).join(', ') || 'keine');
  add('Microsoft-Konto:', mcLoadAccount() ? 'angemeldet' : 'nicht angemeldet');
  add('');
  add('== Letzte Log-Einträge ==');
  try {
    const logText = fs.readFileSync(path.join(app.getPath('userData'), 'gamehub.log'), 'utf8');
    add(logText.trim().split('\n').slice(-25).join('\n'));
  } catch { add('(kein Log)'); }
  // Nichts Geheimes ausgeben: Tokens/Keys schwärzen
  return lines.join('\n').replace(/(eyJ[\w-]{10,}\.[\w-]+\.[\w-]+)/g, '[TOKEN]').replace(/\b[0-9A-F]{32}\b/gi, '[KEY]');
});
handle('shop:open', (platform) => openShop(platform));
handle('launcher:open', (k) => {
  const L = LAUNCHERS[k];
  if (L.open) return openUri(L.open);
  const exe = L.exe.find((p) => fs.existsSync(p));
  if (exe || DEMO) return runExec({ file: exe || L.exe[0], args: [], cwd: exe ? path.dirname(exe) : undefined });
  return shell.openExternal('https://www.gog.com/galaxy');
});

handle('accounts:get', publicAccounts);
handle('accounts:steamLogin', async () => {
  const { steamId } = await steamAccount.login(win);
  store.update((d) => { d.accounts.steam = { ...(d.accounts.steam || {}), steamId, name: `SteamID ${steamId}` }; });
  if (store.load().accounts.steam.apiKey) await syncSteam();
  return publicAccounts();
});
handle('accounts:steamKey', async (key) => {
  if (!/^[0-9A-F]{32}$/i.test((key || '').trim())) throw new Error('Ein Steam Web API Key hat 32 Zeichen (0–9, A–F).');
  store.update((d) => { d.accounts.steam.apiKey = store.encrypt(key.trim()); });
  await syncSteam();
  return publicAccounts();
});
handle('accounts:steamManual', async (profileInput, key) => {
  key = (key || '').trim();
  if (!/^[0-9A-F]{32}$/i.test(key)) throw new Error('Ein Steam Web API Key hat 32 Zeichen (0–9, A–F).');
  const steamId = await steamAccount.resolveSteamId(profileInput, key);
  const prof = await steamAccount.profile(steamId, key);
  const games = await steamAccount.ownedGames(steamId, key);
  store.update((d) => {
    d.accounts.steam = { steamId, apiKey: store.encrypt(key), ...prof };
    d.owned.steam = games;
  });
  if (!games.length) throw new Error('Verbunden, aber Steam liefert 0 Spiele. Setze in Steam unter Profil → Privatsphäre „Spieldetails“ auf Öffentlich und synchronisiere dann.');
  return publicAccounts();
});
async function connectFamily(token, mode) {
  const acc = store.load().accounts.steam;
  if (!acc) throw new Error('Bitte zuerst Steam verbinden.');
  const { games } = await steamFamily.familyGames(token, acc.steamId);
  store.update((d) => {
    d.accounts.steam.family = mode;
    d.accounts.steam.familyToken = mode === 'token' ? store.encrypt(token) : null;
    d.owned.steamFamily = games;
  });
  if (!games.length) throw new Error('Verbunden, aber keine geteilten Spiele gefunden. Bist du in einer Steam-Familie und teilen die anderen ihre Bibliothek?');
  return publicAccounts();
}
handle('accounts:familyLogin', async () => connectFamily(await steamFamily.login(win), 'session'));
handle('accounts:familyToken', async (text) => connectFamily(steamFamily.parseToken(text), 'token'));
handle('accounts:familyOff', async () => {
  store.update((d) => { if (d.accounts.steam) { d.accounts.steam.family = null; d.accounts.steam.familyToken = null; } d.owned.steamFamily = []; });
  if (!DEMO) await steamFamily.logout();
  return publicAccounts();
});
handle('accounts:eaLogin', async () => {
  const t = await eaAccount.login(win);
  const prof = await eaAccount.profile(t.accessToken).catch((e) => { log('EA profile', e); return { name: 'EA' }; });
  store.update((d) => { d.accounts.ea = { ...prof, refreshToken: store.encrypt(t.refreshToken) }; });
  const games = await eaAccount.ownedGames(t.accessToken);
  store.update((d) => { d.owned.ea = games; });
  return publicAccounts();
});
handle('accounts:ubisoftLogin', async () => {
  const a = await ubisoftAccount.login(win);
  store.update((d) => { d.accounts.ubisoft = { name: a.name, userId: a.userId, rememberMe: store.encrypt(a.rememberMe) }; });
  const games = await ubisoftAccount.ownedGames(a);
  store.update((d) => { d.owned.ubisoft = games; });
  return publicAccounts();
});
handle('accounts:epicLogin', async () => {
  const a = await epicAccount.login(win);
  store.update((d) => { d.accounts.epic = { name: a.name, accountId: a.accountId, refreshToken: store.encrypt(a.refreshToken) }; });
  const games = await epicAccount.ownedGames(a.accessToken);
  store.update((d) => { d.owned.epic = games; });
  return publicAccounts();
});
handle('accounts:gogLogin', async () => {
  const a = await gogAccount.login(win);
  store.update((d) => { d.accounts.gog = a; });
  await syncGog();
  return publicAccounts();
});
handle('accounts:sync', async () => {
  const jobs = [['Steam', syncSteam], ['Steam-Familie', syncSteamFamily], ['Epic', syncEpic], ['GOG', syncGog], ['EA', syncEa], ['Ubisoft', syncUbisoft]];
  const results = await Promise.allSettled(jobs.map(([, fn]) => fn()));
  const errors = results.map((r, i) => (r.status === 'rejected' ? `${jobs[i][0]}: ${r.reason.message}` : null)).filter(Boolean);
  if (errors.length) throw new Error(errors.join(' · '));
  return publicAccounts();
});
handle('accounts:logout', async (k) => {
  if (k === 'gog' && !DEMO) await gogAccount.logout();
  if (k === 'ea' && !DEMO) await eaAccount.logout();
  if (k === 'ubisoft' && !DEMO) await require('electron').session.fromPartition('persist:ubisoft').clearStorageData();
  store.update((d) => { d.accounts[k] = null; if (d.owned[k]) d.owned[k] = []; if (k === 'steam') d.owned.steamFamily = []; });
  return publicAccounts();
});
handle('settings:get', () => store.load().settings);
handle('settings:set', (patch) => store.update((d) => { d.settings = { ...d.settings, ...patch }; }).settings);
handle('settings:pickFolder', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});
handle('app:info', () => ({ version: app.getVersion(), website: 'https://gamehublauncher.netlify.app/', github: 'https://github.com/schmavis777-hue/GameHub' }));
handle('app:openUrl', (url) => {
  if (!/^https:\/\//.test(url)) throw new Error('Nur https-Links.');
  return shell.openExternal(url);
});

// Steam/Epic/GOG blockieren Anmeldefenster, deren User-Agent „Electron“ oder den App-Namen enthält
// (Akamai „Access Denied“). Deshalb als normaler Chrome-Browser auftreten.
app.userAgentFallback = app.userAgentFallback
  .replace(/\s*Electron\/\S+/i, '')
  .replace(/\s*gamehub\/\S+/i, '')
  .replace(/\s*GameHub\/\S+/i, '');

// Nur eine GameHub-Instanz; ein zweiter Start holt das vorhandene Fenster nach vorn
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  if (!win.isVisible()) return;
  win.focus();
});
eaAccount.setLogger(log);
process.on('unhandledRejection', (e) => log('unhandledRejection', e));
process.on('uncaughtException', (e) => log('uncaughtException', e));

app.whenReady().then(() => {
  if (!process.argv.includes('--no-splash')) createSplash();
  createWindow();
  // Bibliotheken im Hintergrund aktualisieren
  if (!DEMO) {
    Promise.allSettled([syncSteam(), syncSteamFamily(), syncEpic(), syncGog(), syncEa(), syncUbisoft()]).then((results) => {
      results.filter((r) => r.status === 'rejected').forEach((r) => log('Start-Sync:', r.reason));
      if (win && !win.isDestroyed()) win.webContents.send('library:changed');
    });
  }
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
