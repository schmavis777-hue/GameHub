// Minecraft-Bereich von GameHub – Portierung des Schmavis-Client-Backends (Rust/Tauri) nach Node.
// Profile, Modrinth, Mod-Loader (Fabric, Quilt, Forge, NeoForge), Java-Laufzeiten, Downloads und Spielstart.
// Datenordner bleibt %APPDATA%\SchmavisClient, damit Profile aus dem Schmavis Client weiter funktionieren.
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');
const { Zip, safeJoin } = require('./zip');

const MODRINTH = 'https://api.modrinth.com/v2';
const MOJANG_LIBRARIES = 'https://libraries.minecraft.net/';
const VERSION_MANIFEST = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const USER_AGENT = 'GameHub-Schmavis/1.0 (github.com/schmavis777-hue/GameHub)';
const IS_WIN = process.platform === 'win32';

let progress = () => {};
function setProgress(fn) { progress = fn; }

function baseDir() {
  const appData = process.env.APPDATA
    || (process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Application Support') : path.join(os.homedir(), '.local', 'share'));
  return path.join(appData, 'SchmavisClient');
}
const profilesPath = () => path.join(baseDir(), 'profiles.json');
const instancesDir = () => path.join(baseDir(), 'instances');

// ───────────────────────── Profile ─────────────────────────

function loadProfiles() {
  try { return JSON.parse(fs.readFileSync(profilesPath(), 'utf8')); } catch { return []; }
}
function saveProfiles(list) {
  fs.mkdirSync(path.dirname(profilesPath()), { recursive: true });
  const tmp = profilesPath() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2));
  fs.renameSync(tmp, profilesPath());
}
function getProfile(id) {
  const p = loadProfiles().find((x) => x.id === id);
  if (!p) throw new Error('Profil nicht gefunden');
  return p;
}
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/^-+|-+$/g, '');

function createProfile(input) {
  const gameDir = input.directoryMode === 'existing'
    ? (input.existingDir || (() => { throw new Error('Spielverzeichnis fehlt'); })())
    : path.join(instancesDir(), `${slug(input.name) || 'profil'}-${crypto.randomUUID().slice(0, 8)}`);
  fs.mkdirSync(gameDir, { recursive: true });
  for (const f of ['mods', 'resourcepacks', 'shaderpacks', 'saves', 'datapacks']) fs.mkdirSync(path.join(gameDir, f), { recursive: true });
  const p = {
    id: crypto.randomUUID(), name: input.name, gameVersion: input.gameVersion, loader: input.loader,
    loaderVersion: input.loaderVersion || 'latest', gameDir, createdAt: Date.now(), versionId: null,
  };
  saveProfiles([...loadProfiles(), p]);
  return p;
}

function updateProfile(id, patch) {
  const all = loadProfiles();
  const p = all.find((x) => x.id === id);
  if (p) Object.assign(p, patch);
  saveProfiles(all);
  return p;
}

const isManaged = (dir) => {
  try { const d = fs.realpathSync(dir); const root = fs.realpathSync(instancesDir()); return d.startsWith(root + path.sep) && d !== root; } catch { return false; }
};

async function removeProfile(id, deleteFiles) {
  const all = loadProfiles();
  const pos = all.findIndex((p) => p.id === id);
  if (pos < 0) throw new Error('Profil nicht gefunden');
  const [removed] = all.splice(pos, 1);
  saveProfiles(all);
  if (!deleteFiles) return `Profil «${removed.name}» wurde entfernt. Die Spieldateien bleiben in ${removed.gameDir}.`;
  if (!fs.existsSync(removed.gameDir)) return `Profil «${removed.name}» wurde entfernt. Der Spielordner existierte nicht mehr.`;
  // Sicherheitsprüfung: Nur Ordner löschen, die der Launcher selbst unter …/SchmavisClient/instances angelegt hat.
  if (!isManaged(removed.gameDir)) {
    return `Profil «${removed.name}» wurde entfernt. Der Ordner ${removed.gameDir} wurde nicht gelöscht, weil er importiert und nicht vom Launcher angelegt wurde.`;
  }
  try { await fsp.rm(removed.gameDir, { recursive: true, force: true }); } catch (e) {
    throw new Error(`Profil entfernt, aber der Ordner konnte nicht vollständig gelöscht werden (läuft Minecraft noch?): ${e.message}`);
  }
  return `Profil «${removed.name}» und sein Spielordner wurden gelöscht.`;
}

// ───────────────────────── Netzwerk & Downloads ─────────────────────────

async function fetchOnce(url, timeoutMs = 900000) {
  const r = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

async function fetchBytes(url) {
  let last;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((res) => setTimeout(res, 700 * attempt));
    try { return await fetchOnce(url); } catch (e) { last = e; }
  }
  throw last;
}

async function fetchJson(url) { return JSON.parse((await fetchBytes(url)).toString('utf8')); }

async function modrinth(pathAndQuery) {
  const r = await fetch(`${MODRINTH}${pathAndQuery}`, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`Modrinth API: ${r.status}`);
  return r.json();
}

function sha1File(file) {
  try { return crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex'); } catch { return null; }
}

async function downloadTo(url, dest, sha1, size, offline = false) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let st = null;
  try { st = fs.statSync(dest); } catch { /* fehlt */ }
  // Schneller Weg: Datei vorhanden und Grösse stimmt → nicht erneut hashen
  if (st && st.isFile() && size > 0 && st.size === size) return;
  if (st && st.isFile()) {
    if (sha1 ? (sha1File(dest) || '').toLowerCase() === sha1.toLowerCase() : st.size > 0) return;
  }
  if (offline) throw new Error(`Offline-Modus: Datei fehlt oder ist beschädigt: ${dest}. Starte dieses Profil einmal mit Internetverbindung, damit alle Spieldateien geladen werden.`);
  if (!url) throw new Error(`Datei fehlt und hat keine Download-Adresse: ${dest}`);
  let last = '';
  for (let i = 0; i < 3; i++) {
    let bytes;
    try { bytes = await fetchBytes(url); } catch (e) { throw new Error(`Download fehlgeschlagen: ${e.message}`); }
    if (sha1 && crypto.createHash('sha1').update(bytes).digest('hex').toLowerCase() !== sha1.toLowerCase()) {
      last = `SHA1-Prüfung fehlgeschlagen für ${url}`;
      continue;
    }
    const tmp = dest + '.part';
    await fsp.writeFile(tmp, bytes);
    await fsp.rm(dest, { force: true });
    await fsp.rename(tmp, dest);
    return;
  }
  throw new Error(last);
}

// Parallel mit begrenzter Anzahl gleichzeitiger Aufgaben
async function pool(items, limit, worker) {
  let i = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const item = items[i++]; await worker(item); }
  });
  await Promise.all(runners);
}

// ───────────────────────── Modrinth ─────────────────────────

async function searchModrinth(query, kind, gameVersion, loader) {
  const projectKind = kind === 'datapack' ? 'mod' : kind;
  let facets;
  if (kind === 'datapack') facets = [[`project_type:${projectKind}`], ['categories:datapack'], [`versions:${gameVersion}`]];
  else if (kind === 'mod' && loader !== 'vanilla') facets = [[`project_type:${projectKind}`], [`versions:${gameVersion}`], [`categories:${loader}`]];
  else facets = [[`project_type:${projectKind}`], [`versions:${gameVersion}`]];
  const qs = new URLSearchParams({ query: query || '', limit: '40', facets: JSON.stringify(facets) });
  return (await modrinth(`/search?${qs}`)).hits || [];
}

async function getProjectVersions(projectId, gameVersion, loader) {
  const qs = new URLSearchParams({ game_versions: JSON.stringify([gameVersion]) });
  if (loader !== 'vanilla') qs.set('loaders', JSON.stringify([loader]));
  return modrinth(`/project/${encodeURIComponent(projectId)}/version?${qs}`);
}

async function projectType(id) {
  const v = await modrinth(`/project/${encodeURIComponent(id)}`);
  if ((v.categories || []).includes('datapack')) return 'datapack';
  return v.project_type || 'mod';
}

const primaryFile = (version) => (version.files || []).find((f) => f.primary) || (version.files || [])[0];

async function installRequiredDependencies(root, gameVersion, loader, gameDir) {
  const pending = [root];
  const seenVersions = new Set();
  const seenFiles = new Set();
  const modsDir = path.join(gameDir, 'mods');
  fs.mkdirSync(modsDir, { recursive: true });
  let installed = 0;
  while (pending.length) {
    const parent = pending.pop();
    for (const dep of (parent.dependencies || []).filter((d) => d.dependency_type === 'required')) {
      let dependency;
      if (dep.version_id) {
        dependency = await modrinth(`/version/${dep.version_id}`).catch((e) => { throw new Error(`Mod-Abhängigkeit ${dep.version_id}: ${e.message}`); });
      } else if (dep.project_id) {
        const versions = await getProjectVersions(dep.project_id, gameVersion, loader);
        dependency = versions.find((v) => (v.game_versions || []).includes(gameVersion) && (loader === 'vanilla' || (v.loaders || []).includes(loader)));
        if (!dependency) throw new Error(`Keine passende Version für erforderliche Abhängigkeit ${dep.project_id} gefunden.`);
      } else continue;
      if (seenVersions.has(dependency.id)) continue;
      seenVersions.add(dependency.id);
      const file = primaryFile(dependency);
      if (!file) throw new Error(`Abhängigkeit ${dependency.name} enthält keine Datei.`);
      const safeName = path.basename(dep.file_name || file.filename);
      if (!seenFiles.has(safeName)) {
        seenFiles.add(safeName);
        const dest = path.join(modsDir, safeName);
        if (!fs.existsSync(dest)) {
          await downloadTo(file.url, dest, file.hashes && file.hashes.sha1, file.size);
          installed++;
        }
      }
      pending.push(dependency);
    }
  }
  return installed;
}

async function installMrpack(file, gameDir) {
  const zip = new Zip(file);
  const index = zip.get('modrinth.index.json');
  if (!index) throw new Error('modrinth.index.json fehlt im Modpack');
  const manifest = JSON.parse(zip.read(index).toString('utf8'));
  if (!Array.isArray(manifest.files)) throw new Error('Modpack-Dateiliste fehlt');
  let installed = 0;
  for (const item of manifest.files) {
    if (item.env && item.env.client === 'unsupported') continue;
    const url = (item.downloads || [])[0];
    if (!item.path || !url) continue;
    await downloadTo(url, safeJoin(gameDir, item.path), item.hashes && item.hashes.sha1, item.fileSize);
    installed++;
  }
  zip.extractTo(gameDir, (name) => {
    for (const prefix of ['client-overrides/', 'overrides/']) {
      if (name.startsWith(prefix)) return name.slice(prefix.length) || null;
    }
    return null;
  });
  const deps = manifest.dependencies || {};
  const loader = ['fabric-loader', 'quilt-loader', 'forge', 'neoforge'].find((k) => deps[k]);
  return { installed, minecraft: deps.minecraft || null, loader: loader ? loader.replace('-loader', '') : 'vanilla', loaderVersion: loader ? deps[loader] : null };
}

async function installProject(projectId, profileId, versionId) {
  const p = getProfile(profileId);
  const version = versionId
    ? await modrinth(`/version/${encodeURIComponent(versionId)}`)
    : (await getProjectVersions(projectId, p.gameVersion, p.loader))[0];
  if (!version) throw new Error('Keine passende Version gefunden');
  const file = primaryFile(version);
  if (!file) throw new Error('Keine Download-Datei gefunden');
  const lower = file.filename.toLowerCase();
  const ptype = await projectType(projectId).catch(() => '');
  const folder = lower.endsWith('.mrpack') ? 'modpacks'
    : ptype === 'mod' && lower.endsWith('.jar') ? 'mods'
      : ptype === 'resourcepack' ? 'resourcepacks'
        : ptype === 'shader' ? 'shaderpacks'
          : ptype === 'datapack' ? 'datapacks' : 'downloads';
  const dest = path.join(p.gameDir, folder, path.basename(file.filename));
  await downloadTo(file.url, dest, file.hashes && file.hashes.sha1, file.size);

  if (lower.endsWith('.mrpack')) {
    const r = await installMrpack(dest, p.gameDir);
    // Anders als im Schmavis Client: Loader und Version des Packs werden automatisch ins Profil übernommen
    if (r.minecraft) updateProfile(p.id, { gameVersion: r.minecraft, loader: r.loader, loaderVersion: r.loaderVersion || 'latest', versionId: null });
    const loaderNote = r.minecraft ? ` Profil auf Minecraft ${r.minecraft} (${r.loader}) umgestellt${r.loader !== 'vanilla' ? ' – bitte «Loader reparieren» klicken' : ''}.` : '';
    return `Modpack installiert: ${r.installed} Dateien und Overrides.${loaderNote}`;
  }
  if (ptype === 'mod' && lower.endsWith('.jar')) {
    const count = await installRequiredDependencies(version, p.gameVersion, p.loader, p.gameDir);
    return count > 0
      ? `${file.filename} installiert. Zusätzlich wurden ${count} erforderliche Abhängigkeit(en) automatisch installiert.`
      : `${file.filename} installiert. Alle erforderlichen Abhängigkeiten waren bereits vorhanden oder nicht nötig.`;
  }
  return `${file.filename} wurde heruntergeladen nach ${dest}`;
}

// ───────────────────────── Versionen & Regeln ─────────────────────────

const osName = () => (IS_WIN ? 'windows' : process.platform === 'darwin' ? 'osx' : 'linux');

// Regeln mit "features" (Demo, eigene Auflösung, Quick Play) gelten nie – der Launcher aktiviert keines davon.
function ruleAllowed(rules) {
  if (!Array.isArray(rules)) return true;
  let allowed = false;
  for (const r of rules) {
    if (r.features && Object.keys(r.features).length) continue;
    let matches = true;
    if (r.os) {
      if (r.os.name && r.os.name !== osName()) matches = false;
      if (r.os.arch) {
        const a = process.arch;
        const ok = { x86: a === 'ia32', x86_64: a === 'x64', amd64: a === 'x64', arm64: a === 'arm64', aarch64: a === 'arm64' }[r.os.arch];
        if (!ok) matches = false;
      }
    }
    if (matches) allowed = (r.action || 'allow') === 'allow';
  }
  return allowed;
}

function collectArgs(list) {
  const out = [];
  for (const a of list || []) {
    if (typeof a === 'string') out.push(a);
    else if (ruleAllowed(a.rules)) {
      if (typeof a.value === 'string') out.push(a.value);
      else if (Array.isArray(a.value)) out.push(...a.value.filter((x) => typeof x === 'string'));
    }
  }
  return out;
}

// ${...} ersetzen; unbekannte Platzhalter samt vorangehendem "--flag" weglassen
function substitute(args, vars) {
  const out = [];
  for (const arg of args) {
    let value = arg;
    for (const [k, v] of Object.entries(vars)) if (value.includes(k)) value = value.split(k).join(v);
    if (value.includes('${')) {
      if (value.startsWith('${') && out.length && out[out.length - 1].startsWith('--')) out.pop();
      continue;
    }
    out.push(value);
  }
  return out;
}

function mavenPath(name) {
  const [coords, ext = 'jar'] = name.split('@');
  const parts = coords.split(':');
  if (parts.length < 3) return null;
  const [group, artifact, version, classifier] = parts;
  const file = classifier ? `${artifact}-${version}-${classifier}.${ext}` : `${artifact}-${version}.${ext}`;
  return `${group.replace(/\./g, '/')}/${artifact}/${version}/${file}`;
}

function libraryKey(name) {
  const [coords, ext = 'jar'] = name.split('@');
  const parts = coords.split(':');
  if (parts.length <= 2) return name;
  if (parts.length === 3) return `${parts[0]}:${parts[1]}@${ext}`;
  return `${parts[0]}:${parts[1]}:${parts[3]}@${ext}`;
}

function mergeInherited(child, parent) {
  const meta = JSON.parse(JSON.stringify(child));
  for (const key of ['assetIndex', 'assets', 'javaVersion', 'type', 'mainClass', 'minecraftArguments']) {
    if (meta[key] == null && parent[key] != null) meta[key] = parent[key];
  }
  if (!(meta.downloads && meta.downloads.client) && parent.downloads && parent.downloads.client) {
    meta.downloads = { ...(meta.downloads || {}), client: parent.downloads.client };
  }
  const childLibs = child.libraries || [];
  const childKeys = new Set(childLibs.filter((l) => l.name).map((l) => libraryKey(l.name)));
  meta.libraries = [...(parent.libraries || []).filter((l) => !l.name || !childKeys.has(libraryKey(l.name))), ...childLibs];
  if ((parent.arguments && typeof parent.arguments === 'object') || (child.arguments && typeof child.arguments === 'object')) {
    meta.arguments = {};
    for (const key of ['jvm', 'game']) {
      meta.arguments[key] = [...((parent.arguments || {})[key] || []), ...((child.arguments || {})[key] || [])];
    }
  }
  return meta;
}

async function getMinecraftVersions() {
  const v = await fetchJson(VERSION_MANIFEST);
  return (v.versions || []).filter((x) => x.type === 'release').map((x) => x.id).slice(0, 100);
}

async function getFabricLoaderVersions() {
  const v = await fetchJson('https://meta.fabricmc.net/v2/versions/loader').catch((e) => { throw new Error(`Fabric-Metadaten konnten nicht geladen werden: ${e.message}`); });
  const list = (Array.isArray(v) ? v : []).map((x) => x.version).filter(Boolean).slice(0, 30);
  if (!list.length) throw new Error('Fabric-Metadaten enthalten keine Loader-Versionen');
  return list;
}

async function ensureVanilla(gameDir, gameVersion, offline) {
  const versionDir = path.join(gameDir, 'versions', gameVersion);
  const cached = path.join(versionDir, `${gameVersion}.json`);
  let meta = null;
  try {
    const v = JSON.parse(fs.readFileSync(cached, 'utf8'));
    if ((v.downloads && v.downloads.client) || typeof v.inheritsFrom === 'string') meta = v;
  } catch { /* nicht vorhanden */ }
  if (!meta) {
    if (offline) throw new Error(`Offline-Modus: Minecraft ${gameVersion} wurde noch nicht installiert. Starte das Profil einmal online.`);
    const manifest = await fetchJson(VERSION_MANIFEST);
    const entry = (manifest.versions || []).find((x) => x.id === gameVersion);
    if (!entry) throw new Error(`Minecraft ${gameVersion} ist im Mojang-Manifest nicht vorhanden`);
    meta = await fetchJson(entry.url);
    fs.mkdirSync(versionDir, { recursive: true });
    fs.writeFileSync(cached, JSON.stringify(meta, null, 2));
  }
  const c = meta.downloads && meta.downloads.client;
  if (c) await downloadTo(c.url, path.join(versionDir, `${gameVersion}.jar`), c.sha1, c.size, offline);
  return meta;
}

// ───────────────────────── Java ─────────────────────────

function javaExecutable() {
  const name = IS_WIN ? 'java.exe' : 'java';
  if (process.env.JAVA_HOME) {
    const p = path.join(process.env.JAVA_HOME, 'bin', name);
    if (fs.existsSync(p)) return p;
  }
  return name;
}

function javaMajorOf(java) {
  return new Promise((resolve) => {
    execFile(java, ['-version'], { windowsHide: true, timeout: 15000 }, (err, stdout, stderr) => {
      const text = `${stderr || ''}${stdout || ''}`;
      const m = text.match(/"([^"]+)"/);
      if (!m) return resolve(null);
      const parts = m[1].split(/[._\-+]/);
      const first = parseInt(parts[0], 10);
      resolve(first === 1 ? parseInt(parts[1], 10) || null : first || null);
    });
  });
}

function fallbackJavaMajor(gameVersion) {
  const [a = 1, b = 21, c = 0] = String(gameVersion).split('.').map((x) => parseInt(x, 10) || 0);
  if (a >= 26) return 25;
  if (b <= 16) return 8;
  if (b < 20 || (b === 20 && c < 5)) return 17;
  return 21;
}

function findJava(root) {
  const name = IS_WIN ? 'java.exe' : 'java';
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isFile() && e.name === name && path.basename(dir) === 'bin') return p;
      if (e.isDirectory()) stack.push(p);
    }
  }
  return null;
}

async function ensureJava(major, offline) {
  if (major === 16) major = 17; // Java 16 gibt es nicht mehr; Minecraft 1.17 läuft mit 17
  const runtime = path.join(baseDir(), 'runtime', `java-${major}`);
  const existing = findJava(runtime);
  if (existing) return existing;
  const system = javaExecutable();
  if ((await javaMajorOf(system)) === major) return system;
  if (offline) throw new Error(`Offline-Modus: Java ${major} ist noch nicht installiert. Starte das Profil einmal online.`);
  const osId = IS_WIN ? 'windows' : process.platform === 'darwin' ? 'mac' : 'linux';
  const archs = process.arch === 'x64' ? ['x64'] : process.arch === 'arm64' ? (process.platform === 'linux' ? ['aarch64'] : ['aarch64', 'x64']) : [];
  if (!archs.length) throw new Error('Automatischer Java-Download unterstützt derzeit x64 und ARM64.');
  progress(`Java ${major} wird einmalig heruntergeladen (ca. 50 MB)…`);
  let bytes = null;
  let lastError = '';
  for (const arch of archs) {
    try { bytes = await fetchBytes(`https://api.adoptium.net/v3/binary/latest/${major}/ga/${osId}/${arch}/jre/hotspot/normal/eclipse`); break; } catch (e) { lastError = e.message; }
  }
  if (!bytes) throw new Error(`Java ${major} konnte nicht heruntergeladen werden: ${lastError}`);
  progress(`Java ${major} wird entpackt…`);
  const tmp = runtime + '.partial';
  await fsp.rm(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  if (IS_WIN) new Zip(bytes).extractTo(tmp);
  else {
    const archive = path.join(tmp, 'jre.tar.gz');
    fs.writeFileSync(archive, bytes);
    await new Promise((res, rej) => execFile('tar', ['-xzf', archive, '-C', tmp], (e) => (e ? rej(new Error(`Java-Archiv entpacken: ${e.message}`)) : res())));
    fs.rmSync(archive, { force: true });
  }
  await fsp.rm(runtime, { recursive: true, force: true });
  fs.renameSync(tmp, runtime);
  const p = findJava(runtime);
  if (!p) throw new Error('Java wurde heruntergeladen, aber java ausführbar nicht gefunden');
  if (!IS_WIN) fs.chmodSync(p, 0o755);
  if ((await javaMajorOf(p)) == null) throw new Error(`Die heruntergeladene Java-Laufzeit (${p}) lässt sich nicht starten.`);
  return p;
}

// ───────────────────────── Mod-Loader ─────────────────────────

function ensureLauncherProfiles(dir) {
  const p = path.join(dir, 'launcher_profiles.json');
  if (!fs.existsSync(p)) fs.writeFileSync(p, '{"profiles":{},"settings":{},"version":3}');
}

function findLoaderVersion(dir, loader, gameVersion, preferred) {
  const versions = path.join(dir, 'versions');
  if (preferred && fs.existsSync(path.join(versions, preferred, `${preferred}.json`))) return preferred;
  let best = null;
  let entries = [];
  try { entries = fs.readdirSync(versions); } catch { return null; }
  for (const id of entries) {
    const lower = id.toLowerCase();
    const nameOk = loader === 'forge' ? lower.includes('forge') && !lower.includes('neoforge')
      : loader === 'fabric' ? lower.includes('fabric-loader')
        : loader === 'quilt' ? lower.includes('quilt-loader') : lower.includes(loader);
    if (!nameOk) continue;
    const json = path.join(versions, id, `${id}.json`);
    try {
      const v = JSON.parse(fs.readFileSync(json, 'utf8'));
      if (v.inheritsFrom !== gameVersion) continue;
      const mtime = fs.statSync(json).mtimeMs;
      if (!best || mtime > best.mtime) best = { mtime, id };
    } catch { /* ungültig */ }
  }
  return best ? best.id : null;
}

function neoforgePrefix(gameVersion) {
  if (gameVersion.startsWith('1.')) {
    const [major = '', minor = '0'] = gameVersion.slice(2).split('.');
    return `${major}.${minor}.`;
  }
  return `${gameVersion}.`;
}

function runJava(java, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(java, args, { cwd, windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; if (stdout.length > 200000) stdout = stdout.slice(-100000); });
    child.stderr.on('data', (d) => { stderr += d; if (stderr.length > 200000) stderr = stderr.slice(-100000); });
    child.on('error', (e) => reject(new Error(`Java konnte nicht gestartet werden: ${e.message}`)));
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

const tail = (text, n) => String(text || '').split(/\r?\n/).slice(-n).join('\n');

async function installLoader(profileId) {
  const p = getProfile(profileId);
  const { loader, gameVersion } = p;
  const loaderVersion = p.loaderVersion || 'latest';
  const dir = p.gameDir;
  fs.mkdirSync(dir, { recursive: true });
  progress(`Minecraft ${gameVersion} wird für die Loader-Installation vorbereitet…`);
  const vanilla = await ensureVanilla(dir, gameVersion, false);
  if (loader === 'vanilla') return `Minecraft ${gameVersion} ist bereit.`;
  const javaMajor = (vanilla.javaVersion && vanilla.javaVersion.majorVersion) || fallbackJavaMajor(gameVersion);
  const latest = !loaderVersion || loaderVersion === 'latest';

  let url; let args; let ver; let expected;
  if (loader === 'fabric') {
    ver = latest ? (await getFabricLoaderVersions())[0] : loaderVersion;
    const installers = await fetchJson('https://meta.fabricmc.net/v2/versions/installer');
    const iv = installers[0] && installers[0].version;
    if (!iv) throw new Error('Keine Fabric-Installer-Version verfügbar');
    url = `https://maven.fabricmc.net/net/fabricmc/fabric-installer/${iv}/fabric-installer-${iv}.jar`;
    args = ['client', '-dir', dir, '-mcversion', gameVersion, '-loader', ver, '-noprofile'];
    expected = `fabric-loader-${ver}-${gameVersion}`;
  } else if (loader === 'quilt') {
    const versions = await fetchJson(`https://meta.quiltmc.org/v3/versions/loader/${gameVersion}`);
    ver = latest ? (versions[0] && versions[0].loader && versions[0].loader.version) : loaderVersion;
    if (!ver) throw new Error('Keine Quilt-Version verfügbar');
    const data = await fetchBytes(`https://meta.quiltmc.org/v3/versions/loader/${gameVersion}/${ver}/profile/json`);
    const id = JSON.parse(data.toString('utf8')).id;
    if (!id) throw new Error('Quilt-Profil-ID fehlt');
    const vdir = path.join(dir, 'versions', id);
    fs.mkdirSync(vdir, { recursive: true });
    fs.writeFileSync(path.join(vdir, `${id}.json`), data);
    updateProfile(p.id, { loaderVersion: ver, versionId: id });
    return `Quilt ${ver} für Minecraft ${gameVersion} wurde installiert. Bibliotheken werden beim ersten Start geladen.`;
  } else if (loader === 'forge') {
    const promo = await fetchJson('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json');
    ver = latest ? (promo.promos[`${gameVersion}-recommended`] || promo.promos[`${gameVersion}-latest`]) : loaderVersion;
    if (!ver) throw new Error('Keine passende Forge-Version gefunden');
    const full = `${gameVersion}-${ver}`;
    url = `https://maven.minecraftforge.net/net/minecraftforge/forge/${full}/forge-${full}-installer.jar`;
    args = ['--installClient', dir];
    expected = `${gameVersion}-forge-${ver}`;
  } else if (loader === 'neoforge') {
    const xml = (await fetchBytes('https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml')).toString('utf8');
    const prefix = neoforgePrefix(gameVersion);
    const matching = [...xml.matchAll(/<version>([^<]+)<\/version>/g)].map((m) => m[1]).filter((v) => v.startsWith(prefix));
    ver = latest ? ([...matching].reverse().find((v) => !/beta|alpha/.test(v)) || matching[matching.length - 1]) : loaderVersion;
    if (!ver) throw new Error('Keine passende NeoForge-Version gefunden');
    url = `https://maven.neoforged.net/releases/net/neoforged/neoforge/${ver}/neoforge-${ver}-installer.jar`;
    args = ['--installClient', dir];
    expected = `neoforge-${ver}`;
  } else {
    throw new Error(`Unbekannter Modloader: ${loader}`);
  }

  ensureLauncherProfiles(dir);
  progress(`${loader}-Installer wird heruntergeladen…`);
  const bytes = await fetchBytes(url).catch((e) => { throw new Error(`Installer-Download: ${e.message}`); });
  const installer = path.join(dir, `${loader}-installer.jar`);
  fs.writeFileSync(installer, bytes);
  const java = await ensureJava(javaMajor, false);
  progress(`${loader} ${ver} wird installiert. Das kann bei Forge/NeoForge einige Minuten dauern…`);
  const out = await runJava(java, ['-jar', installer, ...args], dir);
  fs.rmSync(installer, { force: true });
  fs.rmSync(path.join(dir, `${loader}-installer.jar.log`), { force: true });
  if (out.code !== 0) {
    throw new Error(`${loader}-Installer wurde mit Fehler beendet (Code ${out.code}).\n${tail(out.stderr, 15)}\n${tail(out.stdout, 15)}`);
  }
  const versionId = findLoaderVersion(dir, loader, gameVersion, expected);
  if (!versionId) throw new Error(`${loader}-Installer lief durch, aber im Ordner versions wurde keine passende Versionsdatei gefunden.\n${tail(out.stdout, 15)}`);
  updateProfile(p.id, { loaderVersion: ver, versionId });
  return `${loader} ${ver} für Minecraft ${gameVersion} wurde installiert (${versionId}).`;
}

// ───────────────────────── Spielstart ─────────────────────────

const running = new Map(); // Profil-ID → Prozess

function offlineUuid(username) {
  const b = crypto.createHash('md5').update(`OfflinePlayer:${username}`).digest();
  b[6] = (b[6] & 0x0f) | 0x30;
  b[8] = (b[8] & 0x3f) | 0x80;
  return b.toString('hex');
}

async function prepareAndLaunch(p, account, offline, onExit) {
  progress(`Profil ${p.name} wird vorbereitet…`);
  const dir = p.gameDir;
  fs.mkdirSync(dir, { recursive: true });

  // 1. Version bestimmen
  const versionId = p.loader === 'vanilla' ? p.gameVersion : findLoaderVersion(dir, p.loader, p.gameVersion, p.versionId);
  if (!versionId) throw new Error(`${p.loader} ist für Minecraft ${p.gameVersion} nicht installiert. Bitte im Profil «Loader reparieren» klicken.`);

  // 2. Metadaten (Loader-Version mit Vanilla zusammenführen)
  let meta;
  if (p.loader === 'vanilla') meta = await ensureVanilla(dir, p.gameVersion, offline);
  else {
    const metaPath = path.join(dir, 'versions', versionId, `${versionId}.json`);
    let child;
    try { child = JSON.parse(fs.readFileSync(metaPath, 'utf8')); } catch (e) { throw new Error(`${versionId}.json ist ungültig: ${e.message}`); }
    meta = child.inheritsFrom ? mergeInherited(child, await ensureVanilla(dir, child.inheritsFrom, offline)) : child;
  }

  // 3. Java
  const javaMajor = (meta.javaVersion && meta.javaVersion.majorVersion) || fallbackJavaMajor(p.gameVersion);
  progress(`Java ${javaMajor} wird geprüft…`);
  const java = await ensureJava(javaMajor, offline);

  // 4. Bibliotheken + Natives
  progress('Lade Minecraft-Bibliotheken…');
  const libroot = path.join(dir, 'libraries');
  const cp = [];
  const natives = [];
  const libs = meta.libraries || [];
  for (let index = 0; index < libs.length; index++) {
    const lib = libs[index];
    if (!ruleAllowed(lib.rules)) continue;
    if (index % 20 === 0) progress(`Lade Minecraft-Bibliotheken: ${index}/${libs.length}`);
    const name = lib.name || '';
    const downloads = lib.downloads && typeof lib.downloads === 'object' ? lib.downloads : null;
    const artifact = downloads && downloads.artifact && typeof downloads.artifact === 'object' ? downloads.artifact : null;
    let target = null;
    if (artifact) {
      const rel = artifact.path || mavenPath(name);
      if (rel) target = { dest: safeJoin(libroot, rel), url: artifact.url || '', sha1: artifact.sha1, size: artifact.size };
    } else if (!downloads && !lib.natives) {
      // Maven-Format (Fabric, Quilt, ältere Forge-Versionen)
      const rel = mavenPath(name);
      if (rel) {
        let base = lib.url || MOJANG_LIBRARIES;
        if (!base.endsWith('/')) base += '/';
        target = { dest: safeJoin(libroot, rel), url: base + rel, sha1: lib.sha1, size: lib.size };
      }
    }
    if (target) {
      if (!target.url) {
        // Vom Forge/NeoForge-Installer erzeugte Dateien haben keine Download-Adresse
        if (!fs.existsSync(target.dest)) throw new Error(`Bibliothek ${name} fehlt. Bitte im Profil «Loader reparieren» klicken.`);
      } else {
        await downloadTo(target.url, target.dest, target.sha1, target.size, offline).catch((e) => { throw new Error(`Bibliothek ${name}: ${e.message}`); });
      }
      if (!cp.includes(target.dest)) cp.push(target.dest);
    }
    // Alte Versionen (bis 1.18): Natives als Classifier
    const classifierRaw = lib.natives && lib.natives[osName()];
    if (classifierRaw) {
      const classifier = classifierRaw.replace('${arch}', process.arch === 'ia32' ? '32' : '64');
      const native = downloads && downloads.classifiers && downloads.classifiers[classifier];
      if (native && native.path && native.url) {
        const dest = safeJoin(libroot, native.path);
        await downloadTo(native.url, dest, native.sha1, native.size, offline);
        natives.push({ jar: dest, excludes: (lib.extract && lib.extract.exclude) || [] });
      }
    }
  }
  const nativeDir = path.join(dir, 'natives', versionId);
  fs.mkdirSync(nativeDir, { recursive: true });
  const marker = path.join(nativeDir, '.schmavis-extracted');
  if (!fs.existsSync(marker) && natives.length) {
    for (const { jar, excludes } of natives) {
      new Zip(jar).extractTo(nativeDir, (n) => (n.endsWith('/') || n.startsWith('META-INF/') || excludes.some((x) => n.startsWith(x)) ? null : n));
    }
    fs.writeFileSync(marker, 'ok');
  }

  // 5. Assets
  progress('Lade Asset-Index…');
  const ai = meta.assetIndex;
  if (!ai || !ai.id) throw new Error('Asset-Index fehlt');
  const assetsRoot = path.join(dir, 'assets');
  const assetPath = path.join(assetsRoot, 'indexes', `${ai.id}.json`);
  await downloadTo(ai.url || '', assetPath, ai.sha1, ai.size, offline);
  const assets = JSON.parse(fs.readFileSync(assetPath, 'utf8'));
  let gameAssets = assetsRoot;
  const objects = assets.objects || {};
  const total = Object.keys(objects).length;
  if (total) {
    const seen = new Set();
    const hashes = Object.values(objects).filter((o) => o.hash && o.hash.length > 2 && !seen.has(o.hash) && seen.add(o.hash));
    let done = 0;
    progress(`Lade Minecraft-Assets: 0/${hashes.length}`);
    await pool(hashes, 24, async (o) => {
      const sub = o.hash.slice(0, 2);
      await downloadTo(`https://resources.download.minecraft.net/${sub}/${o.hash}`, path.join(assetsRoot, 'objects', sub, o.hash), o.hash, o.size, offline);
      done++;
      if (done === hashes.length || done % 100 === 0) progress(`Lade Minecraft-Assets: ${done}/${hashes.length}`);
    });
    // Sehr alte Versionen erwarten die Assets unter ihrem Klartext-Namen
    if (assets.map_to_resources || assets.virtual) {
      const target = assets.map_to_resources ? path.join(dir, 'resources') : path.join(assetsRoot, 'virtual', ai.id);
      for (const [key, o] of Object.entries(objects)) {
        if (!o.hash || o.hash.length <= 2) continue;
        const dest = safeJoin(target, key);
        if (!fs.existsSync(dest)) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.copyFileSync(path.join(assetsRoot, 'objects', o.hash.slice(0, 2), o.hash), dest);
        }
      }
      gameAssets = target;
    }
    progress(`Assets vollständig (${total}). Starte Minecraft…`);
  }

  // 6. Client-JAR
  const client = meta.downloads && meta.downloads.client;
  if (client && client.url) {
    const jar = path.join(dir, 'versions', versionId, `${versionId}.jar`);
    await downloadTo(client.url, jar, client.sha1, client.size, offline);
    cp.push(jar);
  }

  // 7. Argumente
  const sep = IS_WIN ? ';' : ':';
  const classpath = cp.join(sep);
  const vars = {
    '${natives_directory}': nativeDir,
    '${launcher_name}': 'GameHub',
    '${launcher_version}': '1.0',
    '${classpath}': classpath,
    '${classpath_separator}': sep,
    '${library_directory}': libroot,
    '${auth_player_name}': account.username,
    '${auth_uuid}': account.uuid,
    '${auth_access_token}': offline ? '0' : account.accessToken,
    '${auth_session}': offline ? '0' : `token:${account.accessToken}:${account.uuid}`,
    '${user_type}': offline ? 'legacy' : 'msa',
    '${version_name}': versionId,
    '${version_type}': meta.type || 'release',
    '${game_directory}': dir,
    '${assets_root}': assetsRoot,
    '${game_assets}': gameAssets,
    '${assets_index_name}': ai.id,
    '${auth_xuid}': '0',
    '${clientid}': '0',
    '${user_properties}': '{}',
  };
  let jvmRaw = collectArgs(meta.arguments && meta.arguments.jvm);
  if (!jvmRaw.length) {
    if (process.platform === 'darwin') jvmRaw.push('-XstartOnFirstThread');
    jvmRaw.push('-Djava.library.path=${natives_directory}', '-cp', '${classpath}');
  }
  let gameRaw;
  if (meta.arguments && Array.isArray(meta.arguments.game) && meta.arguments.game.length) gameRaw = collectArgs(meta.arguments.game);
  else if (typeof meta.minecraftArguments === 'string') gameRaw = meta.minecraftArguments.split(/\s+/).filter(Boolean);
  else gameRaw = ['--username', '${auth_player_name}', '--version', '${version_name}', '--gameDir', '${game_directory}', '--assetsDir', '${assets_root}', '--assetIndex', '${assets_index_name}', '--uuid', '${auth_uuid}', '--accessToken', '${auth_access_token}', '--userType', '${user_type}'];

  const jvm = substitute(jvmRaw, vars);
  const finalArgs = [];
  if (!jvm.some((a) => a.startsWith('-Xmx'))) {
    const ram = p.memoryMb ? `-Xmx${p.memoryMb}M` : (p.loader === 'vanilla' ? '-Xmx2G' : '-Xmx4G');
    finalArgs.push(ram, '-Xms512M');
  }
  finalArgs.push(...jvm);
  if (!finalArgs.some((a) => a === '-cp' || a === '-classpath')) finalArgs.push('-cp', classpath);
  if (!meta.mainClass) throw new Error('Minecraft mainClass fehlt');
  finalArgs.push(meta.mainClass, ...substitute(gameRaw, vars));

  // 8. Starten – Ausgabe landet in logs/schmavis-launch.log
  const logDir = path.join(dir, 'logs');
  fs.mkdirSync(logDir, { recursive: true });
  const logPath = path.join(logDir, 'schmavis-launch.log');
  const logFd = fs.openSync(logPath, 'w');
  const javaw = IS_WIN && java.toLowerCase().endsWith('java.exe') && fs.existsSync(java.slice(0, -8) + 'javaw.exe') ? java.slice(0, -8) + 'javaw.exe' : java;
  let child;
  try {
    child = spawn(javaw, finalArgs, { cwd: dir, stdio: ['ignore', logFd, logFd], windowsHide: true, detached: false });
  } catch (e) {
    fs.closeSync(logFd);
    throw new Error(`Minecraft konnte nicht gestartet werden (${java}): ${e.message}`);
  }
  const started = Date.now();
  running.set(p.id, child);
  child.on('error', (e) => { running.delete(p.id); onExit(`Minecraft konnte nicht gestartet werden (${java}): ${e.message}`, true); });
  child.on('exit', (code) => {
    running.delete(p.id);
    try { fs.closeSync(logFd); } catch { /* schon zu */ }
    if (code === 0) onExit('Minecraft wurde beendet.', false);
    else {
      let logTail = '';
      try { logTail = tail(fs.readFileSync(logPath, 'utf8'), 12); } catch { /* kein Log */ }
      onExit(`Minecraft wurde mit Fehler beendet (Code ${code}) nach ${Math.round((Date.now() - started) / 1000)} s. Log: ${logPath}\n${logTail}`, true);
    }
  });
  updateProfile(p.id, { lastPlayed: Date.now() });
  return `Minecraft ${versionId} wurde gestartet (Prozess ${child.pid}, Java ${javaMajor}).`;
}

module.exports = {
  baseDir, loadProfiles, getProfile, createProfile, updateProfile, removeProfile, isManaged,
  searchModrinth, getProjectVersions, installProject, getMinecraftVersions, getFabricLoaderVersions,
  installLoader, prepareAndLaunch, offlineUuid, setProgress, running,
  // für Tests
  _internal: { installMrpack, ruleAllowed, collectArgs, substitute, mavenPath, libraryKey, mergeInherited, neoforgePrefix, fallbackJavaMajor, findLoaderVersion },
};
