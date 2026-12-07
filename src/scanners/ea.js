const fs = require('fs');
const path = require('path');
const { regQuery } = require('../registry');

const UNINSTALL_KEYS = [
  'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
  'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
];

function eaGame(key, extra = {}) {
  const offer = extra.offerId;
  return {
    id: `ea:${key}`,
    platform: 'ea',
    key,
    launchUri: offer ? `origin2://game/launch?offerIds=${encodeURIComponent(offer)}&autoDownload=1` : null,
    installUri: null, // EA bietet keinen öffentlichen Installations-URI – Installation über die EA app
    uninstallUri: null,
    storeUrl: 'https://www.ea.com/games/library',
    ...extra,
  };
}

// Die EA app legt in jedem Spielordner __Installer\installerdata.xml mit den Content-IDs ab
function readContentIds(installDir) {
  const file = path.join(installDir, '__Installer', 'installerdata.xml');
  try {
    const xml = fs.readFileSync(file, 'utf8');
    const ids = [...xml.matchAll(/<contentID>([^<]+)<\/contentID>/gi)].map((m) => m[1].trim());
    const title = (xml.match(/<gameTitle[^>]*locale="(?:en_US|de_DE)"[^>]*>([^<]+)</i) || xml.match(/<gameTitle[^>]*>([^<]+)</i) || [])[1];
    return { ids, title };
  } catch {
    return { ids: [], title: null };
  }
}

async function scanEa() {
  const games = new Map();
  for (const base of UNINSTALL_KEYS) {
    const entries = await regQuery(base);
    for (const [key, v] of Object.entries(entries)) {
      if (!/electronic arts|ea games|respawn|dice|criterion|bioware|maxis|codemasters/i.test(v.Publisher || '')) continue;
      if (!v.InstallLocation || !v.DisplayName) continue;
      if (/^EA app$|^Origin$|EA Desktop/i.test(v.DisplayName)) continue;
      const dir = path.normalize(v.InstallLocation.replace(/^"|"$/g, ''));
      if (!fs.existsSync(dir)) continue;
      const { ids, title } = readContentIds(dir);
      const slug = key.split('\\').pop();
      games.set(dir.toLowerCase(), eaGame(slug, {
        title: title || v.DisplayName,
        installed: true,
        installPath: dir,
        offerId: ids.join(',') || null,
        sizeBytes: v.EstimatedSize ? parseInt(v.EstimatedSize, 16) * 1024 : null,
        uninstallCmd: v.UninstallString || null,
      }));
    }
  }
  return [...games.values()];
}

module.exports = { scanEa, eaGame, readContentIds };
