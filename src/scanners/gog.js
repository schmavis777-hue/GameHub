const fs = require('fs');
const path = require('path');
const { regQuery, regValue } = require('../registry');

const GAMES_KEY = 'HKLM\\SOFTWARE\\WOW6432Node\\GOG.com\\Games';

async function galaxyExe() {
  const dir = await regValue('HKLM\\SOFTWARE\\WOW6432Node\\GOG.com\\GalaxyClient\\paths', 'client');
  const candidates = [dir && path.join(dir, 'GalaxyClient.exe'), 'C:\\Program Files (x86)\\GOG Galaxy\\GalaxyClient.exe'];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

function gogGame(id, extra = {}) {
  return {
    id: `gog:${id}`,
    platform: 'gog',
    key: String(id),
    launchUri: null, // GOG startet über GalaxyClient.exe oder direkt (DRM-frei)
    installUri: `goggalaxy://openGameView/${id}`,
    uninstallUri: null,
    storeUrl: 'https://www.gog.com/account',
    ...extra,
  };
}

// Liest die goggame-<id>.info im Spielordner (Fallback, falls Registry-Werte fehlen)
function readInfo(dir, id) {
  try {
    const info = JSON.parse(fs.readFileSync(path.join(dir, `goggame-${id}.info`), 'utf8'));
    const task = (info.playTasks || []).find((t) => t.isPrimary) || (info.playTasks || [])[0];
    return { name: info.name, exe: task && task.path ? path.join(dir, task.path) : null, args: task && task.arguments };
  } catch {
    return {};
  }
}

async function scanGog(opts = {}) {
  const entries = opts.registry || (await regQuery(GAMES_KEY));
  const galaxy = opts.galaxyExe !== undefined ? opts.galaxyExe : await galaxyExe();
  const games = [];
  for (const [key, v] of Object.entries(entries)) {
    const id = v.gameID || key.split('\\').pop();
    if (!/^\d+$/.test(id) || !v.path) continue;
    if (v.dependsOn && v.dependsOn.trim()) continue; // DLC
    const dir = path.normalize(v.path);
    if (!fs.existsSync(dir)) continue;
    const info = readInfo(dir, id);
    const exe = v.exe || v.launchCommand || info.exe;
    const unins = path.join(dir, 'unins000.exe');
    games.push(gogGame(id, {
      title: v.gameName || info.name || path.basename(dir),
      installed: true,
      installPath: dir,
      exePath: exe ? exe.replace(/^"|"$/g, '') : null,
      launchExec: galaxy
        ? { file: galaxy, args: ['/command=runGame', `/gameId=${id}`, `/path=${dir}`], cwd: path.dirname(galaxy) }
        : exe ? { file: exe.replace(/^"|"$/g, ''), args: [], cwd: v.workingDir || dir } : null,
      uninstallExec: fs.existsSync(unins) ? { file: unins, args: [], cwd: dir } : null,
      _lazySize: true,
    }));
  }
  return games;
}

module.exports = { scanGog, gogGame, galaxyExe };
