// EA-Anmeldung wie die EA app selbst (Client „JUNO_PC_CLIENT“ mit PKCE und pc_sign) und
// Bibliothek über EAs GraphQL-Schnittstelle. Nicht offiziell dokumentiert.
// Vorbild: die gepflegte Open-Source-Integration „galaxy-integration-ead“ für GOG Galaxy.
const crypto = require('crypto');
const { BrowserWindow, session } = require('electron');
const { eaGame } = require('../scanners/ea');
const { pcSign, b64url } = require('./eaPcSign');

const PARTITION = 'persist:ea';
const CLIENT_ID = 'JUNO_PC_CLIENT';
const CLIENT_SECRET = '4mRLtYMb6vq9qglomWEaT4ChxsXWcyqbQpuBNfMPOYOiDmYYQmjuaBsF2Zp0RyVeWkfqhE9TuGgAw7te';
const REDIRECT = 'qrc:///html/login_successful.html';
const TOKEN = 'https://accounts.ea.com/connect/token';
const API = 'https://service-aggregation-layer.juno.ea.com/graphql';
const EA_APP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Origin/10.6.0.00000 EAApp/13.680.0.6193 Chrome/109.0.5414.120 Safari/537.36';
const API_HEADERS = { 'x-client-id': 'EAX-JUNO-CLIENT', referer: 'https://pc.ea.com/', 'User-Agent': 'EAApp/PC/13.680.0.6193', Accept: 'application/json' };

let log = () => {};
function setLogger(fn) { log = fn; }

const OWNED_QUERY = `query {
  me {
    ownedGameProducts(
      storefronts: [EA]
      locale: "DEFAULT"
      paging: {limit: 9999, next: null}
      productFound: true
      orderBy: {field: NAME, direction: ASC}
      ownershipMethod: [PURCHASE, REDEMPTION, ENTITLEMENT_GRANT]
      downloadableOnly: false
      entitlementEnabled: true
      platforms: [PC]
    ) {
      items {
        id: originOfferId
        product { id name gameSlug baseItem(availabilities: [VISIBLE]) { title gameType } }
      }
    }
  }
}`;

async function tokenRequest(params) {
  const r = await fetch(TOKEN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': EA_APP_UA },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, ...params }),
  });
  const text = await r.text();
  let j = {};
  try { j = JSON.parse(text); } catch { /* unten */ }
  if (!r.ok || !j.access_token) {
    log('EA token', r.status, text.slice(0, 300));
    throw new Error(`EA-Anmeldung abgelehnt (${r.status}${j.error ? `: ${j.error}` : ''}).`);
  }
  return { accessToken: j.access_token, refreshToken: j.refresh_token, expiresAt: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
}

function login(parent) {
  return new Promise(async (resolve, reject) => {
    const verifier = b64url(crypto.randomBytes(64));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
    let sign;
    try { sign = await pcSign(); } catch (e) { return reject(new Error(`EA: PC-Kennung konnte nicht erstellt werden (${e.message}).`)); }
    const url = 'https://accounts.ea.com/connect/auth?' + new URLSearchParams({
      response_type: 'code', client_id: CLIENT_ID, display: 'junoClient/login', redirect_uri: REDIRECT,
      locale: 'de_DE', pc_sign: sign, code_challenge: challenge, code_challenge_method: 'S256',
    });

    const win = new BrowserWindow({
      parent, modal: true, width: 520, height: 860, autoHideMenuBar: true,
      title: 'Bei EA anmelden', webPreferences: { partition: PARTITION },
    });
    win.webContents.setUserAgent(EA_APP_UA);
    let done = false;

    const handle = async (event, target) => {
      if (done || !String(target).startsWith('qrc:')) return;
      if (event && event.preventDefault) event.preventDefault();
      done = true;
      const code = new URL(target.replace('qrc:///', 'https://qrc.local/')).searchParams.get('code');
      if (!win.isDestroyed()) win.close();
      if (!code) return reject(new Error('EA hat keinen Anmeldecode geliefert.'));
      try {
        resolve(await tokenRequest({ grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: REDIRECT, token_format: 'JWS' }));
      } catch (e) { reject(e); }
    };
    win.webContents.on('will-redirect', handle);
    win.webContents.on('will-navigate', handle);
    win.webContents.on('did-fail-provisional-load', (_e, _c, _d, validatedURL) => handle(null, validatedURL));
    win.webContents.on('did-fail-load', (_e, _c, _d, validatedURL) => handle(null, validatedURL));
    // „Angemeldet bleiben“ vorauswählen, damit GameHub später ohne neue Anmeldung synchronisieren kann
    win.webContents.on('did-finish-load', () => {
      win.webContents.executeJavaScript('var r=document.getElementById("rememberMe"); if (r) r.checked = true;').catch(() => {});
    });
    win.on('closed', () => {
      if (!done) { done = true; reject(new Error('EA-Anmeldung nicht abgeschlossen. Bitte nochmal versuchen und warten, bis sich das Fenster selbst schliesst.')); }
    });
    win.loadURL(url);
  });
}

async function refresh(refreshToken) {
  if (!refreshToken) throw new Error('EA-Sitzung abgelaufen – bitte unter Konten neu anmelden.');
  try {
    return await tokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken });
  } catch {
    throw new Error('EA-Sitzung abgelaufen – bitte unter Konten neu anmelden.');
  }
}

async function gql(token, query) {
  const headers = { ...API_HEADERS, Authorization: `Bearer ${token}` };
  let r = await fetch(`${API}?query=${encodeURIComponent(query)}`, { headers });
  if (r.status === 405 || r.status === 400) {
    r = await fetch(API, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
  }
  const text = await r.text();
  if (r.status === 401 || r.status === 403) { log('EA gql', r.status, text.slice(0, 300)); throw new Error('EA-Sitzung abgelaufen – bitte unter Konten neu anmelden.'); }
  let j = null;
  try { j = JSON.parse(text); } catch { /* unten */ }
  if (!j) { log('EA gql', r.status, text.slice(0, 300)); throw new Error(`EA: unerwartete Antwort (${r.status})`); }
  if (j.errors && !j.data) { log('EA gql errors', JSON.stringify(j.errors).slice(0, 500)); throw new Error(`EA: ${j.errors.map((e) => e.message).join(', ')}`); }
  return j.data;
}

async function profile(token) {
  const d = await gql(token, 'query{me{player{pd psd displayName}}}');
  return { name: d.me.player.displayName, userId: d.me.player.pd };
}

async function ownedGames(token) {
  const d = await gql(token, OWNED_QUERY);
  const items = (d.me && d.me.ownedGameProducts && d.me.ownedGameProducts.items) || [];
  const offers = items.filter((i) => i.id && i.product);
  log('EA owned items', items.length);

  // Content-IDs: damit startet/installiert die EA app ein Spiel und GameHub erkennt installierte Spiele
  const contentIds = {};
  for (let i = 0; i < offers.length; i += 50) {
    const ids = JSON.stringify(offers.slice(i, i + 50).map((o) => o.id));
    try {
      const x = await gql(token, `query{legacyOffers(offerIds:${ids},locale:"DEFAULT"){offerId:id contentId}}`);
      for (const o of x.legacyOffers || []) if (o && o.offerId) contentIds[o.offerId] = o.contentId;
    } catch (e) { log('EA legacyOffers', e); }
  }

  const seen = new Set();
  const games = [];
  for (const o of offers) {
    const type = o.product.baseItem && o.product.baseItem.gameType;
    if (type && !/BASE_GAME|COLLECTION/.test(type)) continue; // DLC & Co.
    const slug = o.product.gameSlug || o.id;
    if (seen.has(slug)) continue;
    seen.add(slug);
    const contentId = contentIds[o.id] || o.id;
    const g = eaGame(o.id, {
      title: (o.product.baseItem && o.product.baseItem.title) || o.product.name,
      offerId: contentId,
      contentId,
      storeUrl: o.product.gameSlug ? `https://www.ea.com/games/${o.product.gameSlug}` : 'https://www.ea.com/games',
    });
    g.installUri = `origin2://game/launch?offerIds=${encodeURIComponent(contentId)}&autoDownload=1`;
    games.push(g);
  }
  return games;
}

async function logout() { await session.fromPartition(PARTITION).clearStorageData(); }

module.exports = { login, refresh, profile, ownedGames, logout, setLogger };
