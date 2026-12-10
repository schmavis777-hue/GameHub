// Ladebildschirm: zeigt, welche Launcher schon durchsucht sind.
// Der Hauptprozess meldet den Fortschritt über window.splash (splash-preload.js).
const LANG = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'de';
document.documentElement.lang = LANG;

const LAUNCHERS = [
  { key: 'steam', name: 'Steam', color: 'var(--steam)', h: 78 },
  { key: 'epic', name: 'Epic Games', color: 'var(--epic)', h: 64 },
  { key: 'gog', name: 'GOG', color: 'var(--gog)', h: 86 },
  { key: 'ea', name: 'EA app', color: 'var(--ea)', h: 70 },
  { key: 'ubisoft', name: 'Ubisoft Connect', color: 'var(--ubisoft)', h: 82 },
  { key: 'minecraft', name: 'Minecraft', color: 'var(--minecraft)', h: 60 },
];
const TEXT = {
  de: { start: 'GameHub startet …', scan: (n) => `${n} wird durchsucht …`, covers: 'Cover werden geladen …', ready: 'Bibliothek bereit' },
  en: { start: 'Starting GameHub …', scan: (n) => `Scanning ${n} …`, covers: 'Loading covers …', ready: 'Library ready' },
}[LANG];

const shelf = document.getElementById('shelf');
const bar = document.getElementById('bar');
const statusEl = document.getElementById('status');
const spines = new Map();

// Buchrücken nacheinander ins Regal fallen lassen
LAUNCHERS.forEach((l, i) => {
  const s = document.createElement('div');
  s.className = 'spine scanning';
  s.style.setProperty('--c', l.color);
  s.style.height = `${l.h}px`;
  s.style.animationDelay = `${0.45 + i * 0.09}s, ${0.45 + i * 0.09}s`;
  s.title = l.name;
  shelf.appendChild(s);
  spines.set(l.key, s);
});

let shownText = '';
function setStatus(text) {
  if (text === shownText) return;
  shownText = text;
  statusEl.classList.add('swap');
  setTimeout(() => { statusEl.textContent = text; statusEl.classList.remove('swap'); }, 160);
}
setStatus(TEXT.start);

// Fertige Launcher kommen in eine Warteschlange, damit sie schön nacheinander aufleuchten
const done = new Set();
const queue = [];
let busy = false;
function pump() {
  if (busy || !queue.length) return;
  busy = true;
  const key = queue.shift();
  const s = spines.get(key);
  if (s) {
    s.classList.remove('scanning');
    s.classList.add('done', 'bump');
    setTimeout(() => s.classList.remove('bump'), 260);
  }
  bar.style.width = `${8 + (done.size / LAUNCHERS.length) * 88}%`;
  const next = LAUNCHERS.find((l) => !done.has(l.key) && !queue.includes(l.key));
  setStatus(next ? TEXT.scan(next.name) : TEXT.covers);
  setTimeout(() => { busy = false; pump(); }, 150);
}
function markDone(key) {
  if (done.has(key) || !spines.has(key)) return;
  done.add(key);
  queue.push(key);
  pump();
}

// Kurz nach dem Start schon den ersten Launcher als "wird durchsucht" anzeigen
setTimeout(() => { if (!done.size) setStatus(TEXT.scan(LAUNCHERS[0].name)); }, 700);

function finish() {
  LAUNCHERS.forEach((l) => markDone(l.key));
  const wait = () => {
    if (busy || queue.length) return setTimeout(wait, 60);
    bar.style.width = '100%';
    setStatus(TEXT.ready);
    setTimeout(() => {
      const card = document.getElementById('card');
      card.addEventListener('animationend', () => window.splash && window.splash.finished(), { once: true });
      card.classList.add('out');
    }, 260);
  };
  wait();
}

if (window.splash) {
  window.splash.onInfo((info) => { document.getElementById('version').textContent = info.version ? `v${info.version}` : ''; });
  window.splash.onProgress((key) => markDone(key));
  window.splash.onDone(() => finish());
}
