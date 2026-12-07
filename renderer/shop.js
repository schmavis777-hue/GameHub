const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'de';
const T = {
  de: {
    sync: 'Käufe übernehmen', back: 'Zurück', forward: 'Vor', reload: 'Neu laden', home: 'Shop-Startseite', external: 'Im Browser öffnen',
    syncing: (p) => `Bibliothek wird aktualisiert (${p}) …`,
    synced: (n, p) => (n > 0 ? `✓ ${n} neue${n === 1 ? 's Spiel' : ' Spiele'} von ${p} in der Bibliothek` : `✓ ${p}-Bibliothek ist aktuell`),
    needAccount: (p) => `${p}-Konto unter „Konten“ verbinden, damit Käufe erscheinen`,
    error: (m) => `Fehler: ${m}`,
    hint: 'Gekaufte Spiele erscheinen automatisch in der Bibliothek.',
  },
  en: {
    sync: 'Import purchases', back: 'Back', forward: 'Forward', reload: 'Reload', home: 'Store home', external: 'Open in browser',
    syncing: (p) => `Updating library (${p}) …`,
    synced: (n, p) => (n > 0 ? `✓ ${n} new game${n === 1 ? '' : 's'} from ${p} added` : `✓ ${p} library is up to date`),
    needAccount: (p) => `Connect your ${p} account under “Accounts” so purchases appear`,
    error: (m) => `Error: ${m}`,
    hint: 'Purchased games are added to your library automatically.',
  },
}[lang];
const NAMES = { steam: 'Steam', epic: 'Epic Games', gog: 'GOG', ea: 'EA', ubisoft: 'Ubisoft' };

const $ = (s) => document.querySelector(s);
$('#sync').textContent = T.sync;
for (const k of ['back', 'forward', 'reload', 'home', 'external']) $(`#${k}`).title = T[k];
$('#status').textContent = T.hint;

document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-shop]');
  if (tab) return window.shop.switchTo(tab.dataset.shop);
  const nav = e.target.closest('[data-nav]');
  if (nav && !nav.disabled) return window.shop.nav(nav.dataset.nav);
  if (e.target.closest('#sync')) window.shop.sync();
});

window.shop.onState((s) => {
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.shop === s.platform));
  $('#back').disabled = !s.canGoBack;
  $('#forward').disabled = !s.canGoForward;
  const url = $('#url');
  url.textContent = s.url;
  url.title = s.title || s.url;
  url.classList.toggle('loading', s.loading);
  $('#reload').textContent = s.loading ? '✕' : '↻';
});

window.shop.onStatus((s) => {
  const el = $('#status');
  const p = NAMES[s.platform] || s.platform;
  el.className = 'shop-status';
  if (s.kind === 'syncing') el.textContent = T.syncing(p);
  else if (s.kind === 'synced' && s.needAccount) { el.textContent = T.needAccount(p); el.classList.add('err'); }
  else if (s.kind === 'synced') { el.textContent = T.synced(s.added || 0, p); el.classList.add('ok'); }
  else if (s.kind === 'error') { el.textContent = T.error(s.message); el.classList.add('err'); }
  el.title = el.textContent;
});
