// Epic-Anmeldung über denselben Weg wie die Open-Source-Launcher Heroic/Legendary.
// Hinweis: Epic bietet keine offizielle öffentliche Library-API; das hier nutzt die Launcher-Schnittstellen.
const { BrowserWindow } = require('electron');
const { epicGame } = require('../scanners/epic');

const CLIENT_ID = '34a02cf8f4414e29b15921876da36f9a';
const CLIENT_SECRET = 'daafbccc737745039dffe53d94fc76cf';
const OAUTH = 'https://account-public-service-prod03.ol.epicgames.com/account/api/oauth/token';
const LIBRARY = 'https://library-service.live.use1a.on.epicgames.com/library/api/public/items';
const CATALOG = 'https://catalog-public-service-prod06.ol.epicgames.com/catalog/api/shared/namespace';
const REDIRECT = `https://www.epicgames.com/id/api/redirect?clientId=${CLIENT_ID}&responseType=code`;
const LOGIN = `https://www.epicgames.com/id/login?redirectUrl=${encodeURIComponent(REDIRECT)}`;

const basic = 'Basic ' + Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');

async function token(params) {
  const r = await fetch(OAUTH, {
    method: 'POST',
    headers: { Authorization: basic, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token_type: 'eg1', ...params }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.errorMessage || `Epic: ${r.status}`);
  return j;
}

function getAuthCode(parent) {
  return new Promise((resolve, reject) => {
    const win = new BrowserWindow({
      parent, modal: true, width: 900, height: 800, autoHideMenuBar: true,
      title: 'Bei Epic Games anmelden',
      webPreferences: { partition: 'persist:epic-login' },
    });
    let done = false;
    win.webContents.on('did-finish-load', async () => {
      if (!win.webContents.getURL().startsWith('https://www.epicgames.com/id/api/redirect')) return;
      try {
        const text = await win.webContents.executeJavaScript('document.body.innerText');
        const code = JSON.parse(text).authorizationCode;
        if (!code) return;
        done = true;
        win.close();
        resolve(code);
      } catch { /* Seite noch nicht fertig */ }
    });
    win.on('closed', () => { if (!done) reject(new Error('Anmeldung abgebrochen.')); });
    win.loadURL(LOGIN);
  });
}

async function login(parent) {
  const code = await getAuthCode(parent);
  const t = await token({ grant_type: 'authorization_code', code });
  return { accountId: t.account_id, name: t.displayName, refreshToken: t.refresh_token, accessToken: t.access_token };
}

async function refresh(refreshToken) {
  const t = await token({ grant_type: 'refresh_token', refresh_token: refreshToken });
  return { accountId: t.account_id, name: t.displayName, refreshToken: t.refresh_token, accessToken: t.access_token };
}

async function ownedGames(accessToken, country = 'CH', locale = 'de-DE') {
  const auth = { Authorization: `Bearer ${accessToken}` };
  const records = [];
  let cursor = null;
  do {
    const url = `${LIBRARY}?includeMetadata=true${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
    const r = await fetch(url, { headers: auth });
    if (!r.ok) throw new Error(`Epic Library: ${r.status}`);
    const j = await r.json();
    records.push(...(j.records || []));
    cursor = j.responseMetadata && j.responseMetadata.nextCursor;
  } while (cursor);

  // Katalogdaten (Titel, Cover, Kategorie) pro Namespace gebündelt abrufen
  const byNs = {};
  for (const rec of records) {
    if (rec.namespace === 'ue' || !rec.catalogItemId) continue;
    (byNs[rec.namespace] = byNs[rec.namespace] || []).push(rec);
  }
  const games = [];
  for (const [ns, recs] of Object.entries(byNs)) {
    const qs = recs.map((r) => `id=${r.catalogItemId}`).join('&');
    let items = {};
    try {
      const r = await fetch(`${CATALOG}/${ns}/bulk/items?${qs}&includeDLCDetails=true&includeMainGameDetails=true&country=${country}&locale=${locale}`, { headers: auth });
      if (r.ok) items = await r.json();
    } catch {}
    for (const rec of recs) {
      const it = items[rec.catalogItemId] || {};
      const cats = (it.categories || []).map((c) => c.path);
      if (it.mainGameItem || (cats.length && !cats.includes('games'))) continue; // DLCs/Apps ausblenden
      const img = (it.keyImages || []);
      const tall = img.find((k) => k.type === 'DieselGameBoxTall') || img.find((k) => k.type === 'OfferImageTall');
      const wide = img.find((k) => k.type === 'DieselGameBox') || img.find((k) => k.type === 'OfferImageWide');
      games.push(epicGame(
        { namespace: ns, catalogItemId: rec.catalogItemId, appName: rec.appName },
        { title: it.title || rec.appName, cover: tall && tall.url, hero: wide && wide.url },
      ));
    }
  }
  return games;
}

// Aktuelle Versionen aller Spiele – zum Vergleich mit den installierten (Update-Erkennung)
async function latestVersions(accessToken) {
  const r = await fetch('https://launcher-public-service-prod06.ol.epicgames.com/launcher/api/public/assets/Windows?label=Live', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!r.ok) return {};
  const list = await r.json();
  return Object.fromEntries((list || []).filter((a) => a.appName && a.buildVersion).map((a) => [a.appName, a.buildVersion]));
}

// Nach einer Anmeldung im Shop-Fenster: Autorisierungscode aus derselben Sitzung holen
async function loginFromSession() {
  const { session } = require('electron');
  const r = await session.fromPartition('persist:epic-login').fetch(REDIRECT, { credentials: 'include', cache: 'no-store' });
  let code = null;
  try { code = JSON.parse(await r.text()).authorizationCode; } catch { return null; }
  if (!code) return null;
  const t = await token({ grant_type: 'authorization_code', code });
  return { accountId: t.account_id, name: t.displayName, refreshToken: t.refresh_token, accessToken: t.access_token };
}

module.exports = { login, refresh, ownedGames, latestVersions, loginFromSession };
