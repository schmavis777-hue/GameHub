// Cover für Spiele ohne eigenes Bild (EA, Ubisoft, GOG ohne Anmeldung …):
// GameHub sucht das Spiel im Steam-Shop und nimmt dessen Cover. Ergebnisse werden gespeichert.
const store = require('./store');

const CDN = 'https://cdn.cloudflare.steamstatic.com/steam/apps';

function normalize(title) {
  return String(title || '')
    .toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[™®©]/g, '')
    .replace(/\b(standard|deluxe|gold|ultimate|complete|definitive|goty|game of the year|digital|edition|pc)\b/g, ' ')
    .replace(/tom clancy'?s/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function similarity(a, b) {
  const A = new Set(normalize(a).split(' ').filter(Boolean));
  const B = new Set(normalize(b).split(' ').filter(Boolean));
  if (!A.size || !B.size) return 0;
  // Zahlen müssen exakt passen (Far Cry 5 ≠ Far Cry 6, FC 24 ≠ FC 25)
  const nums = (S) => [...S].filter((w) => /^\d+$/.test(w)).sort().join(',');
  if (nums(A) !== nums(B)) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / Math.max(A.size, B.size);
}

async function findSteamApp(title) {
  const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(normalize(title))}&l=german&cc=CH`;
  const r = await fetch(url);
  if (!r.ok) return null;
  const items = ((await r.json()).items || []).filter((i) => i.type === 'app');
  let best = null;
  let bestScore = 0;
  for (const it of items) {
    const sc = similarity(title, it.name);
    if (sc > bestScore) { best = it; bestScore = sc; }
  }
  return bestScore >= 0.6 ? best.id : null;
}

function coverFor(appid) {
  return {
    cover: `${CDN}/${appid}/library_600x900.jpg`,
    coverAlt: `${CDN}/${appid}/header.jpg`,
    hero: `${CDN}/${appid}/library_hero.jpg`,
  };
}

// Fügt vorhandene Treffer sofort ein, sucht fehlende im Hintergrund und meldet sich über onDone
function applyCovers(games, onDone) {
  const cache = store.load().covers || {};
  const missing = [];
  for (const g of games) {
    if (g.cover || g.platform === 'steam') continue;
    const key = normalize(g.title);
    if (!key) continue;
    if (key in cache) {
      if (cache[key]) Object.assign(g, coverFor(cache[key]));
    } else missing.push(key);
  }
  const todo = [...new Set(missing)].slice(0, 40);
  if (!todo.length) return;
  (async () => {
    const found = {};
    for (const key of todo) {
      try { found[key] = await findSteamApp(key); } catch { continue; }
      await new Promise((res) => setTimeout(res, 250)); // Steam nicht überlasten
    }
    store.update((d) => { d.covers = { ...(d.covers || {}), ...found }; });
    if (Object.values(found).some(Boolean)) onDone();
  })();
}

module.exports = { applyCovers, normalize, similarity };
