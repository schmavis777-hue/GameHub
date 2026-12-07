// Steam-Familienbibliothek (Steam Families). Braucht ein Web-Token des eingeloggten Steam-Shops,
// der normale API Key reicht dafür nicht. Diese Schnittstelle ist nicht offiziell dokumentiert.
const { BrowserWindow, session } = require('electron');
const { steamGame } = require('../scanners/steam');

const PARTITION = 'persist:steam-store';
const API = 'https://api.steampowered.com/IFamilyGroupsService';
const ses = () => session.fromPartition(PARTITION);

// Token aus dem HTML der Shop-Startseite lesen (Fallback, falls Steam die JSON-Adresse umleitet)
function tokenFromHtml(html) {
  const decode = (v) => v.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const cfg = html.match(/data-store_user_config="([^"]+)"/);
  if (cfg) {
    try { const t = JSON.parse(decode(cfg[1])).webapi_token; if (t) return t; } catch {}
  }
  const loyalty = html.match(/data-loyalty_webapi_token="([^"]+)"/);
  if (loyalty) {
    try { const t = JSON.parse(decode(loyalty[1])); if (t) return t; } catch {}
  }
  return null;
}

async function tokenFromSession() {
  try {
    const r = await ses().fetch('https://store.steampowered.com/pointssummary/ajaxgetasyncconfig', {
      credentials: 'include', cache: 'no-store', headers: { Accept: 'application/json' },
    });
    const j = JSON.parse(await r.text());
    if (j.data && j.data.webapi_token) return j.data.webapi_token;
  } catch { /* Steam hat HTML statt JSON geliefert */ }
  const r = await ses().fetch('https://store.steampowered.com/', { credentials: 'include', cache: 'no-store' });
  return tokenFromHtml(await r.text());
}

// Steam-Shop-Anmeldung in eigenem Fenster; danach liefert die Sitzung jederzeit ein frisches Token
function login(parent) {
  return new Promise((resolve, reject) => {
    const win = new BrowserWindow({
      parent, modal: true, width: 960, height: 820, autoHideMenuBar: true,
      title: 'Bei Steam anmelden (Familienbibliothek)',
      webPreferences: { partition: PARTITION },
    });
    let done = false;
    const timer = setInterval(async () => {
      try {
        const t = await tokenFromSession();
        if (t) { done = true; clearInterval(timer); win.close(); resolve(t); }
      } catch { /* weiter warten */ }
    }, 2000);
    win.on('closed', () => { clearInterval(timer); if (!done) reject(new Error('Anmeldung abgebrochen.')); });
    win.loadURL('https://store.steampowered.com/login/');
  });
}

// Token aus Text holen: entweder das Token selbst oder die ganze Antwort von ajaxgetasyncconfig
function parseToken(input) {
  const v = String(input || '').trim();
  const m = v.match(/"webapi_token"\s*:\s*"([^"]+)"/);
  if (m) return m[1];
  if (/^[\w-]+\.[\w-]+\.[\w-]+$/.test(v)) return v; // JWT
  throw new Error('Das ist kein gültiges Steam-Token. Kopiere die ganze Seite oder den Wert von "webapi_token".');
}

async function get(method, params) {
  const r = await fetch(`${API}/${method}/v1/?${new URLSearchParams(params)}`);
  if (r.status === 401 || r.status === 403) throw new Error('Steam-Token abgelaufen – Familienbibliothek neu verbinden.');
  if (!r.ok) throw new Error(`Steam Familie: ${r.status}`);
  return (await r.json()).response || {};
}

async function familyGames(token, steamId) {
  const fam = await get('GetFamilyGroupForUser', { access_token: token, steamid: steamId });
  if (!fam.family_groupid || fam.is_not_member_of_any_group) return { games: [], members: 0 };
  const lib = await get('GetSharedLibraryApps', {
    access_token: token,
    family_groupid: fam.family_groupid,
    steamid: steamId,
    include_own: 'false',
    include_excluded: 'false',
    include_free: 'false',
    include_non_games: 'false',
    language: 'german',
  });
  const games = (lib.apps || [])
    .filter((a) => !a.exclude_reason && !(a.owner_steamids || []).includes(steamId))
    .map((a) => steamGame(a.appid, {
      title: a.name || `App ${a.appid}`,
      family: true,
      familyOwners: (a.owner_steamids || []).length,
      lastPlayed: a.rt_last_played ? a.rt_last_played * 1000 : null,
    }));
  return { games, members: (fam.family_group && fam.family_group.members || []).length };
}

async function logout() { await ses().clearStorageData(); }

module.exports = { login, tokenFromSession, tokenFromHtml, parseToken, familyGames, logout };
