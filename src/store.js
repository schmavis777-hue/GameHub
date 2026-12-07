// Lokaler Speicher (JSON) – Geheimnisse werden mit Electrons safeStorage (Windows DPAPI) verschlüsselt
const fs = require('fs');
const path = require('path');
const { app, safeStorage } = require('electron');

const file = () => path.join(app.getPath('userData'), 'gamehub.json');
const defaults = {
  settings: { steamPath: '', epicManifests: '', hideUninstalled: false, view: 'grid', lang: 'de' },
  accounts: { steam: null, epic: null, gog: null, ea: null, ubisoft: null },
  owned: { steam: [], steamFamily: [], epic: [], gog: [], ea: [], ubisoft: [] },
  favorites: [],
  lastPlayed: {},
  hidden: [],
};

let data = null;

function load() {
  if (data) return data;
  try {
    const saved = JSON.parse(fs.readFileSync(file(), 'utf8'));
    data = { ...defaults, ...saved, settings: { ...defaults.settings, ...saved.settings }, accounts: { ...defaults.accounts, ...saved.accounts }, owned: { ...defaults.owned, ...saved.owned } };
  } catch {
    data = structuredClone(defaults);
  }
  return data;
}

function save() {
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  // Erst in Temp-Datei schreiben, dann umbenennen: kein kaputter Speicher bei Absturz
  const tmp = file() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file());
}

function update(fn) {
  load();
  fn(data);
  save();
  return data;
}

function encrypt(text) {
  if (!text) return null;
  if (safeStorage.isEncryptionAvailable()) return 'enc:' + safeStorage.encryptString(text).toString('base64');
  return 'raw:' + Buffer.from(text).toString('base64');
}

function decrypt(blob) {
  if (!blob) return null;
  const [kind, b64] = [blob.slice(0, 4), blob.slice(4)];
  if (kind === 'enc:') return safeStorage.decryptString(Buffer.from(b64, 'base64'));
  return Buffer.from(b64, 'base64').toString('utf8');
}

module.exports = { load, save, update, encrypt, decrypt };
