// Liest die Windows-Registry über "reg query" (keine nativen Module nötig)
const { execFile } = require('child_process');

function parseRegOutput(out) {
  const result = {};
  let current = null;
  for (const raw of out.split(/\r?\n/)) {
    if (/^HKEY_/.test(raw)) {
      current = raw.trim();
      result[current] = result[current] || {};
      continue;
    }
    const m = raw.match(/^ {4}(.*?) {4}(REG_[A-Z_0-9]+)(?: {4}(.*))?$/);
    if (m && current) result[current][m[1]] = (m[3] || '').trim();
  }
  return result;
}

function regQuery(key, { recursive = true } = {}) {
  if (process.platform !== 'win32') return Promise.resolve({});
  const args = ['query', key];
  if (recursive) args.push('/s');
  return new Promise((resolve) => {
    execFile('reg', args, { windowsHide: true, maxBuffer: 32 * 1024 * 1024 }, (err, stdout) => {
      if (err && !stdout) return resolve({});
      resolve(parseRegOutput(stdout || ''));
    });
  });
}

async function regValue(key, name) {
  const res = await regQuery(key, { recursive: false });
  const k = Object.keys(res)[0];
  return k ? res[k][name] : undefined;
}

module.exports = { regQuery, regValue, parseRegOutput };
