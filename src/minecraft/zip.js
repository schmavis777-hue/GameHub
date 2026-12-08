// Kleiner ZIP-Leser ohne Zusatzpakete (für Java-Laufzeiten, Natives-JARs und .mrpack-Modpacks).
// Unterstützt die Verfahren „stored“ (0) und „deflate“ (8) sowie ZIP64-Verzeichnisse.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function findEnd(buf) {
  const min = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i;
  }
  throw new Error('Keine gültige ZIP-Datei (Verzeichnisende fehlt).');
}

function readEntries(buf) {
  const end = findEnd(buf);
  let count = buf.readUInt16LE(end + 10);
  let offset = buf.readUInt32LE(end + 16);
  // ZIP64: Werte stehen im ZIP64-Verzeichnisende
  if (offset === 0xffffffff || count === 0xffff) {
    const loc = end - 20;
    if (loc >= 0 && buf.readUInt32LE(loc) === 0x07064b50) {
      const z64 = Number(buf.readBigUInt64LE(loc + 8));
      count = Number(buf.readBigUInt64LE(z64 + 32));
      offset = Number(buf.readBigUInt64LE(z64 + 48));
    }
  }
  const entries = [];
  let p = offset;
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('ZIP-Verzeichnis ist beschädigt.');
    const method = buf.readUInt16LE(p + 10);
    let compSize = buf.readUInt32LE(p + 20);
    let size = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    let localOffset = buf.readUInt32LE(p + 42);
    const flags = buf.readUInt16LE(p + 8);
    const name = buf.toString(flags & 0x800 ? 'utf8' : 'latin1', p + 46, p + 46 + nameLen);
    // ZIP64-Zusatzfeld
    let e = p + 46 + nameLen;
    const extraEnd = e + extraLen;
    while (e + 4 <= extraEnd) {
      const id = buf.readUInt16LE(e);
      const len = buf.readUInt16LE(e + 2);
      if (id === 0x0001) {
        let q = e + 4;
        if (size === 0xffffffff) { size = Number(buf.readBigUInt64LE(q)); q += 8; }
        if (compSize === 0xffffffff) { compSize = Number(buf.readBigUInt64LE(q)); q += 8; }
        if (localOffset === 0xffffffff) { localOffset = Number(buf.readBigUInt64LE(q)); }
      }
      e += 4 + len;
    }
    entries.push({ name, method, compSize, size, localOffset, isDir: name.endsWith('/') });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function readEntry(buf, entry) {
  const p = entry.localOffset;
  if (buf.readUInt32LE(p) !== 0x04034b50) throw new Error(`ZIP-Eintrag ${entry.name} ist beschädigt.`);
  const start = p + 30 + buf.readUInt16LE(p + 26) + buf.readUInt16LE(p + 28);
  const data = buf.subarray(start, start + entry.compSize);
  if (entry.method === 0) return Buffer.from(data);
  if (entry.method === 8) return zlib.inflateRawSync(data);
  throw new Error(`ZIP-Verfahren ${entry.method} wird nicht unterstützt (${entry.name}).`);
}

// Verhindert, dass ein Archiv Dateien ausserhalb des Zielordners anlegt („Zip Slip“)
function safeJoin(root, rel) {
  const norm = String(rel).replace(/\\/g, '/');
  if (!norm || norm.startsWith('/') || /^[a-zA-Z]:/.test(norm) || norm.split('/').includes('..')) {
    throw new Error(`Ungültiger Dateipfad: ${rel}`);
  }
  return path.join(root, ...norm.split('/').filter(Boolean));
}

class Zip {
  constructor(bufferOrPath) {
    this.buf = Buffer.isBuffer(bufferOrPath) ? bufferOrPath : fs.readFileSync(bufferOrPath);
    this.entries = readEntries(this.buf);
  }
  get(name) { return this.entries.find((e) => e.name === name) || null; }
  read(entryOrName) {
    const e = typeof entryOrName === 'string' ? this.get(entryOrName) : entryOrName;
    if (!e) throw new Error(`${entryOrName} fehlt im Archiv.`);
    return readEntry(this.buf, e);
  }
  // Alles (oder gefiltert) entpacken; map(name) liefert den relativen Zielpfad oder null zum Überspringen
  extractTo(root, map = (n) => n) {
    for (const e of this.entries) {
      const rel = map(e.name);
      if (!rel) continue;
      const dest = safeJoin(root, rel);
      if (e.isDir) { fs.mkdirSync(dest, { recursive: true }); continue; }
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, this.read(e));
    }
  }
}

module.exports = { Zip, safeJoin };
