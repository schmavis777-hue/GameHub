// Minecraft-Bereich (Schmavis) in GameHub: Übersicht, Entdecken (Modrinth), Profile, Skins, Konto.
// Nutzt die Helfer aus app.js (call, t, esc, toast, state, render) und erweitert die Übersetzungen.
(function () {
  Object.assign(I18N.de, {
    mcSub: 'Minecraft-Launcher', mcOverview: 'Übersicht', mcDiscover: 'Entdecken', mcProfiles: 'Profile', mcSkins: 'Skins', mcAccount: 'Konto',
    mcHeroTitle1: 'Dein Spiel.', mcHeroTitle2: 'Deine Regeln.', mcHeroText: 'Starte direkt in dein nächstes Abenteuer.',
    mcPlay: '▶ Spielen', mcPlayOffline: 'Offline spielen', mcRunning: 'Läuft …', mcPreparing: 'Wird vorbereitet …',
    mcCreateProfile: 'Profil erstellen', mcFirstProfile: 'Erstes Profil erstellen', mcYourProfiles: 'Deine Profile', mcShowAll: 'Alle anzeigen',
    mcNoProfiles: 'Noch keine Profile', mcNoProfilesText: 'Erstelle ein Profil oder importiere einen vorhandenen .minecraft-Ordner.',
    mcQuick: 'Schnellzugriff', mcOnModrinth: 'Auf Modrinth entdecken',
    kind_mod: 'Mods', kind_shader: 'Shader', kind_resourcepack: 'Resourcepacks', kind_datapack: 'Datapacks', kind_modpack: 'Modpacks',
    mcSearchPlaceholder: 'Suche nach Mods, Shadern, Packs …', mcSearch: 'Suchen', mcTarget: 'Zielprofil', mcNoProfileSelected: 'Erstelle zuerst ein Profil, damit Inhalte passend zu Version und Loader gesucht werden.',
    mcSearching: 'Suche läuft …', mcNothingYet: 'Wähle eine Kategorie und gib einen Suchbegriff ein – oder drücke einfach Suchen für die beliebtesten Inhalte.',
    mcNoResults: 'Keine Treffer für dieses Profil.', mcClientRequired: 'Client erforderlich', mcClientOptional: 'Client optional', mcClientNone: 'Nur Server',
    mcBy: (a) => `von ${a}`, mcDownloads: 'Downloads', mcVersion: 'Version', mcDeps: (n) => (n ? `${n} erforderliche Abhängigkeit(en) werden automatisch mitinstalliert.` : 'Keine Pflicht-Abhängigkeiten.'),
    mcInstall: 'Herunterladen & installieren', mcInstalling: 'Wird installiert …', mcNoVersions: 'Keine passende Version für dieses Profil.',
    mcRepairLoader: 'Loader reparieren', mcOpenFolder: 'Ordner', mcDelete: 'Löschen', mcImported: 'Importiert',
    mcDeleteTitle: (n) => `«${n}» löschen?`, mcDeleteText: (v, l) => `Das Profil wird aus GameHub entfernt (${v} · ${l}).`,
    mcDeleteFiles: 'Spielordner mit Welten, Mods und Einstellungen ebenfalls löschen', mcDeleteWarn: 'Achtung: Alle Welten in diesem Profil gehen dabei endgültig verloren.',
    mcDeleteImported: 'Dieser Ordner wurde importiert und bleibt auf jeden Fall erhalten:', cancel: 'Abbrechen',
    mcNewProfile: 'Neues Profil', mcProfileName: 'Profilname', mcMcVersion: 'Minecraft-Version', mcLoader: 'Modloader', mcLoaderVersion: 'Loader-Version',
    mcNewDir: 'Neuer Ordner', mcExistingDir: 'Vorhandenen importieren', mcGameDir: 'Spielordner', mcGameDirPlaceholder: 'Pfad zum .minecraft-Ordner', mcCreate: 'Erstellen',
    mcLoading: 'Wird geladen …',
    mcSkinNeedLogin: 'Microsoft-Anmeldung erforderlich', mcSkinNeedLoginText: 'Melde dich mit deinem Microsoft-Konto an, dann kannst du deinen Skin direkt auf dein Minecraft-Profil hochladen.',
    mcToAccount: 'Zur Anmeldung', mcCurrentSkin: 'Aktueller Skin', mcLoadSkin: 'Skin laden', mcNewSkin: 'Neuen Skin hochladen',
    mcSkinHint: 'PNG, 64 × 64 Pixel, höchstens 2 MB.', mcChooseFile: 'PNG-Datei wählen', mcModel: 'Spielermodell', mcApplySkin: 'Skin übertragen',
    mcSkinOfficial: 'Der Upload läuft über die offizielle Minecraft-Profil-API.', mcPngOnly: 'Bitte eine PNG-Datei auswählen.', mcTooBig: 'Die Skin-Datei darf höchstens 2 MB gross sein.',
    mcMicrosoft: 'Microsoft-Konto', mcSignedInAs: (n) => `Angemeldet als ${n}`, mcSignIn: 'Mit Microsoft anmelden', mcSignOut: 'Abmelden', mcOtherAccount: 'Anderes Konto',
    mcSignInText: 'Die Anmeldung öffnet sich in deinem normalen Browser. GameHub sieht dein Passwort nie und bleibt angemeldet, bis du dich abmeldest.',
    mcSignInWait: 'Anmeldung im Browser abschliessen …', mcSignedOut: 'Abgemeldet. Die gespeicherte Anmeldung wurde gelöscht.',
    mcOffline: 'Offline spielen', mcOfflineText: 'Einzelspieler ohne Microsoft-Konto. Das Profil muss vorher einmal online gestartet worden sein.',
    mcOfflineName: 'Spielername', mcSave: 'Speichern', mcSaved: 'Gespeichert',
    mcFiles: 'Dateien', mcFilesText: (d) => `Profile, Java und Spielordner liegen in ${d} – gemeinsam mit dem Schmavis Client.`,
    mcLocal: 'Lokales Profil', mcNotSignedIn: 'Nicht angemeldet', mcExited: 'Minecraft', mcCreated: 'Profil erstellt.',
    mcVanillaReady: 'Vanilla-Profil erstellt. Beim ersten Start werden Java, Minecraft, Bibliotheken und Assets automatisch geladen.',
  });
  Object.assign(I18N.en, {
    mcSub: 'Minecraft launcher', mcOverview: 'Overview', mcDiscover: 'Discover', mcProfiles: 'Profiles', mcSkins: 'Skins', mcAccount: 'Account',
    mcHeroTitle1: 'Your game.', mcHeroTitle2: 'Your rules.', mcHeroText: 'Jump straight into your next adventure.',
    mcPlay: '▶ Play', mcPlayOffline: 'Play offline', mcRunning: 'Running …', mcPreparing: 'Preparing …',
    mcCreateProfile: 'Create profile', mcFirstProfile: 'Create first profile', mcYourProfiles: 'Your profiles', mcShowAll: 'Show all',
    mcNoProfiles: 'No profiles yet', mcNoProfilesText: 'Create a profile or import an existing .minecraft folder.',
    mcQuick: 'Quick access', mcOnModrinth: 'Discover on Modrinth',
    kind_mod: 'Mods', kind_shader: 'Shaders', kind_resourcepack: 'Resource packs', kind_datapack: 'Data packs', kind_modpack: 'Modpacks',
    mcSearchPlaceholder: 'Search for mods, shaders, packs …', mcSearch: 'Search', mcTarget: 'Target profile', mcNoProfileSelected: 'Create a profile first so content matches its version and loader.',
    mcSearching: 'Searching …', mcNothingYet: 'Pick a category and enter a search term – or just press Search for the most popular content.',
    mcNoResults: 'No results for this profile.', mcClientRequired: 'Client required', mcClientOptional: 'Client optional', mcClientNone: 'Server only',
    mcBy: (a) => `by ${a}`, mcDownloads: 'downloads', mcVersion: 'Version', mcDeps: (n) => (n ? `${n} required dependenc${n === 1 ? 'y is' : 'ies are'} installed automatically.` : 'No required dependencies.'),
    mcInstall: 'Download & install', mcInstalling: 'Installing …', mcNoVersions: 'No matching version for this profile.',
    mcRepairLoader: 'Repair loader', mcOpenFolder: 'Folder', mcDelete: 'Delete', mcImported: 'Imported',
    mcDeleteTitle: (n) => `Delete “${n}”?`, mcDeleteText: (v, l) => `The profile will be removed from GameHub (${v} · ${l}).`,
    mcDeleteFiles: 'Also delete the game folder with worlds, mods and settings', mcDeleteWarn: 'Warning: all worlds in this profile will be lost for good.',
    mcDeleteImported: 'This folder was imported and will be kept in any case:', cancel: 'Cancel',
    mcNewProfile: 'New profile', mcProfileName: 'Profile name', mcMcVersion: 'Minecraft version', mcLoader: 'Mod loader', mcLoaderVersion: 'Loader version',
    mcNewDir: 'New folder', mcExistingDir: 'Import existing', mcGameDir: 'Game folder', mcGameDirPlaceholder: 'Path to the .minecraft folder', mcCreate: 'Create',
    mcLoading: 'Loading …',
    mcSkinNeedLogin: 'Microsoft sign-in required', mcSkinNeedLoginText: 'Sign in with your Microsoft account, then you can upload your skin straight to your Minecraft profile.',
    mcToAccount: 'Go to sign-in', mcCurrentSkin: 'Current skin', mcLoadSkin: 'Load skin', mcNewSkin: 'Upload a new skin',
    mcSkinHint: 'PNG, 64 × 64 pixels, 2 MB at most.', mcChooseFile: 'Choose PNG file', mcModel: 'Player model', mcApplySkin: 'Apply skin',
    mcSkinOfficial: 'The upload uses the official Minecraft profile API.', mcPngOnly: 'Please choose a PNG file.', mcTooBig: 'The skin file may be 2 MB at most.',
    mcMicrosoft: 'Microsoft account', mcSignedInAs: (n) => `Signed in as ${n}`, mcSignIn: 'Sign in with Microsoft', mcSignOut: 'Sign out', mcOtherAccount: 'Other account',
    mcSignInText: 'Sign-in opens in your normal browser. GameHub never sees your password and stays signed in until you sign out.',
    mcSignInWait: 'Finish signing in in your browser …', mcSignedOut: 'Signed out. The saved sign-in has been deleted.',
    mcOffline: 'Play offline', mcOfflineText: 'Singleplayer without a Microsoft account. The profile must have been started online once before.',
    mcOfflineName: 'Player name', mcSave: 'Save', mcSaved: 'Saved',
    mcFiles: 'Files', mcFilesText: (d) => `Profiles, Java and game folders live in ${d} – shared with Schmavis Client.`,
    mcLocal: 'Local profile', mcNotSignedIn: 'Not signed in', mcExited: 'Minecraft', mcCreated: 'Profile created.',
    mcVanillaReady: 'Vanilla profile created. Java, Minecraft, libraries and assets are downloaded automatically on first launch.',
  });

  const KINDS = ['mod', 'shader', 'resourcepack', 'datapack', 'modpack'];
  const LOADERS = ['vanilla', 'fabric', 'quilt', 'forge', 'neoforge'];
  const mcs = {
    tab: 'overview', data: null, active: null, progress: '', busy: false,
    query: '', kind: 'mod', results: null, searching: false,
    project: null, versions: null, chosenVersion: '',
    modal: null, versionsList: null, fabricVersions: null,
    del: null, skin: null, skinFile: null, skinPreview: '', skinVariant: 'CLASSIC',
  };
  window.MC = mcs;

  const mcApi = (fn, ...a) => window.api.mc[fn](...a).then((r) => { if (!r.ok) throw new Error(r.error); return r.data; });
  const fmtNum = (n) => new Intl.NumberFormat(t('locale'), { notation: 'compact' }).format(n || 0);
  const current = () => (mcs.data && (mcs.data.profiles.find((p) => p.id === mcs.active) || mcs.data.profiles[0])) || null;
  const rerender = () => { if (state.view === 'minecraft') render(); };

  async function load() {
    try {
      mcs.data = await mcApi('state');
      if (!mcs.active && mcs.data.profiles[0]) mcs.active = mcs.data.profiles[0].id;
    } catch (e) { toast(e.message, true); }
    rerender();
  }
  mcs.load = load;

  window.api.mc.onProgress((msg) => { mcs.progress = msg; const el = document.getElementById('mc-progress'); if (el) { el.textContent = msg; el.hidden = false; } });
  window.api.mc.onExited((msg) => { mcs.progress = ''; toast(msg, /Fehler|error/i.test(msg)); load(); });

  // ---------- Bausteine ----------
  function profileCard(p, big) {
    const isRunning = mcs.data.running.includes(p.id);
    return `
      <div class="mc-profile ${p.id === (current() || {}).id ? 'chosen' : ''}" data-mc="select" data-id="${esc(p.id)}">
        <div class="mc-profile-top">
          <div class="mc-cube loader-${esc(p.loader)}"></div>
          <div class="mc-profile-info"><b>${esc(p.name)}</b><small>${esc(p.gameVersion)} · ${esc(p.loader)}${p.managed === false ? ` · ${t('mcImported')}` : ''}</small></div>
          ${isRunning ? `<span class="mc-live">${t('mcRunning')}</span>` : ''}
        </div>
        ${big ? `<div class="mc-path" title="${esc(p.gameDir)}">${esc(p.gameDir)}</div>` : ''}
        <div class="mc-profile-actions">
          <button class="btn mc-play" data-mc="play" data-id="${esc(p.id)}" ${isRunning || mcs.data.launching ? 'disabled' : ''}>${t('mcPlay')}</button>
          ${p.loader !== 'vanilla' ? `<button class="btn ghost" data-mc="repair" data-id="${esc(p.id)}">${t('mcRepairLoader')}</button>` : ''}
          ${big ? `<button class="btn ghost" data-mc="folder" data-id="${esc(p.id)}">${t('mcOpenFolder')}</button>
          <button class="btn danger" data-mc="askDelete" data-id="${esc(p.id)}">${t('mcDelete')}</button>` : ''}
        </div>
      </div>`;
  }

  function header() {
    const a = mcs.data.account;
    const tabs = ['overview', 'discover', 'profiles', 'skins', 'account'];
    const label = { overview: 'mcOverview', discover: 'mcDiscover', profiles: 'mcProfiles', skins: 'mcSkins', account: 'mcAccount' };
    return `
      <div class="mc-head">
        <div class="mc-brand"><div class="mc-brandmark"></div><div><b>Schmavis</b><small>${t('mcSub')}</small></div></div>
        <nav class="mc-tabs">${tabs.map((k) => `<button class="${mcs.tab === k ? 'active' : ''}" data-mc="tab" data-tab="${k}">${t(label[k])}</button>`).join('')}</nav>
        <button class="mc-user" data-mc="tab" data-tab="account">
          <span class="mc-avatar">${esc((a ? a.name : mcs.data.offlineName || 'S').slice(0, 1).toUpperCase())}</span>
          <span><b>${esc(a ? a.name : t('mcLocal'))}</b><small>${a ? t('mcMicrosoft') : t('mcNotSignedIn')}</small></span>
        </button>
      </div>
      <div class="mc-progress" id="mc-progress" ${mcs.progress ? '' : 'hidden'}>${esc(mcs.progress)}</div>`;
  }

  function overview() {
    const p = current();
    const profiles = mcs.data.profiles;
    return `
      <section class="mc-hero">
        <div class="mc-hero-art"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="mc-hero-copy">
          <h2>${t('mcHeroTitle1')}<br><em>${t('mcHeroTitle2')}</em></h2>
          <p>${t('mcHeroText')}</p>
          ${p ? `<div class="mc-hero-play">
              <button class="btn mc-play big" data-mc="play" data-id="${esc(p.id)}" ${mcs.data.launching || mcs.data.running.includes(p.id) ? 'disabled' : ''}>${mcs.data.running.includes(p.id) ? t('mcRunning') : t('mcPlay')}</button>
              <span class="mc-hero-profile">${esc(p.name)} · ${esc(p.gameVersion)} · ${esc(p.loader)}</span>
            </div>`
    : `<button class="btn mc-play big" data-mc="newProfile">${t('mcFirstProfile')}</button>`}
        </div>
      </section>
      <div class="section-head"><h2>${t('mcYourProfiles')}</h2><span class="spacer"></span>
        <button class="link-btn" data-mc="newProfile">+ ${t('mcCreateProfile')}</button>
        ${profiles.length > 3 ? `<button class="link-btn" data-mc="tab" data-tab="profiles">${t('mcShowAll')}</button>` : ''}</div>
      ${profiles.length ? `<div class="mc-grid">${profiles.slice(0, 3).map((x) => profileCard(x, false)).join('')}</div>`
    : `<div class="empty"><b>${t('mcNoProfiles')}</b><p>${t('mcNoProfilesText')}</p><button class="btn primary" data-mc="newProfile">${t('mcCreateProfile')}</button></div>`}
      <div class="section-head mc-gap"><h2>${t('mcQuick')}</h2></div>
      <div class="mc-quick">${KINDS.slice(0, 4).map((k) => `<button data-mc="quick" data-kind="${k}"><b>${t('kind_' + k)}</b><small>${t('mcOnModrinth')}</small></button>`).join('')}</div>`;
  }

  function discover() {
    const p = current();
    const results = mcs.results;
    return `
      <div class="mc-search">
        <input type="search" id="mc-query" value="${esc(mcs.query)}" placeholder="${t('mcSearchPlaceholder')}">
        <button class="btn primary" data-mc="search" ${mcs.searching ? 'disabled' : ''}>${t('mcSearch')}</button>
      </div>
      <div class="mc-kinds">${KINDS.map((k) => `<button class="${mcs.kind === k ? 'active' : ''}" data-mc="kind" data-kind="${k}">${t('kind_' + k)}</button>`).join('')}
        <span class="spacer"></span>
        ${p ? `<label class="mc-target">${t('mcTarget')}
          <select id="mc-target">${mcs.data.profiles.map((x) => `<option value="${esc(x.id)}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)} · ${esc(x.gameVersion)} · ${esc(x.loader)}</option>`).join('')}</select></label>` : ''}
      </div>
      ${!p ? `<div class="empty">${t('mcNoProfileSelected')}<br><br><button class="btn primary" data-mc="newProfile">${t('mcCreateProfile')}</button></div>`
    : mcs.searching ? `<div class="empty">${t('mcSearching')}</div>`
      : !results ? `<div class="empty">${t('mcNothingYet')}</div>`
        : !results.length ? `<div class="empty">${t('mcNoResults')}</div>`
          : `<div class="mc-results">${results.map((r, i) => `
            <button class="mc-result" data-mc="openProject" data-index="${i}">
              ${r.icon_url ? `<img src="${esc(r.icon_url)}" alt="" loading="lazy">` : '<span class="mc-noicon"></span>'}
              <span class="mc-result-main"><b>${esc(r.title)}</b><span>${esc(r.description)}</span>
                <span class="mc-tags">${(r.categories || []).slice(0, 3).map((c) => `<i>${esc(c)}</i>`).join('')}<i>${r.client_side === 'required' ? t('mcClientRequired') : r.client_side === 'optional' ? t('mcClientOptional') : t('mcClientNone')}</i></span></span>
              <span class="mc-result-meta">↓ ${fmtNum(r.downloads)}</span>
            </button>`).join('')}</div>`}`;
  }

  function profiles() {
    const list = mcs.data.profiles;
    return `
      <div class="section-head"><h2>${t('mcProfiles')}</h2><span class="spacer"></span><button class="btn primary" data-mc="newProfile">+ ${t('mcNewProfile')}</button></div>
      ${list.length ? `<div class="mc-grid">${list.map((x) => profileCard(x, true)).join('')}</div>`
    : `<div class="empty"><b>${t('mcNoProfiles')}</b><p>${t('mcNoProfilesText')}</p></div>`}`;
  }

  function skins() {
    const a = mcs.data.account;
    if (!a) {
      return `<div class="mc-locked"><h2>${t('mcSkinNeedLogin')}</h2><p>${t('mcSkinNeedLoginText')}</p><button class="btn primary" data-mc="tab" data-tab="account">${t('mcToAccount')}</button></div>`;
    }
    const s = mcs.skin;
    const activeSkin = s && (s.skins.find((x) => x.state === 'ACTIVE') || s.skins[0]);
    return `
      <div class="mc-skin">
        <section class="mc-card">
          <h3>${t('mcCurrentSkin')}</h3>
          ${s ? `<img class="mc-skin-render" src="https://visage.surgeplay.com/full/384/${esc(s.id)}" alt="">
                 <p class="card-sub">${esc(s.name)} · ${esc(activeSkin ? activeSkin.variant : 'CLASSIC')}</p>`
    : `<div class="mc-skin-empty"></div><button class="btn ghost" data-mc="loadSkin">${t('mcLoadSkin')}</button>`}
        </section>
        <section class="mc-card">
          <h3>${t('mcNewSkin')}</h3>
          <p class="card-sub">${t('mcSkinHint')}</p>
          <label class="mc-drop"><input type="file" id="mc-skin-file" accept="image/png,.png">
            ${mcs.skinPreview ? `<img src="${esc(mcs.skinPreview)}" alt="">` : ''}
            <b>${mcs.skinFile ? esc(mcs.skinFile.name) : t('mcChooseFile')}</b></label>
          <div class="field"><label>${t('mcModel')}</label>
            <div class="segmented"><button class="${mcs.skinVariant === 'CLASSIC' ? 'active' : ''}" data-mc="variant" data-variant="CLASSIC">Classic · Steve</button>
            <button class="${mcs.skinVariant === 'SLIM' ? 'active' : ''}" data-mc="variant" data-variant="SLIM">Slim · Alex</button></div></div>
          <button class="btn primary" data-mc="applySkin" ${mcs.skinFile ? '' : 'disabled'}>${t('mcApplySkin')}</button>
          <p class="hint">${t('mcSkinOfficial')}</p>
        </section>
      </div>`;
  }

  function account() {
    const a = mcs.data.account;
    const p = current();
    return `
      <div class="mc-settings">
        <section class="mc-card">
          <h3>${t('mcMicrosoft')}</h3>
          <p class="card-sub">${a ? t('mcSignedInAs', esc(a.name)) : t('mcSignInText')}</p>
          <div class="row"><button class="btn primary" data-mc="login">${a ? t('mcOtherAccount') : t('mcSignIn')}</button>
            ${a ? `<button class="btn danger" data-mc="logout">${t('mcSignOut')}</button>` : ''}</div>
        </section>
        <section class="mc-card">
          <h3>${t('mcOffline')}</h3>
          <p class="card-sub">${t('mcOfflineText')}</p>
          <div class="field"><label>${t('mcOfflineName')}</label>
            <div class="row"><input type="text" id="mc-offline-name" maxlength="16" value="${esc(mcs.data.offlineName)}">
            <button class="btn ghost" data-mc="saveOffline">${t('mcSave')}</button></div></div>
          ${p ? `<button class="btn mc-play" data-mc="playOffline" data-id="${esc(p.id)}" ${mcs.data.launching ? 'disabled' : ''}>${t('mcPlayOffline')}: ${esc(p.name)}</button>` : ''}
        </section>
        <section class="mc-card">
          <h3>${t('mcFiles')}</h3>
          <p class="card-sub">${t('mcFilesText', esc(mcs.data.baseDir))}</p>
        </section>
      </div>`;
  }

  function modals() {
    if (mcs.modal) {
      const m = mcs.modal;
      const versions = mcs.versionsList || ['1.21.4', '1.21.1', '1.20.1'];
      return `
        <div class="mc-overlay" data-mc="closeModal">
          <div class="mc-modal" data-stop>
            <h2>${t('mcCreateProfile')}</h2>
            <div class="field"><label>${t('mcProfileName')}</label><input type="text" id="mc-new-name" value="${esc(m.name)}"></div>
            <div class="mc-two">
              <div class="field"><label>${t('mcMcVersion')}</label><select id="mc-new-version">${versions.map((v) => `<option ${v === m.gameVersion ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
              <div class="field"><label>${t('mcLoader')}</label><select id="mc-new-loader">${LOADERS.map((l) => `<option ${l === m.loader ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
            </div>
            ${m.loader === 'vanilla' ? '' : `<div class="field"><label>${t('mcLoaderVersion')}</label>
              ${m.loader === 'fabric' && mcs.fabricVersions
    ? `<select id="mc-new-loaderversion"><option value="latest">latest</option>${mcs.fabricVersions.map((v) => `<option ${v === m.loaderVersion ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`
    : `<input type="text" id="mc-new-loaderversion" value="${esc(m.loaderVersion)}" placeholder="latest">`}</div>`}
            <div class="segmented"><button class="${m.dirMode === 'new' ? 'active' : ''}" data-mc="dirMode" data-mode="new">${t('mcNewDir')}</button>
              <button class="${m.dirMode === 'existing' ? 'active' : ''}" data-mc="dirMode" data-mode="existing">${t('mcExistingDir')}</button></div>
            ${m.dirMode === 'existing' ? `<div class="field"><label>${t('mcGameDir')}</label><div class="row">
              <input type="text" id="mc-new-dir" value="${esc(m.existingDir)}" placeholder="${t('mcGameDirPlaceholder')}"><button class="btn ghost" data-mc="pickDir">${t('choose')}</button></div></div>` : ''}
            <div class="row mc-modal-foot"><button class="btn ghost" data-mc="closeModal">${t('cancel')}</button>
              <button class="btn primary" data-mc="createProfile">${t('mcCreate')}</button></div>
          </div>
        </div>`;
    }
    if (mcs.del) {
      const p = mcs.del;
      return `
        <div class="mc-overlay" data-mc="closeModal">
          <div class="mc-modal" data-stop>
            <h2>${t('mcDeleteTitle', esc(p.name))}</h2>
            <p class="card-sub">${t('mcDeleteText', esc(p.gameVersion), esc(p.loader))}</p>
            ${p.managed ? `<label class="check"><input type="checkbox" id="mc-del-files" ${mcs.delFiles ? 'checked' : ''}> ${t('mcDeleteFiles')}</label>
              ${mcs.delFiles ? `<p class="mc-warn">${t('mcDeleteWarn')}</p>` : ''}`
    : `<p class="card-sub">${t('mcDeleteImported')}<br>${esc(p.gameDir)}</p>`}
            <div class="row mc-modal-foot"><button class="btn ghost" data-mc="closeModal">${t('cancel')}</button>
              <button class="btn danger" data-mc="confirmDelete">${t('mcDelete')}</button></div>
          </div>
        </div>`;
    }
    if (mcs.project) {
      const r = mcs.project;
      const v = (mcs.versions || []).find((x) => x.id === mcs.chosenVersion);
      const deps = v ? (v.dependencies || []).filter((d) => d.dependency_type === 'required').length : 0;
      return `
        <div class="mc-overlay" data-mc="closeModal">
          <div class="mc-modal" data-stop>
            <div class="mc-project-head">${r.icon_url ? `<img src="${esc(r.icon_url)}" alt="">` : ''}<div><h2>${esc(r.title)}</h2><small class="card-sub">${t('mcBy', esc(r.author))} · ↓ ${fmtNum(r.downloads)} ${t('mcDownloads')}</small></div></div>
            <p class="card-sub">${esc(r.description)}</p>
            ${mcs.versions == null ? `<p>${t('mcLoading')}</p>` : !mcs.versions.length ? `<p class="mc-warn">${t('mcNoVersions')}</p>` : `
              <div class="field"><label>${t('mcVersion')}</label><select id="mc-version">${mcs.versions.map((x) => `<option value="${esc(x.id)}" ${x.id === mcs.chosenVersion ? 'selected' : ''}>${esc(x.name)} · ${esc(x.version_number)} · ${esc((x.loaders || []).join(', '))}</option>`).join('')}</select></div>
              <p class="hint">${t('mcDeps', deps)}</p>`}
            <div class="row mc-modal-foot"><button class="btn ghost" data-mc="closeModal">${t('close')}</button>
              <button class="btn primary" data-mc="install" ${mcs.busy || !(mcs.versions || []).length ? 'disabled' : ''}>${mcs.busy ? t('mcInstalling') : t('mcInstall')}</button></div>
          </div>
        </div>`;
    }
    return '';
  }

  mcs.render = function () {
    if (!mcs.data) { load(); return `<div class="empty">${t('mcLoading')}</div>`; }
    const body = { overview, discover, profiles, skins, account }[mcs.tab]();
    return `<div class="mc">${header()}<div class="mc-body">${body}</div>${modals()}</div>`;
  };

  // ---------- Aktionen ----------
  async function run(fn) {
    try { await fn(); } catch (e) { toast(e.message, true); }
  }

  async function search() {
    const p = current();
    if (!p) return;
    const q = document.getElementById('mc-query');
    if (q) mcs.query = q.value;
    mcs.searching = true; rerender();
    try { mcs.results = await mcApi('search', mcs.query, mcs.kind, p.id); } catch (e) { toast(e.message, true); mcs.results = []; }
    mcs.searching = false; rerender();
  }

  async function openNewProfile() {
    mcs.modal = { name: 'Fabric 1.21.1', gameVersion: '1.21.1', loader: 'fabric', loaderVersion: 'latest', dirMode: 'new', existingDir: '' };
    rerender();
    if (!mcs.versionsList) mcApi('versions').then((v) => { mcs.versionsList = v; if (mcs.modal && v[0]) { mcs.modal.gameVersion = v[0]; mcs.modal.name = `${mcs.modal.loader === 'vanilla' ? 'Vanilla' : mcs.modal.loader[0].toUpperCase() + mcs.modal.loader.slice(1)} ${v[0]}`; } rerender(); }).catch(() => {});
    if (!mcs.fabricVersions) mcApi('fabricVersions').then((v) => { mcs.fabricVersions = v; rerender(); }).catch(() => {});
  }

  function readModalForm() {
    const m = mcs.modal;
    if (!m) return;
    const val = (id) => { const el = document.getElementById(id); return el ? el.value : null; };
    m.name = val('mc-new-name') ?? m.name;
    m.gameVersion = val('mc-new-version') ?? m.gameVersion;
    m.loaderVersion = val('mc-new-loaderversion') ?? m.loaderVersion;
    m.existingDir = val('mc-new-dir') ?? m.existingDir;
  }

  async function play(id, offline) {
    const name = offline ? (document.getElementById('mc-offline-name') || {}).value || mcs.data.offlineName : undefined;
    mcs.data.launching = true; mcs.progress = t('mcPreparing'); rerender();
    try { toast(await mcApi('launch', id, name)); } catch (e) { toast(e.message, true); mcs.progress = ''; }
    await load();
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-mc]');
    if (!el) return;
    if (el.dataset.mc === 'closeModal' && e.target.closest('[data-stop]') && el.classList.contains('mc-overlay')) return;
    e.stopPropagation();
    const id = el.dataset.id;
    const a = el.dataset.mc;
    run(async () => {
      switch (a) {
        case 'tab': mcs.tab = el.dataset.tab; if (mcs.tab === 'skins' && mcs.data.account && !mcs.skin) mcApi('skin').then((s) => { mcs.skin = s; rerender(); }).catch((err) => toast(err.message, true)); rerender(); break;
        case 'select': mcs.active = id; rerender(); break;
        case 'play': await play(id, false); break;
        case 'playOffline': await play(id, true); break;
        case 'repair': mcs.progress = t('mcPreparing'); rerender(); try { toast(await mcApi('installLoader', id)); } finally { mcs.progress = ''; await load(); } break;
        case 'folder': await mcApi('openFolder', id); break;
        case 'askDelete': mcs.del = mcs.data.profiles.find((p) => p.id === id); mcs.delFiles = false; rerender(); break;
        case 'confirmDelete': {
          const files = !!(document.getElementById('mc-del-files') || {}).checked;
          const msg = await mcApi('removeProfile', mcs.del.id, files && mcs.del.managed);
          if (mcs.active === mcs.del.id) mcs.active = null;
          mcs.del = null; toast(msg); await load(); break;
        }
        case 'newProfile': await openNewProfile(); break;
        case 'dirMode': readModalForm(); mcs.modal.dirMode = el.dataset.mode; rerender(); break;
        case 'pickDir': { readModalForm(); const d = await call('pickFolder'); if (d) mcs.modal.existingDir = d; rerender(); break; }
        case 'createProfile': {
          readModalForm();
          const m = mcs.modal;
          const p = await mcApi('createProfile', { name: m.name, gameVersion: m.gameVersion, loader: m.loader, loaderVersion: m.loaderVersion || 'latest', directoryMode: m.dirMode, existingDir: m.existingDir || undefined });
          mcs.modal = null; mcs.active = p.id; await load();
          if (p.loader === 'vanilla') toast(t('mcVanillaReady'));
          else { mcs.progress = t('mcPreparing'); rerender(); try { toast(await mcApi('installLoader', p.id)); } finally { mcs.progress = ''; await load(); } }
          break;
        }
        case 'closeModal': mcs.modal = null; mcs.del = null; mcs.project = null; rerender(); break;
        case 'quick': mcs.kind = el.dataset.kind; mcs.tab = 'discover'; await search(); break;
        case 'kind': mcs.kind = el.dataset.kind; mcs.results = null; await search(); break;
        case 'search': await search(); break;
        case 'openProject': {
          const r = mcs.results[Number(el.dataset.index)];
          mcs.project = r; mcs.versions = null; rerender();
          mcs.versions = await mcApi('projectVersions', r.project_id, current().id, mcs.kind);
          mcs.chosenVersion = (mcs.versions[0] || {}).id || ''; rerender(); break;
        }
        case 'install': {
          mcs.busy = true; rerender();
          try { toast(await mcApi('install', mcs.project.project_id, current().id, mcs.chosenVersion)); mcs.project = null; } finally { mcs.busy = false; await load(); }
          break;
        }
        case 'loadSkin': mcs.skin = await mcApi('skin'); rerender(); break;
        case 'variant': mcs.skinVariant = el.dataset.variant; rerender(); break;
        case 'applySkin': {
          const buf = await mcs.skinFile.arrayBuffer();
          toast(await mcApi('uploadSkin', buf, mcs.skinVariant));
          mcs.skinFile = null; mcs.skinPreview = ''; mcs.skin = await mcApi('skin').catch(() => mcs.skin); rerender(); break;
        }
        case 'login': toast(t('mcSignInWait')); { const name = await mcApi('login'); toast(t('mcSignedInAs', name)); mcs.skin = null; await load(); } break;
        case 'logout': await mcApi('logout'); mcs.skin = null; toast(t('mcSignedOut')); await load(); break;
        case 'saveOffline': await mcApi('setOfflineName', document.getElementById('mc-offline-name').value); toast(t('mcSaved')); await load(); break;
      }
    });
  }, true);

  document.addEventListener('change', (e) => {
    if (e.target.id === 'mc-new-loader') {
      readModalForm();
      mcs.modal.loader = e.target.value;
      mcs.modal.loaderVersion = 'latest';
      const ver = mcs.modal.gameVersion;
      mcs.modal.name = `${e.target.value === 'vanilla' ? 'Vanilla' : e.target.value === 'neoforge' ? 'NeoForge' : e.target.value[0].toUpperCase() + e.target.value.slice(1)} ${ver}`;
      rerender();
    }
    if (e.target.id === 'mc-new-version' && mcs.modal) { readModalForm(); mcs.modal.name = mcs.modal.name.replace(/\s\S+$/, ` ${e.target.value}`); rerender(); }
    if (e.target.id === 'mc-target') { mcs.active = e.target.value; mcs.results = null; rerender(); }
    if (e.target.id === 'mc-version') { mcs.chosenVersion = e.target.value; rerender(); }
    if (e.target.id === 'mc-del-files') { mcs.delFiles = e.target.checked; rerender(); }
    if (e.target.id === 'mc-skin-file') {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (f.type !== 'image/png') return toast(t('mcPngOnly'), true);
      if (f.size > 2000000) return toast(t('mcTooBig'), true);
      mcs.skinFile = f;
      const reader = new FileReader();
      reader.onload = () => { mcs.skinPreview = reader.result; rerender(); };
      reader.readAsDataURL(f);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'mc-query') { mcs.query = e.target.value; search(); }
    if (e.key === 'Escape' && (mcs.modal || mcs.del || mcs.project)) { mcs.modal = null; mcs.del = null; mcs.project = null; rerender(); }
  });
}());
