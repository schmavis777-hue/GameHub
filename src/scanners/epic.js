const fs = require('fs');
const path = require('path');

const DEFAULT_MANIFESTS = 'C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests';

function epicGame({ namespace, catalogItemId, appName }, extra = {}) {
  const triple = encodeURIComponent(`${namespace}:${catalogItemId}:${appName}`);
  const base = `com.epicgames.launcher://apps/${triple}`;
  return {
    id: `epic:${appName}`,
    platform: 'epic',
    key: appName,
    namespace,
    catalogItemId,
    launchUri: `${base}?action=launch&silent=true`,
    installUri: `${base}?action=install`,
    uninstallUri: null, // Epic bietet dafür keinen offiziellen URI – läuft über den Launcher
    storeUrl: 'https://store.epicgames.com/',
    ...extra,
  };
}

async function scanEpic(opts = {}) {
  const dir = opts.epicManifests || DEFAULT_MANIFESTS;
  let files = [];
  try { files = fs.readdirSync(dir); } catch { return []; }
  const games = [];
  for (const f of files) {
    if (!f.endsWith('.item')) continue;
    try {
      const m = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (m.bIsIncompleteInstall === true && !m.InstallLocation) continue;
      // DLCs und Unreal-Engine-Komponenten ausblenden
      if (m.MainGameAppName && m.MainGameAppName !== m.AppName) continue;
      if ((m.AppCategories || []).some((c) => /plugins|engines/i.test(c))) continue;
      games.push(epicGame(
        { namespace: m.CatalogNamespace, catalogItemId: m.CatalogItemId, appName: m.AppName },
        {
          title: m.DisplayName,
          installed: true,
          needsUpdate: m.bIsIncompleteInstall === true,
          installPath: m.InstallLocation,
          exePath: m.LaunchExecutable ? path.join(m.InstallLocation || '', m.LaunchExecutable) : null,
          sizeBytes: Number(m.InstallSize || 0),
          version: m.AppVersionString || null,
        },
      ));
    } catch { /* ignorieren */ }
  }
  return games;
}

module.exports = { scanEpic, epicGame };
