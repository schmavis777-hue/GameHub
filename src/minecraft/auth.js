// Microsoft-Anmeldung für Minecraft (OAuth mit PKCE im normalen Browser, Rückruf auf localhost)
// und Skin-Verwaltung über die offizielle Minecraft-Profil-API. Portiert aus dem Schmavis Client.
const http = require('http');
const crypto = require('crypto');

const MICROSOFT_CLIENT_ID = '0eb0fc9c-82c2-4d19-bd17-5977bec2f330';
const SCOPE = 'XboxLive.signin offline_access';
const TOKEN_URL = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token';

const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const nowSecs = () => Math.floor(Date.now() / 1000);

async function microsoftToken(params) {
  let r;
  try {
    r = await fetch(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params) });
  } catch (e) { throw new Error(`Microsoft-Token-Endpunkt nicht erreichbar: ${e.message}`); }
  const text = await r.text();
  let j;
  try { j = JSON.parse(text); } catch { throw new Error(`Microsoft-Token-Antwort ist ungültig (HTTP ${r.status})`); }
  if (!r.ok) throw new Error(`Microsoft OAuth HTTP ${r.status}: ${j.error_description || text}`);
  if (!j.access_token) throw new Error('Microsoft hat keinen access_token geliefert.');
  return { access: j.access_token, refresh: j.refresh_token || '' };
}

async function postJson(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
  return r;
}

// Xbox Live → XSTS → Minecraft Services
async function accountFromMicrosoft(ms, refreshToken) {
  const xbl = await postJson('https://user.auth.xboxlive.com/user/authenticate', {
    Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${ms}` },
    RelyingParty: 'http://auth.xboxlive.com', TokenType: 'JWT',
  });
  if (!xbl.ok) throw new Error(`Xbox Live: ${await xbl.text()}`);
  const xt = (await xbl.json()).Token;
  if (!xt) throw new Error('Xbox-Token fehlt');
  const xs = await postJson('https://xsts.auth.xboxlive.com/xsts/authorize', {
    Properties: { SandboxId: 'RETAIL', UserTokens: [xt] }, RelyingParty: 'rp://api.minecraftservices.com/', TokenType: 'JWT',
  });
  if (!xs.ok) {
    const body = await xs.text();
    // Häufige Xbox-Fehlercodes verständlich machen
    if (body.includes('2148916233')) throw new Error('Dieses Microsoft-Konto hat noch kein Xbox-Profil. Melde dich einmal auf xbox.com an und versuche es erneut.');
    if (body.includes('2148916238')) throw new Error('Kinderkonto: Ein Erwachsener muss das Konto erst in der Microsoft-Familie freigeben.');
    throw new Error(`Xbox XSTS: ${body}`);
  }
  const xj = await xs.json();
  const xst = xj.Token;
  const uhs = xj.DisplayClaims && xj.DisplayClaims.xui && xj.DisplayClaims.xui[0] && xj.DisplayClaims.xui[0].uhs;
  if (!xst || !uhs) throw new Error('XSTS-Token fehlt');
  const mc = await postJson('https://api.minecraftservices.com/authentication/login_with_xbox', { identityToken: `XBL3.0 x=${uhs};${xst}` });
  if (!mc.ok) throw new Error(`Minecraft-Login: ${await mc.text()}`);
  const mj = await mc.json();
  const token = mj.access_token;
  if (!token) throw new Error('Minecraft-Token fehlt');
  const auth = { Authorization: `Bearer ${token}` };
  const ent = await fetch('https://api.minecraftservices.com/entitlements/mcstore', { headers: auth });
  if (!ent.ok) throw new Error('Minecraft-Berechtigung konnte nicht geprüft werden.');
  const ej = await ent.json();
  if (!Array.isArray(ej.items) || !ej.items.length) throw new Error('Keine Minecraft-Java-Berechtigung für dieses Konto gefunden.');
  const pr = await fetch('https://api.minecraftservices.com/minecraft/profile', { headers: auth });
  if (!pr.ok) throw new Error('Minecraft-Profil nicht verfügbar.');
  const pj = await pr.json();
  if (!pj.name || !pj.id) throw new Error('Spielername fehlt');
  return { username: pj.name, uuid: pj.id, accessToken: token, refreshToken, expiresAt: nowSecs() + (Number(mj.expires_in) || 86400) };
}

async function refreshAccount(old) {
  if (!old.refreshToken) throw new Error('Die gespeicherte Anmeldung ist abgelaufen. Bitte in den Einstellungen erneut mit Microsoft anmelden.');
  let t;
  try {
    t = await microsoftToken({ client_id: MICROSOFT_CLIENT_ID, grant_type: 'refresh_token', refresh_token: old.refreshToken, scope: SCOPE });
  } catch (e) {
    throw new Error(`Die Anmeldung konnte nicht automatisch erneuert werden. Bitte erneut anmelden oder offline spielen. (${e.message})`);
  }
  return accountFromMicrosoft(t.access, t.refresh || old.refreshToken);
}

// Liefert ein gültiges Konto und erneuert den Minecraft-Token, wenn er bald abläuft
async function validAccount(loadAccount, saveAccount) {
  const current = loadAccount();
  if (!current) throw new Error('Bitte zuerst mit deinem Microsoft-Konto anmelden.');
  if (current.expiresAt > nowSecs() + 600) return current;
  const fresh = await refreshAccount(current);
  saveAccount(fresh);
  return fresh;
}

// Normaler Browser + Rückruf auf einen zufälligen localhost-Port + PKCE
function login(openBrowser) {
  return new Promise((resolve, reject) => {
    const verifier = b64url(crypto.randomBytes(48));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
    const state = crypto.randomBytes(16).toString('hex');
    let redirectUri = '';
    let finished = false;

    const page = (title, text) => `<!DOCTYPE html><html lang="de"><meta charset="utf-8"><title>GameHub</title>
      <body style="font-family:system-ui;background:#0d0f14;color:#e8eaf0;display:grid;place-items:center;height:100vh;margin:0">
      <div style="text-align:center"><h2>${title}</h2><p style="color:#8a91a2">${text}</p></div></body></html>`;

    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname !== '/') { res.writeHead(404).end(); return; }
      const error = url.searchParams.get('error');
      const code = url.searchParams.get('code');
      const ok = !error && code && url.searchParams.get('state') === state;
      res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' });
      res.end(ok
        ? page('Microsoft-Anmeldung erfolgreich', 'Du kannst dieses Fenster schliessen und zu GameHub zurückkehren.')
        : page('Anmeldung nicht abgeschlossen', 'Du kannst dieses Fenster schliessen und zu GameHub zurückkehren.'));
      finish();
      if (error) return reject(new Error(`Microsoft-Anmeldung fehlgeschlagen: ${url.searchParams.get('error_description') || error}`));
      if (url.searchParams.get('state') !== state) return reject(new Error('Microsoft-Anmeldung abgebrochen: Sicherheitsprüfung (state) fehlgeschlagen.'));
      if (!code) return reject(new Error('Microsoft hat keinen Anmeldecode zurückgegeben.'));
      try {
        const t = await microsoftToken({ client_id: MICROSOFT_CLIENT_ID, grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: verifier, scope: SCOPE });
        resolve(await accountFromMicrosoft(t.access, t.refresh));
      } catch (e) { reject(e); }
    });

    const timer = setTimeout(() => { finish(); reject(new Error('Microsoft-Anmeldung nach 5 Minuten abgelaufen. Bitte erneut versuchen.')); }, 5 * 60 * 1000);
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      server.close();
    }

    server.on('error', (e) => { finish(); reject(new Error(`Lokaler Microsoft-Login-Port konnte nicht geöffnet werden: ${e.message}`)); });
    server.listen(0, '127.0.0.1', () => {
      redirectUri = `http://localhost:${server.address().port}`;
      const authorize = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize?' + new URLSearchParams({
        client_id: MICROSOFT_CLIENT_ID, response_type: 'code', redirect_uri: redirectUri, response_mode: 'query',
        scope: SCOPE, state, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account',
      });
      Promise.resolve(openBrowser(authorize)).catch((e) => { finish(); reject(new Error(`Microsoft-Anmeldeseite konnte nicht geöffnet werden: ${e.message}`)); });
    });
  });
}

async function getSkin(account) {
  const r = await fetch('https://api.minecraftservices.com/minecraft/profile', { headers: { Authorization: `Bearer ${account.accessToken}` } });
  const body = await r.text();
  if (!r.ok) throw new Error(`Minecraft-Profil HTTP ${r.status}: ${body}`);
  const v = JSON.parse(body);
  return {
    id: v.id || account.uuid,
    name: v.name || account.username,
    skins: (v.skins || []).map((s) => ({ id: s.id || '', state: s.state || '', url: s.url || '', variant: s.variant || 'CLASSIC' })),
  };
}

async function uploadSkin(account, data, variant) {
  const bytes = Buffer.from(data);
  if (bytes.length < 64 || bytes.length > 2000000) throw new Error('Die Skin-Datei ist leer oder grösser als 2 MB.');
  if (variant !== 'CLASSIC' && variant !== 'SLIM') throw new Error('Ungültiges Skin-Modell. Wähle Classic oder Slim.');
  if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error('Bitte eine gültige PNG-Skin-Datei auswählen.');
  const form = new FormData();
  form.append('variant', variant.toLowerCase());
  form.append('file', new Blob([bytes], { type: 'image/png' }), 'skin.png');
  const r = await fetch('https://api.minecraftservices.com/minecraft/profile/skins', { method: 'POST', headers: { Authorization: `Bearer ${account.accessToken}` }, body: form });
  if (!r.ok) throw new Error(`Minecraft hat den Skin-Upload abgelehnt (HTTP ${r.status}): ${await r.text()}`);
  return 'Dein Skin wurde an dein Minecraft-Profil übertragen! Es kann einen Moment dauern, bis er überall sichtbar ist.';
}

module.exports = { login, refreshAccount, validAccount, getSkin, uploadSkin };
