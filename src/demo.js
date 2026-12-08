// Beispieldaten für den Demo-Modus (npm run demo bzw. automatisch ausserhalb von Windows)
const { steamGame } = require('./scanners/steam');
const { epicGame } = require('./scanners/epic');
const { eaGame } = require('./scanners/ea');
const { ubisoftGame } = require('./scanners/ubisoft');
const { gogGame } = require('./scanners/gog');

const GB = 1024 ** 3;
const steamCover = (id) => ({ cover: `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_600x900.jpg`, coverAlt: `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg` });
const day = 86400000;
const now = Date.now();

function installed() {
  return [
    steamGame(1091500, { title: 'Cyberpunk 2077', installed: true, installPath: 'D:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077', sizeBytes: 71 * GB, lastPlayed: now - 1 * day }),
    steamGame(1245620, { title: 'ELDEN RING', installed: true, installPath: 'D:\\SteamLibrary\\steamapps\\common\\ELDEN RING', sizeBytes: 49 * GB, lastPlayed: now - 3 * day, needsUpdate: true }),
    steamGame(413150, { title: 'Stardew Valley', installed: true, installPath: 'C:\\Steam\\steamapps\\common\\Stardew Valley', sizeBytes: 0.6 * GB, lastPlayed: now - 9 * day }),
    epicGame({ namespace: 'fn', catalogItemId: '4fe75bbc5a674f4f9b356b5c90567da5', appName: 'Fortnite' }, { title: 'Fortnite', installed: true, installPath: 'C:\\Program Files\\Epic Games\\Fortnite', sizeBytes: 31 * GB, lastPlayed: now - 2 * day }),
    epicGame({ namespace: 'dc', catalogItemId: 'aw2', appName: 'Dill' }, { title: 'Alan Wake 2', installed: true, installPath: 'D:\\Epic\\AlanWake2', sizeBytes: 90 * GB }),
    eaGame('apex', { ...steamCover(1172470), title: 'Apex Legends', installed: true, offerId: 'Origin.OFR.50.0002694', installPath: 'C:\\Program Files\\EA Games\\Apex', sizeBytes: 75 * GB, lastPlayed: now - 5 * day }),
    eaGame('fc25', { title: 'EA SPORTS FC 25', installed: true, offerId: 'Origin.OFR.50.0005369', installPath: 'C:\\Program Files\\EA Games\\FC 25', sizeBytes: 48 * GB }),
    gogGame(1207664663, { title: 'The Witcher 3: Wild Hunt – GOTY', installed: true, installPath: 'D:\\GOG Games\\The Witcher 3', sizeBytes: 50 * GB, lastPlayed: now - 4 * day, launchExec: { file: 'GalaxyClient.exe', args: ['/command=runGame', '/gameId=1207664663'] } }),
    gogGame(1456460669, { title: 'Disco Elysium', installed: true, installPath: 'D:\\GOG Games\\Disco Elysium', sizeBytes: 20 * GB, launchExec: { file: 'GalaxyClient.exe', args: ['/command=runGame', '/gameId=1456460669'] } }),
    ubisoftGame(635, { title: 'Tom Clancy\'s Rainbow Six Siege', installed: true, installPath: 'C:\\Ubisoft\\Rainbow Six Siege', sizeBytes: 67 * GB, lastPlayed: now - 12 * day }),
    ubisoftGame(4553, { ...steamCover(916440), title: 'Anno 1800', needsUpdate: true, installed: true, installPath: 'D:\\Ubisoft\\Anno 1800', sizeBytes: 60 * GB }),
    ubisoftGame(5521, { title: 'Assassin\'s Creed Mirage', installed: true, installPath: 'D:\\Ubisoft\\AC Mirage', sizeBytes: 40 * GB }),
  ];
}

function owned() {
  return [
    steamGame(1086940, { title: 'Baldur\'s Gate 3', playtimeMinutes: 9200 }),
    steamGame(292030, { title: 'The Witcher 3: Wild Hunt', playtimeMinutes: 6100 }),
    steamGame(730, { title: 'Counter-Strike 2', playtimeMinutes: 30000 }),
    steamGame(1145360, { title: 'Hades', playtimeMinutes: 2400 }),
    steamGame(1174180, { title: 'Red Dead Redemption 2', family: true, familyOwners: 1 }),
    steamGame(990080, { title: 'Hogwarts Legacy', family: true, familyOwners: 1 }),
    steamGame(1091500, { title: 'Cyberpunk 2077', playtimeMinutes: 4800 }),
    epicGame({ namespace: 'rl', catalogItemId: 'rl', appName: 'Sugar' }, { title: 'Rocket League' }),
    gogGame(1207658924, { title: 'Cyberpunk 2077' }),
    gogGame(1207666893, { title: 'Heroes of Might and Magic 3' }),
    epicGame({ namespace: 'cb', catalogItemId: 'ctrl', appName: 'Calluna' }, { title: 'Control' }),
  ];
}

function minecraft() {
  return [
    { id: 'demo-fabric', name: 'Fabric 1.21.1', gameVersion: '1.21.1', loader: 'fabric', loaderVersion: '0.16.9', gameDir: 'C:\\Users\\Du\\AppData\\Roaming\\SchmavisClient\\instances\\fabric-1-21-1', createdAt: now - 20 * day, lastPlayed: now - 0.2 * day, managed: true },
    { id: 'demo-vanilla', name: 'Vanilla', gameVersion: '1.21.4', loader: 'vanilla', loaderVersion: 'latest', gameDir: 'C:\\Users\\Du\\AppData\\Roaming\\SchmavisClient\\instances\\vanilla', createdAt: now - 40 * day, managed: true },
    { id: 'demo-forge', name: 'Modpack Abenteuer', gameVersion: '1.20.1', loader: 'forge', loaderVersion: '47.3.0', gameDir: 'C:\\Users\\Du\\AppData\\Roaming\\.minecraft', createdAt: now - 60 * day, managed: false },
  ];
}

module.exports = { installed, owned, minecraft };
