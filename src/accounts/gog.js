// GOG-Anmeldung über die normale gog.com-Anmeldeseite in einem eigenen Fenster.
// Die Sitzung (Cookies) bleibt in der Partition "persist:gog"; damit wird die Bibliothek abgerufen.
const { BrowserWindow, session } = require('electron');
const { gogGame } = require('../scanners/gog');

const PARTITION = 'persist:gog';
const ses = () => session.fromPartition(PARTITION);

async function userData() {
  const r = await ses().fetch('https://embed.gog.com/userData.json', { credentials: 'include', cache: 'no-store' });
  if (!r.ok) return { isLoggedIn: false };
  return r.json();
}

function login(parent) {
  return new Promise((resolve, reject) => {
    const win = new BrowserWindow({
      parent, modal: true, width: 960, height: 800, autoHideMenuBar: true,
      title: 'Bei GOG anmelden',
      webPreferences: { partition: PARTITION },
    });
    let done = false;
    const timer = setInterval(async () => {
      try {
        const u = await userData();
        if (u.isLoggedIn) {
          done = true;
          clearInterval(timer);
          win.close();
          resolve({ name: u.username, userId: u.galaxyUserId || u.userId, avatar: u.avatar ? `${u.avatar}_t.jpg` : null });
        }
      } catch { /* weiter warten */ }
    }, 2000);
    win.on('closed', () => {
      clearInterval(timer);
      if (!done) reject(new Error('Anmeldung abgebrochen.'));
    });
    win.loadURL('https://www.gog.com/##openlogin');
  });
}

async function ownedGames() {
  const u = await userData();
  if (!u.isLoggedIn) throw new Error('GOG-Sitzung abgelaufen – bitte neu anmelden.');
  const games = [];
  let page = 1;
  let total = 1;
  do {
    const r = await ses().fetch(`https://www.gog.com/account/getFilteredProducts?mediaType=1&sortBy=title&page=${page}`, { credentials: 'include' });
    if (!r.ok) throw new Error(`GOG: ${r.status}`);
    const j = await r.json();
    total = j.totalPages || 1;
    for (const p of j.products || []) {
      const img = p.image ? `https:${p.image}` : null;
      games.push(gogGame(p.id, {
        title: p.title,
        cover: img && `${img}_392.jpg`,
        hero: img && `${img}_bg_crop_1366x655.jpg`,
        storeUrl: p.url ? `https://www.gog.com${p.url}` : 'https://www.gog.com/account',
      }));
    }
    page++;
  } while (page <= total);
  return games;
}

async function logout() {
  await ses().clearStorageData();
}

module.exports = { login, ownedGames, logout, userData };
