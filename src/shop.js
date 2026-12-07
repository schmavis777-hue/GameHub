// Shop-Fenster: die echten Shops von Steam, Epic, GOG, EA und Ubisoft in Tabs.
// Jeder Shop nutzt dieselbe Sitzung wie die GameHub-Anmeldung, damit Käufe danach
// automatisch in der Bibliothek landen (Sync nach erkanntem Kaufabschluss).
const { BrowserWindow, WebContentsView, ipcMain, shell } = require('electron');
const path = require('path');

const TOOLBAR_HEIGHT = 52;

const SHOPS = {
  steam: {
    name: 'Steam', partition: 'persist:steam-store',
    home: { de: 'https://store.steampowered.com/?l=german', en: 'https://store.steampowered.com/?l=english' },
    domains: /(^|\.)(steampowered|steamcommunity|steamstatic)\.com$/,
  },
  epic: {
    name: 'Epic Games', partition: 'persist:epic-login',
    home: { de: 'https://store.epicgames.com/de/', en: 'https://store.epicgames.com/en-US/' },
    domains: /(^|\.)(epicgames|unrealengine)\.com$/,
  },
  gog: {
    name: 'GOG', partition: 'persist:gog',
    home: { de: 'https://www.gog.com/de', en: 'https://www.gog.com/en' },
    domains: /(^|\.)gog\.com$/,
  },
  ea: {
    name: 'EA', partition: 'persist:ea',
    home: { de: 'https://www.ea.com/de/games', en: 'https://www.ea.com/games' },
    domains: /(^|\.)ea\.com$/,
  },
  ubisoft: {
    name: 'Ubisoft', partition: 'persist:ubisoft',
    home: { de: 'https://store.ubisoft.com/de/home', en: 'https://store.ubisoft.com/us/home' },
    domains: /(^|\.)(ubisoft|ubi)\.com$/,
  },
};

// Kaufabschluss erkennen: Kasse besucht und danach Bestätigung/Beleg oder Kasse verlassen
const CHECKOUT = /checkout|\/cart|purchase|payment|\/order|transaction/i;
const DONE = /receipt|success|thank|confirmation|order[-_]?complete|purchase[-_]?complete|approved|finali[sz]ed/i;

let win = null;
let views = {};
let current = null;
let lang = 'de';
let onPurchase = () => {};
const checkout = {};   // Plattform -> Kasse betreten?
const syncTimers = {};

function viewBounds() {
  const [w, h] = win.getContentSize();
  return { x: 0, y: TOOLBAR_HEIGHT, width: w, height: Math.max(0, h - TOOLBAR_HEIGHT) };
}

function sendState() {
  if (!win || win.isDestroyed() || !current) return;
  const wc = views[current].webContents;
  win.webContents.send('shop:state', {
    platform: current,
    url: wc.getURL(),
    title: wc.getTitle(),
    canGoBack: wc.navigationHistory ? wc.navigationHistory.canGoBack() : wc.canGoBack(),
    canGoForward: wc.navigationHistory ? wc.navigationHistory.canGoForward() : wc.canGoForward(),
    loading: wc.isLoading(),
  });
}

function status(msg) {
  if (win && !win.isDestroyed()) win.webContents.send('shop:status', msg);
}

function scheduleSync(platform, reason) {
  clearTimeout(syncTimers[platform]);
  syncTimers[platform] = setTimeout(async () => {
    checkout[platform] = false;
    status({ kind: 'syncing', platform, reason });
    try {
      const res = await onPurchase(platform);
      status({ kind: 'synced', platform, ...res });
    } catch (e) {
      status({ kind: 'error', platform, message: e.message });
    }
  }, 4000);
}

function watchPurchases(platform, wc) {
  const check = (url) => {
    if (!/^https:/.test(url)) return;
    if (CHECKOUT.test(url)) checkout[platform] = true;
    if (checkout[platform] && (DONE.test(url) || !CHECKOUT.test(url))) scheduleSync(platform, 'purchase');
    sendState();
  };
  wc.on('did-navigate', (_e, url) => check(url));
  wc.on('did-navigate-in-page', (_e, url) => check(url));
  wc.on('did-start-loading', sendState);
  wc.on('did-stop-loading', sendState);
  wc.on('page-title-updated', sendState);
}

function createView(platform) {
  const shop = SHOPS[platform];
  const view = new WebContentsView({
    webPreferences: { partition: shop.partition, sandbox: true, contextIsolation: true },
  });
  const wc = view.webContents;

  // Links zu Launchern (steam://, com.epicgames.launcher:// …) an Windows weitergeben
  wc.on('will-navigate', (e, url) => {
    if (!/^https?:/.test(url)) { e.preventDefault(); shell.openExternal(url).catch(() => {}); }
  });
  // Neue Fenster: im selben Shop bleiben, Zahlungsanbieter (PayPal …) als Popup mit derselben Sitzung
  wc.setWindowOpenHandler(({ url }) => {
    if (!/^https?:/.test(url)) { shell.openExternal(url).catch(() => {}); return { action: 'deny' }; }
    try {
      if (shop.domains.test(new URL(url).hostname)) { wc.loadURL(url); return { action: 'deny' }; }
    } catch { /* ungültige URL */ }
    return { action: 'allow', overrideBrowserWindowOptions: { parent: win, autoHideMenuBar: true, width: 600, height: 760 } };
  });
  watchPurchases(platform, wc);
  wc.loadURL(shop.home[lang] || shop.home.de);
  return view;
}

function show(platform, url) {
  if (!SHOPS[platform]) platform = 'steam';
  if (!views[platform]) {
    views[platform] = createView(platform);
    win.contentView.addChildView(views[platform]);
  }
  for (const [k, v] of Object.entries(views)) v.setVisible(k === platform);
  current = platform;
  views[platform].setBounds(viewBounds());
  if (url) views[platform].webContents.loadURL(url);
  views[platform].webContents.focus();
  sendState();
}

function open(platform, url, options = {}) {
  lang = options.lang || lang;
  onPurchase = options.onPurchase || onPurchase;
  if (win && !win.isDestroyed()) {
    show(platform || current || 'steam', url);
    if (win.isMinimized()) win.restore();
    win.focus();
    return;
  }
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 900, minHeight: 600,
    backgroundColor: '#0d0f14', autoHideMenuBar: true, title: 'GameHub Shop',
    icon: path.join(__dirname, '..', 'renderer', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'shop-preload.js'), contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'shop.html'), { query: { lang } });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.once('did-finish-load', () => show(platform || 'steam', url));
  win.on('resize', () => { if (current && views[current]) views[current].setBounds(viewBounds()); });
  win.on('closed', () => {
    // Beim Schliessen: angefangene Käufe noch synchronisieren
    for (const [k, inCheckout] of Object.entries(checkout)) {
      if (inCheckout) { checkout[k] = false; onPurchase(k).catch(() => {}); }
    }
    win = null;
    views = {};
    current = null;
  });
}

ipcMain.on('shop:switch', (_e, platform) => win && show(platform));
ipcMain.on('shop:nav', (_e, action) => {
  if (!win || !current) return;
  const wc = views[current].webContents;
  const h = wc.navigationHistory;
  if (action === 'back') (h ? h.goBack() : wc.goBack());
  if (action === 'forward') (h ? h.goForward() : wc.goForward());
  if (action === 'reload') wc.reload();
  if (action === 'home') wc.loadURL(SHOPS[current].home[lang] || SHOPS[current].home.de);
  if (action === 'external') shell.openExternal(wc.getURL()).catch(() => {});
});
ipcMain.on('shop:sync', () => { if (current) scheduleSync(current, 'manual'); });

module.exports = { open, SHOPS };
