// Zweisprachige Werbeseite: Deutsch steht im HTML (funktioniert auch ohne JavaScript),
// Englisch kommt aus diesem Wörterbuch. Wahl: ?lang=en|de, gespeicherte Wahl, sonst Browsersprache.
(function () {
  const EN = {
    pageTitle: 'GameHub – all your games on one shelf, on PC and on your phone',
    pageDescription: 'GameHub shows your games from Steam, Epic Games, GOG, EA app and Ubisoft Connect in one library – with a built-in Minecraft launcher. Launch, install, update and shop, free and open source for Windows. Now on Android too.',
    skip: 'Skip to content',
    home: 'GameHub home',
    navLabel: 'Site navigation',
    langLabel: 'Language',
    navFeatures: 'Features',
    navMinecraft: 'Minecraft',
    navAndroid: 'Android',
    navLaunchers: 'Launchers',
    navInstall: 'Get started',
    heroLine1: 'Six launchers.',
    heroLine2: 'One shelf.',
    heroLead: 'GameHub pulls your games from Steam, Epic Games, GOG, the EA app and Ubisoft Connect into one library, with Minecraft, mods and profiles included. You launch, install and update everything from one place. And now on your phone too: GameHub for Android finds your mobile games by itself.',
    ctaAndroid: 'Download for Android',
    ctaAndroidSub: 'APK, Android 8 or newer',
    ctaDownload: 'Download for Windows',
    ctaSub: 'Free, Windows 10 and 11',
    ctaSource: 'View the source on GitHub',
    featTitle: 'What GameHub does for you',
    feat1Title: 'One library instead of five windows',
    feat1P1: 'GameHub finds your installed games on its own, even without signing in. Connect your accounts and the games you own but haven’t installed show up too.',
    feat1P2: 'The library is sorted by launcher. At the top you’ll find what you played last and every game with an update waiting.',
    shotLabel: 'Simplified view of the GameHub library',
    shotAll: 'All games',
    shotSearch: 'Search games …',
    feat2Title: 'Launch, install, update',
    feat2P: 'Every button sends the command to the right launcher. Copy protection, cloud saves and downloads stay where they belong.',
    feat3Title: 'Shop without detours',
    feat3P: 'The store window shows all five stores in tabs. Once you buy a game, it lands in your library automatically.',
    feat4Title: 'Steam family and hidden games',
    feat4P: 'Games shared by your Steam family get their own badge. What you’ve hidden in Steam stays hidden here too, until you press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>H</kbd>.',
    feat5Title: 'A cover for every game',
    feat5P: 'Where a launcher doesn’t provide artwork, GameHub finds the right cover itself. The app speaks English and German.',
    mcTitle: 'Minecraft comes included',
    mcLead: 'GameHub includes the Schmavis launcher for Minecraft: Java Edition. Your profiles sit next to all your other games in the library, and one click starts them.',
    mc1: '<strong>A profile for every style.</strong> Vanilla, Fabric, Quilt, Forge and NeoForge, each with its own game folder.',
    mc2: '<strong>No setup.</strong> GameHub downloads the right Java version, Minecraft and every file on first launch by itself.',
    mc3: '<strong>Mods in one click.</strong> Mods, shaders, resource packs and modpacks from Modrinth, with required dependencies installed automatically.',
    mc4: '<strong>Your account, your skin.</strong> Sign in with Microsoft in your browser, upload skins directly, and play singleplayer offline too.',
    mcNote: 'Already using Schmavis Client? GameHub picks up your profiles and your sign-in automatically.',
    phoneLabel: 'Simplified view of GameHub for Android',
    phCount: '12 games',
    phAll: 'All',
    phFav: 'Favorites',
    phGame: 'Copperwood',
    phYesterday: 'Yesterday',
    phPlay: '▶ Play',
    droidKicker: 'New',
    droidTitle: 'Your shelf now fits in your pocket',
    droidLead: 'GameHub for Android looks just like the PC app and gathers every game on your phone in one place, whether it came from Google Play, the Galaxy Store or somewhere else.',
    droid1: '<strong>Finds your games itself.</strong> GameHub recognises games by their Android category and by their engine, such as Unity, Unreal or Godot. Missing one? Add it with +.',
    droid2: '<strong>Knows what they are about.</strong> Every game gets a short description from Google Play, plus its version, engine and the date of its last update.',
    droid3: '<strong>Play and update.</strong> One tap starts the game. “Update” opens it in the store it came from, where you install the update.',
    droid4: '<strong>Continue playing and favorites.</strong> The games you started last sit at the top, and the star marks your favorites.',
    ctaAndroid2: 'Download the APK',
    ctaAndroidSub2: 'Free, no ads, Android 8+',
    droidNote: 'To install it, open the APK on your phone and confirm “Allow from this source”. New versions simply install over the old one.',
    cProfiles: 'Your profiles',
    cMicrosoft: 'With Microsoft account',
    cYesOffline: 'Yes, even offline',
    cAuto: 'Automatic',
    cModrinth: 'Mods via Modrinth',
    storesTitle: 'What works with which launcher',
    storesLead: 'Straight answers: Steam, Epic and GOG are the most reliable. EA and Ubisoft offer no official interface for libraries, so signing in to them can stop working for a while. Installed games are always detected.',
    thLauncher: 'Launcher',
    thInstalled: 'Installed games',
    thLibrary: 'Full library',
    thLaunch: 'Launch',
    thInstall: 'Install',
    thUpdates: 'Updates',
    cYes: 'Yes',
    cApiKey: 'With API key',
    cDetects: 'Detects updates',
    cSignIn: 'With sign-in',
    cYesNoGalaxy: 'Yes, even without Galaxy',
    cViaGalaxy: 'Via GOG Galaxy',
    cUnofficial: 'Unofficial',
    cViaEa: 'Via the EA app',
    cOnLaunch: 'On launch',
    stepsTitle: 'Ready in three steps',
    step1Title: 'Download',
    step1P: 'Get the installer or the portable version, which needs no installation, from GitHub.',
    step2Title: 'Open',
    step2P: 'GameHub finds the installed games of every launcher right away, with no setup.',
    step3Title: 'Connect accounts',
    step3P: 'Under “Accounts” you sign in to your launchers, so the games you haven’t installed show up as well.',
    ctaDownload2: 'Download GameHub',
    fineTitle: 'Good to know',
    fine1: '<strong>You still need the launchers.</strong> GameHub doesn’t replace them, it controls them. Steam, the EA app and the others must be installed for games to start.',
    fine2: '<strong>Your data stays with you.</strong> GameHub stores sign-ins and keys encrypted on your PC. You pay directly in each store, and GameHub never sees payment details. The Android app only needs internet for game descriptions.',
    fine3: '<strong>Open source.</strong> Every line is on GitHub. You can read what GameHub does and build the app yourself.',
    footNote: 'GameHub is a private open-source project under the MIT license and is not affiliated with Valve, Epic Games, GOG, Electronic Arts, Ubisoft, Mojang, Microsoft, Google or Samsung. Android and Google Play are trademarks of Google LLC. Minecraft is a trademark of Mojang Synergies AB. All trademarks belong to their owners.',
    footReleases: 'All versions',
    footIssues: 'Report a bug',
  };
  const SPINES_EN = ['Starfaring', 'Copperwood', 'Night Train', 'Iron Crown', 'Mountain Watch', 'Desert Radio', 'Deep Sea 9', 'Glass Tower', 'Mossland', 'Shadow Post', 'Lanterns', 'Red Signal', 'Radio Silence', 'Bridgeworks', 'Blue Hour', 'Comet Chase', 'Cube World', 'Ore Vein'];

  const DE = {};
  const meta = (name) => document.querySelector(`meta[name="${name}"], meta[property="${name}"]`);

  function remember() {
    DE.pageTitle = document.title;
    DE.pageDescription = meta('description').content;
    document.querySelectorAll('[data-i18n]').forEach((el) => { DE[el.dataset.i18n] = el.textContent; });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { DE[el.dataset.i18nHtml] = el.innerHTML; });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => { DE[el.dataset.i18nAria] = el.getAttribute('aria-label'); });
    DE.spines = [...document.querySelectorAll('[data-spine]')].map((el) => el.textContent);
  }

  function apply(lang) {
    const dict = lang === 'en' ? EN : DE;
    const t = (k) => (dict[k] != null ? dict[k] : DE[k]);
    document.documentElement.lang = lang;
    document.title = t('pageTitle');
    meta('description').content = t('pageDescription');
    meta('og:title').content = t('pageTitle');
    meta('og:description').content = t('pageDescription');
    meta('og:locale').content = lang === 'en' ? 'en_US' : 'de_CH';
    meta('og:image').content = `https://gamehublauncher.netlify.app/og-image${lang === 'en' ? '-en' : ''}.png`;
    meta('og:image:alt').content = lang === 'en' ? 'GameHub – Six launchers. One shelf.' : 'GameHub – Sechs Launcher. Ein Regal.';
    meta('og:url').content = `https://gamehublauncher.netlify.app/${lang === 'en' ? '?lang=en' : ''}`;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    const spines = lang === 'en' ? SPINES_EN : DE.spines;
    document.querySelectorAll('[data-spine]').forEach((el, i) => { el.textContent = spines[i] || el.textContent; });
    document.querySelectorAll('.lang [data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  }

  function initialLang() {
    const fromUrl = new URLSearchParams(location.search).get('lang');
    if (fromUrl === 'en' || fromUrl === 'de') return fromUrl;
    try {
      const saved = localStorage.getItem('gamehub-lang');
      if (saved === 'en' || saved === 'de') return saved;
    } catch { /* Speicher nicht verfügbar */ }
    return (navigator.languages || [navigator.language || 'de']).some((l) => /^de\b/i.test(l)) ? 'de' : 'en';
  }

  remember();
  apply(initialLang());

  document.addEventListener('click', (e) => {
    const b = e.target.closest('.lang [data-lang]');
    if (!b) return;
    apply(b.dataset.lang);
    try { localStorage.setItem('gamehub-lang', b.dataset.lang); } catch { /* egal */ }
    const url = new URL(location.href);
    url.searchParams.set('lang', b.dataset.lang);
    history.replaceState(null, '', url);
  });
})();
