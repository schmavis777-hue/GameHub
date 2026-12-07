const fs = require('fs');
const path = require('path');
const { regQuery } = require('../registry');

const INSTALLS_KEY = 'HKLM\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs';
const UNINSTALL_KEY = 'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall';

function ubisoftGame(id, extra = {}) {
  return {
    id: `ubisoft:${id}`,
    platform: 'ubisoft',
    key: String(id),
    launchUri: `uplay://launch/${id}/0`,
    installUri: `uplay://install/${id}`,
    uninstallUri: `uplay://uninstall/${id}`,
    storeUrl: 'https://store.ubisoft.com/',
    ...extra,
  };
}

function folderSize(dir, depth = 0) {
  if (depth > 6) return 0;
  let total = 0;
  try {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) total += folderSize(p, depth + 1);
      else try { total += fs.statSync(p).size; } catch {}
    }
  } catch {}
  return total;
}

async function scanUbisoft() {
  const installs = await regQuery(INSTALLS_KEY);
  const uninstall = await regQuery(UNINSTALL_KEY);
  const games = [];
  for (const [key, values] of Object.entries(installs)) {
    const id = key.split('\\').pop();
    if (!/^\d+$/.test(id) || !values.InstallDir) continue;
    const dir = path.normalize(values.InstallDir);
    if (!fs.existsSync(dir)) continue;
    const un = uninstall[`${UNINSTALL_KEY.replace('HKLM', 'HKEY_LOCAL_MACHINE')}\\Uplay Install ${id}`] || {};
    games.push(ubisoftGame(id, {
      title: un.DisplayName || path.basename(dir),
      installed: true,
      installPath: dir,
      sizeBytes: un.EstimatedSize ? parseInt(un.EstimatedSize, 16) * 1024 : null,
      _lazySize: !un.EstimatedSize,
    }));
  }
  return games;
}

module.exports = { scanUbisoft, ubisoftGame, folderSize };
