const PLATFORMS = {
  steam: { name: 'Steam', cls: 'steam' },
  epic: { name: 'Epic Games', cls: 'epic' },
  gog: { name: 'GOG', cls: 'gog' },
  ea: { name: 'EA app', cls: 'ea' },
  ubisoft: { name: 'Ubisoft Connect', cls: 'ubisoft' },
  minecraft: { name: 'Minecraft', cls: 'minecraft' },
};
const TOKEN_SNIPPET = `(async () => { let t; try { const r = await fetch('/pointssummary/ajaxgetasyncconfig', { headers: { Accept: 'application/json' } }); t = JSON.parse(await r.text()).data.webapi_token; } catch {} const c = document.querySelector('#application_config'); if (!t && c) { try { t = JSON.parse(c.dataset.store_user_config || '{}').webapi_token; } catch {} } if (!t && c && c.dataset.loyalty_webapi_token) { t = JSON.parse(c.dataset.loyalty_webapi_token); } if (t) { copy(t); console.log('Token kopiert'); } else { console.log('Kein Token gefunden – bist du angemeldet?'); } })()`;
const ORDER = ['steam', 'epic', 'gog', 'ea', 'ubisoft', 'minecraft'];

const state = {
  games: [],
  accounts: null,
  settings: null,
  view: 'all',
  filter: 'all',
  sort: 'title',
  query: '',
  selected: null,
  showHidden: false,
};

const isHidden = (g) => g.hidden || g.steamHidden;
const isVisible = (g) => state.showHidden || !isHidden(g);

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Helfer ----------
async function call(fn, ...args) {
  const res = await window.api[fn](...args);
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

let toastTimer;
function toast(msg, error = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show' + (error ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast' + (error ? ' error' : ''); }, 3200);
}

function fmtSize(b) {
  if (!b) return '—';
  const gb = b / 1024 ** 3;
  const dec = LANG === 'de' ? ',' : '.';
  return gb >= 1 ? `${gb.toFixed(1).replace('.', dec)} GB` : `${Math.round(b / 1024 ** 2)} MB`;
}

function fmtAgo(ts) {
  if (!ts) return t('never');
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d <= 0) return t('today');
  if (d === 1) return t('yesterday');
  if (d < 30) return t('daysAgo', d);
  return new Date(ts).toLocaleDateString(t('locale'));
}

function fmtPlaytime(min) {
  if (!min) return null;
  return min < 60 ? t('minutes', min) : t('hours', Math.round(min / 60));
}

// ---------- Daten ----------
async function loadAll() {
  const btn = $('#refresh');
  btn.classList.add('spin');
  try {
    [state.games, state.accounts, state.settings] = await Promise.all([call('library'), call('accounts'), call('settings')]);
    if (!state.info) state.info = await call('info').catch(() => ({}));
    if ((state.settings.lang || 'de') !== LANG) applyLang(state.settings.lang || 'de');
    $('#demo-badge').hidden = !state.accounts.demo;
    render();
  } catch (e) {
    toast(e.message, true);
  } finally {
    btn.classList.remove('spin');
    // Beim ersten Mal: Bescheid geben, damit der Ladebildschirm verschwindet
    if (!state.booted) { state.booted = true; requestAnimationFrame(() => window.api.ready()); }
  }
}

function visibleGames(platform) {
  const q = state.query.trim().toLowerCase();
  let list = state.games.filter(isVisible);
  if (platform) list = list.filter((g) => g.platform === platform);
  if (state.view === 'favorites') list = list.filter((g) => g.favorite);
  if (state.filter === 'installed' || state.settings?.hideUninstalled) list = list.filter((g) => g.installed);
  if (state.filter === 'notinstalled') list = list.filter((g) => !g.installed);
  if (q) list = list.filter((g) => g.title.toLowerCase().includes(q));
  const by = {
    title: (a, b) => a.title.localeCompare(b.title, LANG),
    recent: (a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0) || a.title.localeCompare(b.title, LANG),
    size: (a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0),
  }[state.sort];
  return list.sort((a, b) => (b.installed - a.installed) || by(a, b));
}

// ---------- Rendering ----------
function coverHtml(g) {
  const ph = `<div class="placeholder ph-${g.platform}">${esc(g.title)}</div>`;
  return g.cover ? `<img src="${esc(g.cover)}" alt="" loading="lazy" data-fallback="1"${g.coverAlt ? ` data-alt="${esc(g.coverAlt)}"` : ''}>` : ph;
}

function cardHtml(g) {
  const p = PLATFORMS[g.platform];
  const sub = g.platform === 'minecraft' ? `${esc(g.mcVersion)} · ${esc(g.mcLoader)}` : g.installed
    ? (g.needsUpdate ? `<span class="update-dot">${t('updateAvailable')}</span>` : fmtSize(g.sizeBytes))
    : (g.family ? t('familyLibrary') : t('notInstalled'));
  const action = g.installed
    ? `<button class="btn play block" data-act="launch" data-id="${esc(g.id)}">${t('play')}</button>`
    : `<button class="btn primary block" data-act="install" data-id="${esc(g.id)}">${t('install')}</button>`;
  return `
    <div class="card ${g.installed ? '' : 'not-installed'} ${state.showHidden && isHidden(g) ? 'is-hidden' : ''}" data-open="${esc(g.id)}" tabindex="0">
      <div class="cover">
        ${coverHtml(g)}
        <span class="badge"><span class="dot dot-${p.cls}"></span>${esc(p.name)}</span>
        ${g.favorite ? '<span class="fav-star">★</span>' : ''}
        ${g.family ? `<span class="family-badge">${t('family')}</span>` : ''}
        ${state.showHidden && isHidden(g) ? `<span class="hidden-badge">${g.steamHidden ? t('hiddenInSteam') : t('hiddenInHub')}</span>` : ''}
        <div class="hover-action">${action}</div>
      </div>
      <div class="card-title" title="${esc(g.title)}">${esc(g.title)}</div>
      <div class="card-sub">${sub}</div>
    </div>`;
}

function gridHtml(list) {
  return list.length ? `<div class="grid">${list.map(cardHtml).join('')}</div>` : `<div class="empty">${t('noGames')}</div>`;
}

function recentHtml() {
  const list = state.games.filter((g) => g.installed && g.lastPlayed && isVisible(g))
    .sort((a, b) => b.lastPlayed - a.lastPlayed).slice(0, 4);
  if (!list.length || state.query) return '';
  return `
    <section class="section">
      <div class="section-head"><h2>${t('continuePlaying')}</h2></div>
      <div class="recent">
        ${list.map((g) => `
          <div class="recent-card" data-open="${esc(g.id)}">
            ${g.hero || g.cover ? `<img src="${esc(g.hero || g.cover)}" alt="" data-fallback="1">` : `<div class="placeholder ph-${g.platform}"></div>`}
            <div class="shade"></div>
            <div class="info">
              <div class="grow">
                <div class="t">${esc(g.title)}</div>
                <div class="s"><span class="dot dot-${g.platform}"></span> ${esc(PLATFORMS[g.platform].name)} · ${fmtAgo(g.lastPlayed)}</div>
              </div>
              <button class="btn play" data-act="launch" data-id="${esc(g.id)}">${t('play')}</button>
            </div>
          </div>`).join('')}
      </div>
    </section>`;
}

function updatesHtml() {
  const list = state.games.filter((g) => g.installed && g.needsUpdate && isVisible(g));
  if (!list.length || state.query) return '';
  return `
    <section class="section">
      <div class="section-head"><h2>${t('updatesAvailable')}</h2><span class="meta">${t('gamesCount', list.length)}</span></div>
      <div class="update-list">
        ${list.map((g) => `
          <div class="update-row" data-open="${esc(g.id)}">
            <span class="dot dot-${g.platform}"></span>
            <span class="grow">${esc(g.title)}</span>
            <span class="card-sub">${esc(PLATFORMS[g.platform].name)}</span>
            <button class="btn primary" data-act="update" data-id="${esc(g.id)}">${t('update')}</button>
          </div>`).join('')}
      </div>
    </section>`;
}

function renderAll(favorites = false) {
  const blocks = ORDER.map((k) => {
    const list = visibleGames(k);
    if (!list.length) return '';
    const inst = list.filter((g) => g.installed).length;
    return `
      <section class="section">
        <div class="section-head">
          <span class="dot dot-${k}"></span>
          <h2>${PLATFORMS[k].name}</h2>
          <span class="meta">${t('gamesInstalled', list.length, inst)}</span>
          <span class="spacer"></span>
          <button class="link-btn" data-goto="${k}">${t('showAll')}</button>
        </div>
        ${gridHtml(list)}
      </section>`;
  }).join('');
  return `
    <div class="page-head"><h1>${favorites ? t('favorites') : t('allGames')}</h1></div>
    ${favorites ? '' : recentHtml()}
    ${favorites ? '' : updatesHtml()}
    ${blocks || `<div class="empty">${favorites ? t('noFavorites') : t('emptyLibrary')}</div>`}`;
}

function accountPill(k) {
  const a = state.accounts;
  if (a[k] && a[k].name) return `<span class="pill ok">${t('signedInAs', esc(a[k].name))}</span>`;
  return `<button class="pill" data-goto="accounts">${t('notSignedIn')}</button>`;
}

function renderPlatform(k) {
  const list = visibleGames(k);
  return `
    <div class="page-head">
      <span class="dot dot-${k}"></span>
      <h1>${PLATFORMS[k].name}</h1>
      ${accountPill(k)}
      <span class="spacer"></span>
      <button class="btn ghost" data-shop="${k}">${t('shopX', PLATFORMS[k].name)}</button>
      <button class="btn ghost" data-launcher="${k}">${t('openX', PLATFORMS[k].name)}</button>
    </div>
    ${gridHtml(list)}`;
}

function renderAccounts() {
  const a = state.accounts;
  const userRow = (k, avatar) => `
      <div class="acc-user">${avatar ? `<img src="${esc(avatar)}" alt="">` : ''}<div><b>${esc(a[k].name)}</b><br><span class="card-sub">${t('gamesInLibrary', a.counts[k] || 0)}</span></div></div>`;
  const syncRow = (k) => `<div class="row"><button class="btn ghost" data-act="sync">${t('sync')}</button><button class="btn danger" data-act="logout" data-platform="${k}">${t('logout')}</button></div>`;

  const steam = a.steam ? `
      ${userRow('steam', a.steam.avatar)}
      ${a.steam.hasKey ? '' : `
        <p>${t('steamKeyIntro')}</p>
        <ol class="steps"><li>${t('steamKeyStep1')}</li><li>${t('steamKeyStep2')}</li><li>${t('steamKeyStep3')}</li><li>${t('steamKeyStep4')}</li></ol>
        <div class="row"><button class="link-btn" data-url="https://steamcommunity.com/dev/apikey">${t('createKey')}</button></div>
        <div class="field"><div class="row"><input type="password" id="steam-key" placeholder="${t('apiKeyPlaceholder')}"><button class="btn primary" data-act="steamKey">${t('save')}</button></div></div>`}
      ${syncRow('steam')}
      <div class="subcard">
        <b>${t('familyTitle')}</b>
        ${a.steam.family ? `
          <p>${t('familyCount', a.counts.family || 0)}</p>
          <div class="row"><button class="btn danger" data-act="familyOff">${t('disconnect')}</button></div>`
        : `
          <p>${t('familyIntro')}</p>
          <div class="row"><button class="btn primary" data-act="familyLogin">${t('familyLogin')}</button></div>
          <details><summary>${t('familyBlocked')}</summary>
            <ol class="steps">
              <li>${t('familyStep1')}</li>
              <li>${t('familyStep2')}</li>
              <li>${t('familyStep3')}
                <div class="row"><input type="text" id="token-snippet" readonly value="${esc(TOKEN_SNIPPET)}"><button class="btn ghost" data-act="copySnippet">${t('copy')}</button></div></li>
              <li>${t('familyStep4')}</li>
            </ol>
            <div class="row"><input type="password" id="family-token" placeholder="${t('tokenPlaceholder')}"><button class="btn primary" data-act="familyToken">${t('connect')}</button></div>
            <p>${t('familyTokenNote')}</p>
          </details>`}
      </div>`
    : `<p>${t('steamConnectIntro')}</p>
       <div class="field"><label>${t('profileLabel')}</label><input type="text" id="steam-profile" placeholder="${t('profilePlaceholder')}"></div>
       <div class="field"><label>${t('keyLabel')}</label><input type="password" id="steam-key-new" placeholder="${t('keyPlaceholder')}"></div>
       <div class="row"><button class="btn primary" data-act="steamManual">${t('connect')}</button>
         <button class="link-btn" data-url="https://steamcommunity.com/dev/apikey">${t('noKeyYet')}</button></div>
       <p>${t('orLoginPage')} <button class="link-btn" data-act="steamLogin">${t('viaLoginPage')}</button></p>`;

  const simple = (k, intro, label) => (a[k] ? `${userRow(k, a[k].avatar)}${syncRow(k)}`
    : `<p>${t(intro)}</p><button class="btn primary" data-act="${k}Login">${t('signInWith', label)}</button>`);

  const launcherPill = (k) => `<span class="pill ${a.launchers[k] ? 'ok' : ''}">${a.launchers[k] ? t('launcherInstalled') : t('launcherMissing')}</span>`;
  const unofficial = (k, intro, label) => (a[k] ? `
      ${userRow(k)}
      <div class="row">${launcherPill(k)}</div>
      ${syncRow(k)}`
    : `
      <p>${t(intro)}</p>
      <div class="row">${launcherPill(k)}</div>
      <div class="row"><button class="btn primary" data-act="${k}Login">${t('signInWith', label)}</button><button class="btn ghost" data-launcher="${k}">${t('openX', PLATFORMS[k].name)}</button></div>
      <p class="hint">${t('unofficialHint', label)}</p>`);

  return `
    <div class="page-head"><h1>${t('accounts')}</h1></div>
    <div class="acc-grid">
      <div class="acc-card"><h3><span class="dot dot-steam"></span>Steam</h3>${steam}</div>
      <div class="acc-card"><h3><span class="dot dot-epic"></span>Epic Games</h3>${simple('epic', 'epicIntro', 'Epic Games')}</div>
      <div class="acc-card"><h3><span class="dot dot-gog"></span>GOG</h3>${simple('gog', 'gogIntro', 'GOG')}</div>
      <div class="acc-card"><h3><span class="dot dot-ea"></span>EA app</h3>${unofficial('ea', 'eaIntro', 'EA')}</div>
      <div class="acc-card"><h3><span class="dot dot-ubisoft"></span>Ubisoft Connect</h3>${unofficial('ubisoft', 'ubisoftIntro', 'Ubisoft')}</div>
    </div>`;
}

function renderSettings() {
  const s = state.settings;
  return `
    <div class="page-head"><h1>${t('settings')}</h1></div>
    <div class="settings">
      <div class="field">
        <label>${t('language')}</label>
        <div class="segmented lang-switch">
          <button data-act="setLang" data-lang="de" class="${LANG === 'de' ? 'active' : ''}">Deutsch</button>
          <button data-act="setLang" data-lang="en" class="${LANG === 'en' ? 'active' : ''}">English</button>
        </div>
      </div>
      <div class="field">
        <label>${t('steamFolder')}</label>
        <div class="row"><input type="text" id="set-steamPath" value="${esc(s.steamPath)}" placeholder="C:\\Program Files (x86)\\Steam"><button class="btn ghost" data-pick="steamPath">${t('choose')}</button></div>
      </div>
      <div class="field">
        <label>${t('epicFolder')}</label>
        <div class="row"><input type="text" id="set-epicManifests" value="${esc(s.epicManifests)}" placeholder="C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests"><button class="btn ghost" data-pick="epicManifests">${t('choose')}</button></div>
      </div>
      <label class="check"><input type="checkbox" id="set-hideUninstalled" ${s.hideUninstalled ? 'checked' : ''}> ${t('onlyInstalled')}</label>
      <div class="row"><button class="btn primary" data-act="saveSettings">${t('saveRescan')}</button></div>
      ${hiddenList()}
      <div class="field about">
        <label>${t('about')}</label>
        <div class="about-row"><img src="icon.png" alt=""><div><b>GameHub</b><span class="card-sub">${t('version')} ${esc((state.info || {}).version || '')}</span></div></div>
        <div class="row">
          <button class="btn ghost" data-url="https://gamehublauncher.netlify.app/${LANG === 'en' ? '?lang=en' : ''}">${t('website')}</button>
          <button class="btn ghost" data-url="https://github.com/schmavis777-hue/GameHub">GitHub</button>
          <button class="btn ghost" data-url="https://github.com/schmavis777-hue/GameHub/releases/latest">${t('checkNewVersion')}</button>
        </div>
      </div>
      <div class="field">
        <label>${t('diagnostics')}</label>
        <p class="hint">${t('diagnosticsHint')}</p>
        <div class="row"><button class="btn ghost" data-act="diagnose">${t('runDiagnostics')}</button><button class="btn ghost" data-act="copyDiag" ${state.diag ? '' : 'hidden'}>${t('copy')}</button></div>
        ${state.diag ? `<textarea id="diag" class="diag" readonly>${esc(state.diag)}</textarea>` : ''}
      </div>
      <div class="field">
        <label>${t('shortcuts')}</label>
        <dl class="facts shortcuts">
          <dt><kbd>${LANG === 'de' ? 'Strg' : 'Ctrl'}</kbd>+<kbd>F</kbd></dt><dd>${t('scSearch')}</dd>
          <dt><kbd>${LANG === 'de' ? 'Strg' : 'Ctrl'}</kbd>+<kbd>${LANG === 'de' ? 'Umschalt' : 'Shift'}</kbd>+<kbd>H</kbd></dt><dd>${t('scHidden')}</dd>
          <dt><kbd>Esc</kbd></dt><dd>${t('scClose')}</dd>
        </dl>
      </div>
    </div>`;
}

function hiddenList() {
  const hidden = state.games.filter((g) => g.hidden);
  if (!hidden.length) return '';
  return `<div class="field"><label>${t('hiddenGames')}</label>${hidden.map((g) => `<div class="row"><span>${esc(g.title)}</span><button class="link-btn" data-act="hide" data-id="${esc(g.id)}">${t('unhide')}</button></div>`).join('')}</div>`;
}

function updateCounts() {
  const visible = state.games.filter(isVisible);
  const set = (k, n) => { const el = document.querySelector(`[data-count="${k}"]`); if (el) el.textContent = n; };
  set('all', visible.length);
  set('favorites', visible.filter((g) => g.favorite).length || '');
  for (const k of ORDER) set(k, visible.filter((g) => g.platform === k).length);
}

function render() {
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === state.view));
  const libraryView = !['accounts', 'settings', 'minecraft'].includes(state.view);
  $('#topbar').style.display = libraryView ? '' : 'none';
  updateCounts();
  const c = $('#content');
  if (state.view === 'all') c.innerHTML = renderAll();
  else if (state.view === 'favorites') c.innerHTML = renderAll(true);
  else if (state.view === 'accounts') c.innerHTML = renderAccounts();
  else if (state.view === 'settings') c.innerHTML = renderSettings();
  else if (state.view === 'minecraft') c.innerHTML = window.MC.render();
  else c.innerHTML = renderPlatform(state.view);
  if (state.selected) renderDrawer();
}

function renderDrawer() {
  const g = state.games.find((x) => x.id === state.selected);
  const d = $('#drawer');
  if (!g) { d.classList.remove('open'); return; }
  const p = PLATFORMS[g.platform];
  const hero = g.hero || g.cover;
  const play = fmtPlaytime(g.playtimeMinutes);
  d.innerHTML = `
    <div class="drawer-hero">
      ${hero ? `<img src="${esc(hero)}" alt="" data-fallback="1">` : `<div class="placeholder ph-${g.platform}"></div>`}
      <div class="shade"></div>
      <button class="drawer-close" data-act="close" title="${t('close')}">✕</button>
    </div>
    <div class="drawer-body">
      <h2>${esc(g.title)}</h2>
      <div class="row"><span class="pill"><span class="dot dot-${p.cls}"></span> ${esc(p.name)}</span>
        <span class="pill ${g.installed ? 'ok' : ''}">${g.installed ? t('installed') : t('notInstalled')}</span>
        ${g.needsUpdate ? `<span class="pill">${t('updateAvailable').replace('● ', '')}</span>` : ''}
        ${g.family ? `<span class="pill">${t('sharedByFamily')}</span>` : ''}
        ${g.steamHidden ? `<span class="pill">${t('hiddenInSteam')}</span>` : ''}</div>
      <div class="actions">
        ${g.platform === 'minecraft' ? `
             <button class="btn play wide" data-act="launch" data-id="${esc(g.id)}">${t('play')}</button>
             <button class="btn ghost" data-act="folder" data-id="${esc(g.id)}">${t('openFolder')}</button>
             <button class="btn ghost" data-act="mcManage" data-id="${esc(g.id)}">${t('mcManage')}</button>`
        : g.installed
          ? `<button class="btn play wide" data-act="launch" data-id="${esc(g.id)}">${t('play')}</button>
             <button class="btn ${g.needsUpdate ? 'primary' : 'ghost'} wide" data-act="update" data-id="${esc(g.id)}">${g.needsUpdate ? t('installUpdate') : t('checkUpdates')}</button>
             <button class="btn ghost" data-act="folder" data-id="${esc(g.id)}">${t('openFolder')}</button>
             <button class="btn danger" data-act="uninstall" data-id="${esc(g.id)}">${t('uninstall')}</button>`
          : `<button class="btn primary wide" data-act="install" data-id="${esc(g.id)}">${g.installUri ? t('install') : t('installIn', esc(p.name))}</button>`}
        <button class="btn ghost" data-act="favorite" data-id="${esc(g.id)}">${g.favorite ? t('isFavorite') : t('favorite')}</button>
        <button class="btn ghost" data-act="hide" data-id="${esc(g.id)}">${t('hide')}</button>
        ${g.platform === 'minecraft' ? '' : `<button class="btn ghost wide" data-act="store" data-id="${esc(g.id)}">${t('openStorePage')}</button>`}
      </div>
      <dl class="facts">
        <dt>${t('lastPlayed')}</dt><dd>${fmtAgo(g.lastPlayed)}</dd>
        ${g.platform === 'minecraft' ? `<dt>${t('mcVersionLoader')}</dt><dd>${esc(g.mcVersion)} · ${esc(g.mcLoader)}</dd>` : ''}
        ${play ? `<dt>${t('playtime')}</dt><dd>${play}</dd>` : ''}
        ${g.installed ? `<dt>${t('size')}</dt><dd id="drawer-size">${fmtSize(g.sizeBytes)}</dd>` : ''}
        ${g.installPath ? `<dt>${t('location')}</dt><dd>${esc(g.installPath)}</dd>` : ''}
        <dt>${t('id')}</dt><dd>${esc(g.key)}</dd>
      </dl>
    </div>`;
  d.classList.add('open');
  d.setAttribute('aria-hidden', 'false');
  if (g.installed && !g.sizeBytes) {
    call('size', g.id).then((s) => { g.sizeBytes = s; const el = $('#drawer-size'); if (el) el.textContent = fmtSize(s); }).catch(() => {});
  }
}

// ---------- Aktionen ----------
async function act(name, el) {
  const id = el.dataset.id;
  const g = state.games.find((x) => x.id === id);
  try {
    switch (name) {
      case 'launch': {
        if (g.platform === 'minecraft') toast(t('launching', g.title));
        const r = await call('launch', id);
        toast(r && r.mc ? r.mc : r && r.demo ? t('demoWould', r.uri) : t('launching', g.title));
        g.lastPlayed = Date.now();
        render();
        break;
      }
      case 'install': {
        const r = await call('install', id);
        toast(r && r.demo ? t('demoWould', r.uri) : t('installStarted', g.title, PLATFORMS[g.platform].name));
        break;
      }
      case 'update': {
        const r = await call('update', id);
        toast(r && r.demo ? t('demoWould', r.uri) : r.how);
        break;
      }
      case 'uninstall': {
        const r = await call('uninstall', id);
        if (r && !r.cancelled) toast(r.demo ? t('demoWould', r.uri) : t('uninstallOpened', PLATFORMS[g.platform].name));
        break;
      }
      case 'folder': await call('openFolder', id); break;
      case 'store': await call('openStore', id); break;
      case 'setLang': {
        const lang = el.dataset.lang;
        state.settings = await call('setSettings', { lang });
        applyLang(lang);
        render();
        break;
      }
      case 'favorite': g.favorite = await call('toggleFavorite', id); render(); break;
      case 'hide':
        g.hidden = await call('toggleHidden', id);
        if (g.hidden) { state.selected = null; $('#drawer').classList.remove('open'); toast(t('hiddenToast', g.title)); }
        render();
        break;
      case 'toggleHidden': toggleHidden(); break;
      case 'mcManage': state.selected = null; $('#drawer').classList.remove('open'); window.MC.active = g.key; window.MC.tab = 'profiles'; state.view = 'minecraft'; render(); break;
      case 'diagnose': state.diag = await call('diagnose'); render(); break;
      case 'copyDiag': await navigator.clipboard.writeText(state.diag || ''); toast(t('lineCopied')); break;
      case 'close': state.selected = null; $('#drawer').classList.remove('open'); break;
      case 'steamLogin': state.accounts = await call('steamLogin'); toast(t('signedInX', 'Steam')); await loadAll(); break;
      case 'epicLogin': state.accounts = await call('epicLogin'); toast(t('signedInX', 'Epic Games')); await loadAll(); break;
      case 'eaLogin': state.accounts = await call('eaLogin'); toast(t('signedInX', 'EA')); await loadAll(); break;
      case 'ubisoftLogin': state.accounts = await call('ubisoftLogin'); toast(t('signedInX', 'Ubisoft')); await loadAll(); break;
      case 'gogLogin': state.accounts = await call('gogLogin'); toast(t('signedInX', 'GOG')); await loadAll(); break;
      case 'steamManual':
        state.accounts = await call('steamManual', $('#steam-profile').value, $('#steam-key-new').value);
        toast(t('steamConnected'));
        await loadAll();
        break;
      case 'copySnippet': await navigator.clipboard.writeText(TOKEN_SNIPPET); toast(t('lineCopied')); break;
      case 'familyLogin': state.accounts = await call('familyLogin'); toast(t('familyConnected')); await loadAll(); break;
      case 'familyToken': state.accounts = await call('familyToken', $('#family-token').value); toast(t('familyConnected')); await loadAll(); break;
      case 'familyOff': state.accounts = await call('familyOff'); await loadAll(); break;
      case 'steamKey': state.accounts = await call('steamKey', $('#steam-key').value); toast(t('steamLoaded')); await loadAll(); break;
      case 'sync': state.accounts = await call('sync'); toast(t('synced')); await loadAll(); break;
      case 'logout': state.accounts = await call('logout', el.dataset.platform); await loadAll(); break;
      case 'saveSettings':
        state.settings = await call('setSettings', {
          steamPath: $('#set-steamPath').value.trim(),
          epicManifests: $('#set-epicManifests').value.trim(),
          hideUninstalled: $('#set-hideUninstalled').checked,
        });
        toast(t('savedRescan'));
        await loadAll();
        break;
    }
  } catch (e) {
    toast(e.message, true);
  }
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act],[data-view],[data-goto],[data-launcher],[data-shop],[data-url],[data-pick],[data-open]');
  if (!el) return;
  if (el.dataset.act) {
    e.stopPropagation();
    if (el.disabled) return;
    el.disabled = true;
    try { await act(el.dataset.act, el); } finally { el.disabled = false; }
    return;
  }
  if (el.dataset.view || el.dataset.goto) {
    state.view = el.dataset.view || el.dataset.goto;
    $('#content').scrollTop = 0;
    return render();
  }
  if (el.dataset.launcher) {
    const r = await call('openLauncher', el.dataset.launcher).catch((err) => toast(err.message, true));
    if (r && r.demo) toast(t('demoWould', r.uri));
    return;
  }
  if (el.dataset.shop) {
    await call('openShop', el.dataset.shop === 'any' ? null : el.dataset.shop).catch((err) => toast(err.message, true));
    return;
  }
  if (el.dataset.url) return call('openUrl', el.dataset.url);
  if (el.dataset.pick) {
    const p = await call('pickFolder');
    if (p) $(`#set-${el.dataset.pick}`).value = p;
    return;
  }
  if (el.dataset.open) { state.selected = el.dataset.open; renderDrawer(); }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { state.selected = null; $('#drawer').classList.remove('open'); }
  if (e.key === 'Enter' && e.target.dataset.open) { state.selected = e.target.dataset.open; renderDrawer(); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'f') { e.preventDefault(); $('#search').focus(); }
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'h') {
    e.preventDefault();
    toggleHidden();
  }
});

function toggleHidden() {
  state.showHidden = !state.showHidden;
  const n = state.games.filter(isHidden).length;
  $('#hidden-indicator').hidden = !state.showHidden;
  toast(state.showHidden ? t('hiddenShown', n) : t('hiddenHidden'));
  render();
}

// Fehlende Cover durch Platzhalter ersetzen (CSP erlaubt keine Inline-Handler)
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img.tagName !== 'IMG' || !img.dataset.fallback) return;
  if (img.dataset.alt) { const alt = img.dataset.alt; delete img.dataset.alt; img.src = alt; return; }
  const card = img.closest('[data-open]');
  const g = card && state.games.find((x) => x.id === card.dataset.open);
  const ph = document.createElement('div');
  ph.className = `placeholder ph-${g ? g.platform : 'steam'}`;
  if (img.closest('.cover')) ph.textContent = g ? g.title : '';
  img.replaceWith(ph);
}, true);

let searchTimer;
$('#search').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.query = e.target.value; render(); }, 120);
});
$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
$('#filter').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  state.filter = b.dataset.filter;
  document.querySelectorAll('#filter button').forEach((x) => x.classList.toggle('active', x === b));
  render();
});
$('#refresh').addEventListener('click', loadAll);
window.api.onLibraryChanged(() => { loadAll(); if (state.view === 'minecraft' && window.MC.load) window.MC.load(); });
window.api.onToast((msg) => toast(msg));

// Statische Texte in index.html übersetzen (data-i18n, data-i18n-placeholder, data-i18n-title)
function applyLang(lang) {
  setLang(lang);
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('.lang-quick button').forEach((b) => b.classList.toggle('active', b.dataset.lang === LANG));
}

applyLang('de');
loadAll();
