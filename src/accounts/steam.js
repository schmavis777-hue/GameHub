// Steam-Anmeldung über die offizielle Steam-OpenID + Abruf der Bibliothek über die Steam Web API
const { BrowserWindow } = require('electron');
const { steamGame } = require('../scanners/steam');

const OPENID = 'https://steamcommunity.com/openid/login';
const RETURN_TO = 'http://localhost/gamehub-steam-callback';

function loginUrl() {
  const p = new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': RETURN_TO,
    'openid.realm': 'http://localhost',
    'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
    'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
  });
  return `${OPENID}?${p}`;
}

async function verify(params) {
  const body = new URLSearchParams(params);
  body.set('openid.mode', 'check_authentication');
  const res = await fetch(OPENID, { method: 'POST', body });
  const text = await res.text();
  return /is_valid\s*:\s*true/.test(text);
}

function login(parent) {
  return new Promise((resolve, reject) => {
    const win = new BrowserWindow({
      parent, modal: true, width: 900, height: 760, autoHideMenuBar: true,
      title: 'Bei Steam anmelden',
      webPreferences: { partition: 'persist:steam-login' },
    });
    let done = false;
    const handle = async (event, url) => {
      if (!url.startsWith(RETURN_TO)) return;
      event.preventDefault();
      done = true;
      win.close();
      try {
        const params = Object.fromEntries(new URL(url).searchParams);
        if (!(await verify(params))) throw new Error('Steam hat die Anmeldung nicht bestätigt.');
        const steamId = (params['openid.claimed_id'] || '').match(/(\d{17})$/)?.[1];
        if (!steamId) throw new Error('Keine SteamID erhalten.');
        resolve({ steamId });
      } catch (e) { reject(e); }
    };
    win.webContents.on('will-redirect', handle);
    win.webContents.on('will-navigate', handle);
    win.on('closed', () => { if (!done) reject(new Error('Anmeldung abgebrochen.')); });
    win.loadURL(loginUrl());
  });
}

async function profile(steamId, apiKey) {
  if (!apiKey) return { name: `SteamID ${steamId}`, avatar: null };
  const r = await fetch(`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${apiKey}&steamids=${steamId}`);
  if (!r.ok) throw new Error(`Steam API: ${r.status} (API-Key prüfen)`);
  const p = (await r.json()).response.players[0] || {};
  return { name: p.personaname || steamId, avatar: p.avatarfull || null };
}

async function ownedGames(steamId, apiKey) {
  if (!apiKey) return [];
  const url = `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${apiKey}&steamid=${steamId}&include_appinfo=1&include_played_free_games=1`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Steam API: ${r.status} (API-Key prüfen)`);
  const games = (await r.json()).response.games || [];
  return games.map((g) => steamGame(g.appid, {
    title: g.name,
    playtimeMinutes: g.playtime_forever || 0,
    lastPlayed: g.rtime_last_played ? g.rtime_last_played * 1000 : null,
  }));
}

// Profil-Link, Benutzername oder SteamID64 in eine SteamID64 umwandeln
async function resolveSteamId(input, apiKey) {
  const v = String(input || '').trim().replace(/\/+$/, '');
  if (!v) throw new Error('Bitte Profil-Link oder SteamID eingeben.');
  const direct = v.match(/(?:^|\/profiles\/)(\d{17})$/);
  if (direct) return direct[1];
  const vanity = (v.match(/\/id\/([^/?#]+)/) || [])[1] || (/^[\w-]{2,32}$/.test(v) ? v : null);
  if (!vanity) throw new Error('Das sieht nicht nach einem Steam-Profil-Link aus.');
  const r = await fetch(`https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?key=${apiKey}&vanityurl=${encodeURIComponent(vanity)}`);
  if (r.status === 403 || r.status === 401) throw new Error('Steam lehnt den API Key ab – bitte prüfen.');
  if (!r.ok) throw new Error(`Steam API: ${r.status}`);
  const j = (await r.json()).response || {};
  if (j.success !== 1) throw new Error(`Kein Steam-Profil „${vanity}“ gefunden.`);
  return j.steamid;
}

module.exports = { login, profile, ownedGames, resolveSteamId };
