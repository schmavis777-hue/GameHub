// Ubisoft-Anmeldung + Bibliothek über die Schnittstellen von Ubisoft Connect (nicht offiziell).
// Vorbild: die gepflegte Ubisoft-Integration für GOG Galaxy (galaxy-integration-uplay).
const { BrowserWindow } = require('electron');
const { ubisoftGame } = require('../scanners/ubisoft');

const APP_ID = 'f68a4bb5-608a-4ff2-8123-be8ef797e0a6';
const GENOME_ID = '954e66a0-be1b-4aa0-9690-fb75201e4e9e';
const LOGIN = `https://connect.ubisoft.com/login?appId=${APP_ID}&genomeId=${GENOME_ID}&lang=de-DE&nextUrl=https:%2F%2Fconnect.ubisoft.com%2F`;
const SESSIONS = 'https://public-ubiservices.ubi.com/v3/profiles/sessions';
const ENTITLEMENTS = 'https://api-ubiservices.ubi.com/v1/profiles/me/global/ubiconnect/entitlement/api/entitlements';
const GRAPHQL = 'https://public-ubiservices.ubi.com/v1/profiles/me/uplay/graphql';

const baseHeaders = {
  'Ubi-AppId': APP_ID,
  'Content-Type': 'application/json',
  Origin: 'https://connect.ubisoft.com',
  Referer: 'https://connect.ubisoft.com/',
};

// Nach der Anmeldung legt connect.ubisoft.com die Sitzung im localStorage ab
function login(parent) {
  return new Promise((resolve, reject) => {
    const win = new BrowserWindow({
      parent, modal: true, width: 500, height: 760, autoHideMenuBar: true,
      title: 'Bei Ubisoft anmelden',
      webPreferences: { partition: 'persist:ubisoft' },
    });
    let done = false;
    const timer = setInterval(async () => {
      try {
        if (!win.webContents.getURL().includes('ubisoft.com')) return;
        const raw = await win.webContents.executeJavaScript(
          'JSON.stringify([localStorage.getItem("PRODloginData"), localStorage.getItem("PRODrememberMe")])',
        );
        const [loginData, rememberMe] = JSON.parse(raw).map((x) => (x ? JSON.parse(x) : {}));
        if (!loginData.ticket || !loginData.sessionId || !loginData.userId) return;
        done = true;
        clearInterval(timer);
        win.close();
        resolve({
          userId: loginData.userId,
          name: loginData.nameOnPlatform,
          ticket: loginData.ticket,
          sessionId: loginData.sessionId,
          rememberMe: rememberMe.rememberMeTicket || loginData.rememberMeTicket || null,
        });
      } catch { /* Seite lädt noch */ }
    }, 1000);
    win.on('closed', () => { clearInterval(timer); if (!done) reject(new Error('Anmeldung abgebrochen.')); });
    win.loadURL(LOGIN);
  });
}

// Frisches Ticket mit dem „Angemeldet bleiben“-Ticket holen
async function refresh(rememberMe) {
  if (!rememberMe) throw new Error('Ubisoft: bitte neu anmelden (und „Angemeldet bleiben“ anhaken).');
  const r = await fetch(SESSIONS, {
    method: 'POST',
    headers: { ...baseHeaders, Authorization: `rm_v1 t=${rememberMe}` },
    body: JSON.stringify({ rememberMe: true }),
  });
  if (!r.ok) throw new Error(`Ubisoft-Sitzung abgelaufen – bitte neu anmelden (${r.status}).`);
  const j = await r.json();
  return { ticket: j.ticket, sessionId: j.sessionId, rememberMe: j.rememberMeTicket || rememberMe, name: j.nameOnPlatform, userId: j.userId };
}

function authHeaders(s) {
  return { ...baseHeaders, Authorization: `Ubi_v1 t=${s.ticket}`, 'Ubi-SessionId': s.sessionId, 'Ubi-LocaleCode': 'de-DE' };
}

async function ownedGames(s) {
  const r = await fetch(ENTITLEMENTS, { headers: authHeaders(s) });
  if (r.status === 401 || r.status === 403) throw new Error('Ubisoft-Sitzung abgelaufen – bitte neu anmelden.');
  if (!r.ok) throw new Error(`Ubisoft: ${r.status}`);
  const data = await r.json();
  let list = data.entitlements || [];
  if (!Array.isArray(list)) list = list.nodes || [];
  const owned = list.filter((e) => String(e.accessLevel).toLowerCase() === 'owned'
    && String(e.type).toLowerCase() === 'game'
    && String(e.availability).toLowerCase() !== 'expired'
    && e.spaceId && e.productId);
  const productBySpace = Object.fromEntries(owned.map((e) => [e.spaceId, String(e.productId)]));

  // Namen und Plattformen für die Space-IDs holen (in 50er-Paketen)
  const games = [];
  const spaceIds = [...new Set(owned.map((e) => e.spaceId))];
  for (let i = 0; i < spaceIds.length; i += 50) {
    const res = await fetch(GRAPHQL, {
      method: 'POST',
      headers: authHeaders(s),
      body: JSON.stringify({
        operationName: 'GetOwnedGames',
        variables: { spaceIds: spaceIds.slice(i, i + 50) },
        query: 'query GetOwnedGames($spaceIds: [String!]) { games(spaceIds: $spaceIds) { id spaceId name platform { type } availablePlatforms { nodes { type } } } }',
      }),
    });
    const j = await res.json().catch(() => ({}));
    for (const g of (j.data && j.data.games) || []) {
      const isPc = JSON.stringify(g).includes('"type":"PC"');
      const productId = productBySpace[g.spaceId || g.id];
      if (!isPc || !productId || !g.name) continue;
      games.push(ubisoftGame(productId, { title: g.name, spaceId: g.spaceId }));
    }
  }
  return games;
}

module.exports = { login, refresh, ownedGames };
