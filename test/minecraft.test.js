// Tests für den Minecraft-Bereich (Schmavis) – ohne Netzwerk und ohne Electron (npm test)
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gamehub-mc-'));
process.env.APPDATA = tmp;
const mc = require('../src/minecraft/core');
const { Zip } = require('../src/minecraft/zip');
const { translateMc } = require('../src/minecraft/i18n');
const c = mc._internal;

(async () => {
  // Hilfsfunktionen aus dem Schmavis Client
  assert.strictEqual(c.mavenPath('net.fabricmc:fabric-loader:0.16.9'), 'net/fabricmc/fabric-loader/0.16.9/fabric-loader-0.16.9.jar');
  assert.strictEqual(c.mavenPath('org.lwjgl:lwjgl:3.3.3:natives-windows'), 'org/lwjgl/lwjgl/3.3.3/lwjgl-3.3.3-natives-windows.jar');
  assert.strictEqual(c.mavenPath('de.oceanlabs.mcp:mcp_config:1.20.1@zip'), 'de/oceanlabs/mcp/mcp_config/1.20.1/mcp_config-1.20.1.zip');
  assert.strictEqual(c.neoforgePrefix('1.21.1'), '21.1.');
  assert.strictEqual(c.neoforgePrefix('1.21'), '21.0.');
  assert.deepStrictEqual(['1.16.5', '1.18.2', '1.20.4', '1.20.5', '1.21.1', '26.1'].map(c.fallbackJavaMajor), [8, 17, 17, 21, 21, 25]);
  assert.strictEqual(c.ruleAllowed([{ action: 'allow', features: { is_demo_user: true } }]), false);
  assert.deepStrictEqual(c.substitute(['--username', '${auth_player_name}', '--quickPlayPath', '${quickPlayPath}'], { '${auth_player_name}': 'Steve' }), ['--username', 'Steve']);
  const merged = c.mergeInherited(
    { libraries: [{ name: 'org.ow2.asm:asm:9.6' }], arguments: { game: ['--fabric'] }, mainClass: 'Fabric' },
    { libraries: [{ name: 'org.ow2.asm:asm:9.3' }, { name: 'com.mojang:x:1' }], arguments: { jvm: ['a'], game: ['g'] }, mainClass: 'Vanilla', assetIndex: { id: '17' } },
  );
  assert.deepStrictEqual(merged.libraries.map((l) => l.name), ['com.mojang:x:1', 'org.ow2.asm:asm:9.6']);
  assert.strictEqual(merged.mainClass, 'Fabric');
  assert.deepStrictEqual(merged.arguments.game, ['g', '--fabric']);
  // Offline-UUID wie Javas UUID.nameUUIDFromBytes("OfflinePlayer:Steve")
  assert.strictEqual(mc.offlineUuid('Steve'), '5627dd98e6be3c21b8a8e92344183641');

  // Profile: anlegen, Loader erkennen, sicher löschen
  const p = mc.createProfile({ name: 'Mein Fabric!', gameVersion: '1.21.1', loader: 'fabric', directoryMode: 'new' });
  assert.ok(mc.isManaged(p.gameDir));
  assert.deepStrictEqual(fs.readdirSync(p.gameDir).sort(), ['datapacks', 'mods', 'resourcepacks', 'saves', 'shaderpacks']);
  const vdir = path.join(p.gameDir, 'versions', 'fabric-loader-0.16.9-1.21.1');
  fs.mkdirSync(vdir, { recursive: true });
  fs.writeFileSync(path.join(vdir, 'fabric-loader-0.16.9-1.21.1.json'), JSON.stringify({ inheritsFrom: '1.21.1' }));
  assert.strictEqual(c.findLoaderVersion(p.gameDir, 'fabric', '1.21.1', null), 'fabric-loader-0.16.9-1.21.1');
  const ext = path.join(tmp, 'eigener-minecraft');
  fs.mkdirSync(ext);
  fs.writeFileSync(path.join(ext, 'welt.dat'), 'x');
  const imp = mc.createProfile({ name: 'Import', gameVersion: '1.20.1', loader: 'vanilla', directoryMode: 'existing', existingDir: ext });
  await mc.removeProfile(imp.id, true);
  assert.ok(fs.existsSync(path.join(ext, 'welt.dat')), 'importierte Ordner werden nie gelöscht');
  await mc.removeProfile(p.id, true);
  assert.ok(!fs.existsSync(p.gameDir));
  assert.strictEqual(mc.loadProfiles().length, 0);

  // ZIP-Leser + Modpack (über Python erzeugt, falls verfügbar)
  let python = null;
  for (const cmd of ['python3', 'python']) { try { execFileSync(cmd, ['--version'], { stdio: 'ignore' }); python = cmd; break; } catch { /* weiter */ } }
  if (python) {
    const pack = path.join(tmp, 'pack.mrpack');
    execFileSync(python, ['-c', `
import zipfile, json, sys
with zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('modrinth.index.json', json.dumps({'files': [], 'dependencies': {'minecraft': '1.20.1', 'fabric-loader': '0.15.11'}}))
    z.writestr('overrides/config/sodium.json', '{}')
    z.writestr('client-overrides/options.txt', 'fov:90')
with zipfile.ZipFile(sys.argv[2], 'w') as z:
    z.writestr('../boese.txt', 'x')
`, pack, path.join(tmp, 'evil.zip')]);
    const r = await c.installMrpack(pack, path.join(tmp, 'packdir'));
    assert.deepStrictEqual(r, { installed: 0, minecraft: '1.20.1', loader: 'fabric', loaderVersion: '0.15.11' });
    assert.strictEqual(fs.readFileSync(path.join(tmp, 'packdir', 'options.txt'), 'utf8'), 'fov:90');
    assert.throws(() => new Zip(path.join(tmp, 'evil.zip')).extractTo(path.join(tmp, 'evil')), /Ungültiger Dateipfad/);
  }

  // Englische Meldungen
  assert.strictEqual(translateMc('Lade Minecraft-Assets: 300/3400', 'en'), 'Downloading Minecraft assets: 300/3400');
  assert.strictEqual(translateMc('Lade Minecraft-Assets: 300/3400', 'de'), 'Lade Minecraft-Assets: 300/3400');

  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('✓ Alle Minecraft-Tests bestanden');
})().catch((err) => { console.error(err); process.exit(1); });
