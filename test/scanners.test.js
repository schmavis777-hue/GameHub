// Testet die Scanner mit nachgebauten Launcher-Ordnern (läuft auf jedem OS: npm test)
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseVdf } = require('../src/scanners/vdf');
const { parseRegOutput } = require('../src/registry');
const { scanSteam, scanSteamHidden } = require('../src/scanners/steam');
const { scanEpic } = require('../src/scanners/epic');
const { readContentIds } = require('../src/scanners/ea');
const { scanGog } = require('../src/scanners/gog');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gamehub-'));

// --- VDF ---
const v = parseVdf('"AppState"\n{\n\t"appid"\t\t"570"\n\t"name"\t\t"Dota \\"2\\""\n\t"UserConfig"\n\t{\n\t\t"language"\t\t"german"\n\t}\n}');
assert.strictEqual(v.AppState.appid, '570');
assert.strictEqual(v.AppState.name, 'Dota "2"');
assert.strictEqual(v.AppState.UserConfig.language, 'german');

// --- Steam ---
const steam = path.join(tmp, 'Steam');
const lib2 = path.join(tmp, 'Lib2');
fs.mkdirSync(path.join(steam, 'steamapps'), { recursive: true });
fs.mkdirSync(path.join(lib2, 'steamapps'), { recursive: true });
fs.writeFileSync(path.join(steam, 'steamapps', 'libraryfolders.vdf'),
  `"libraryfolders"\n{\n "0"\n {\n  "path" "${steam.replace(/\\/g, '\\\\')}"\n }\n "1"\n {\n  "path" "${lib2.replace(/\\/g, '\\\\')}"\n }\n}`);
const acf = (id, name, flags) => `"AppState"\n{\n "appid" "${id}"\n "name" "${name}"\n "StateFlags" "${flags}"\n "installdir" "${name}"\n "SizeOnDisk" "1073741824"\n "LastPlayed" "1700000000"\n}`;
fs.writeFileSync(path.join(steam, 'steamapps', 'appmanifest_413150.acf'), acf(413150, 'Stardew Valley', 4));
fs.writeFileSync(path.join(lib2, 'steamapps', 'appmanifest_1245620.acf'), acf(1245620, 'ELDEN RING', 6));
fs.writeFileSync(path.join(lib2, 'steamapps', 'appmanifest_228980.acf'), acf(228980, 'Steamworks Common Redistributables', 4));

// --- Epic ---
const manifests = path.join(tmp, 'Manifests');
fs.mkdirSync(manifests);
fs.writeFileSync(path.join(manifests, 'A.item'), JSON.stringify({ DisplayName: 'Fortnite', AppName: 'Fortnite', CatalogNamespace: 'fn', CatalogItemId: 'abc', InstallLocation: 'C:\\Fortnite', LaunchExecutable: 'FortniteLauncher.exe', InstallSize: 5, AppCategories: ['public', 'games'] }));
fs.writeFileSync(path.join(manifests, 'B.item'), JSON.stringify({ DisplayName: 'Some DLC', AppName: 'DLC1', MainGameAppName: 'Fortnite', CatalogNamespace: 'fn', CatalogItemId: 'd', InstallLocation: 'C:\\x' }));
fs.writeFileSync(path.join(manifests, 'C.item'), JSON.stringify({ DisplayName: 'Unreal Engine', AppName: 'UE_5', CatalogNamespace: 'ue', CatalogItemId: 'u', InstallLocation: 'C:\\UE', AppCategories: ['engines'] }));

// --- EA installerdata.xml ---
const eaDir = path.join(tmp, 'Apex');
fs.mkdirSync(path.join(eaDir, '__Installer'), { recursive: true });
fs.writeFileSync(path.join(eaDir, '__Installer', 'installerdata.xml'), '<DiPManifest><contentIDs><contentID>Origin.OFR.50.0002694</contentID><contentID>1035052</contentID></contentIDs><gameTitles><gameTitle locale="en_US">Apex Legends</gameTitle></gameTitles></DiPManifest>');

(async () => {
  const s = await scanSteam({ steamPath: steam });
  assert.deepStrictEqual(s.map((g) => g.title).sort(), ['ELDEN RING', 'Stardew Valley']);
  const elden = s.find((g) => g.key === '1245620');
  assert.strictEqual(elden.needsUpdate, true);
  assert.strictEqual(elden.launchUri, 'steam://rungameid/1245620');
  assert.strictEqual(s.find((g) => g.key === '413150').needsUpdate, false);
  assert.strictEqual(elden.lastPlayed, 1700000000000);

  const e = await scanEpic({ epicManifests: manifests });
  assert.strictEqual(e.length, 1);
  assert.strictEqual(e[0].launchUri, 'com.epicgames.launcher://apps/fn%3Aabc%3AFortnite?action=launch&silent=true');

  const ea = readContentIds(eaDir);
  assert.deepStrictEqual(ea.ids, ['Origin.OFR.50.0002694', '1035052']);
  assert.strictEqual(ea.title, 'Apex Legends');

  const reg = parseRegOutput('\r\nHKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs\\635\r\n    InstallDir    REG_SZ    C:/Program Files (x86)/Ubisoft/Rainbow Six Siege/\r\n    Empty    REG_SZ\r\n');
  const k = 'HKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs\\635';
  assert.strictEqual(reg[k].InstallDir, 'C:/Program Files (x86)/Ubisoft/Rainbow Six Siege/');
  assert.strictEqual(reg[k].Empty, '');

  // --- In Steam versteckte Spiele ---
  const ud = path.join(steam, 'userdata', '12345', 'config', 'cloudstorage');
  fs.mkdirSync(ud, { recursive: true });
  fs.writeFileSync(path.join(ud, 'cloud-storage-namespace-1.json'), JSON.stringify([
    ['user-collections.hidden', { key: 'user-collections.hidden', value: JSON.stringify({ id: 'hidden', name: 'Hidden', added: [413150, 730], removed: [730] }) }],
    ['user-collections.uc-abc', { key: 'user-collections.uc-abc', value: JSON.stringify({ id: 'uc-abc', added: [1245620] }) }],
  ]));
  const old = path.join(steam, 'userdata', '777', '7', 'remote');
  fs.mkdirSync(old, { recursive: true });
  fs.writeFileSync(path.join(old, 'sharedconfig.vdf'), '"UserRoamingConfigStore"\n{\n "Software"\n {\n  "Valve"\n  {\n   "Steam"\n   {\n    "apps"\n    {\n     "570"\n     {\n      "Hidden" "1"\n     }\n    }\n   }\n  }\n }\n}');
  const hiddenNew = await scanSteamHidden({ steamPath: steam, steamId: String(76561197960265728n + 12345n) });
  assert.deepStrictEqual([...hiddenNew], ['413150']);
  fs.writeFileSync(path.join(ud, 'cloud-storage-namespace-1.modified.json'), JSON.stringify([
    ['user-collections.hidden', { key: 'user-collections.hidden', value: JSON.stringify({ id: 'hidden', added: [413150, 1245620], removed: [] }) }],
  ]));
  const hiddenMod = await scanSteamHidden({ steamPath: steam, steamId: String(76561197960265728n + 12345n) });
  assert.deepStrictEqual([...hiddenMod].sort(), ['1245620', '413150']);
  const hiddenOld = await scanSteamHidden({ steamPath: steam, steamId: String(76561197960265728n + 777n) });
  assert.deepStrictEqual([...hiddenOld], ['570']);

  // --- GOG ---
  const gogDir = path.join(tmp, 'GOG', 'Witcher3');
  fs.mkdirSync(gogDir, { recursive: true });
  fs.writeFileSync(path.join(gogDir, 'goggame-1207664663.info'), JSON.stringify({ name: 'The Witcher 3', playTasks: [{ isPrimary: true, path: 'bin\\x64\\witcher3.exe' }] }));
  fs.writeFileSync(path.join(gogDir, 'unins000.exe'), '');
  const gogReg = {
    'HKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\GOG.com\\Games\\1207664663': { gameID: '1207664663', gameName: 'The Witcher 3: Wild Hunt', path: gogDir },
    'HKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\GOG.com\\Games\\1495134320': { gameID: '1495134320', gameName: 'Some DLC', path: gogDir, dependsOn: '1207664663' },
  };
  const withGalaxy = await scanGog({ registry: gogReg, galaxyExe: 'C:\\GOG Galaxy\\GalaxyClient.exe' });
  assert.strictEqual(withGalaxy.length, 1);
  assert.strictEqual(withGalaxy[0].title, 'The Witcher 3: Wild Hunt');
  assert.deepStrictEqual(withGalaxy[0].launchExec.args.slice(0, 2), ['/command=runGame', '/gameId=1207664663']);
  assert.ok(withGalaxy[0].uninstallExec.file.endsWith('unins000.exe'));
  const noGalaxy = await scanGog({ registry: gogReg, galaxyExe: null });
  assert.ok(noGalaxy[0].launchExec.file.endsWith('witcher3.exe'), 'ohne Galaxy direkt starten');

  console.log('✓ Alle Scanner-Tests bestanden');
  fs.rmSync(tmp, { recursive: true, force: true });
})().catch((err) => { console.error(err); process.exit(1); });
