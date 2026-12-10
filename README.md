<p align="center"><img src="build/icon.png" width="96" alt="GameHub"></p>

<h1 align="center">GameHub</h1>

<p align="center">
  Alle PC-Spiele aus <b>Steam, Epic Games, GOG, EA app und Ubisoft Connect</b> in einer Bibliothek,<br>
  dazu ein eingebauter <b>Minecraft-Launcher</b> (Schmavis) mit Profilen, Mods und Skins.<br>
  Starten, installieren, aktualisieren und einkaufen von einem Ort aus. Für Windows, kostenlos, Open Source.<br>
  <b>Neu:</b> GameHub für <b>Android</b>, mit allen Spielen auf deinem Handy.
</p>

<p align="center">
  🌐 <b>Website: <a href="https://gamehublauncher.netlify.app/">gamehublauncher.netlify.app</a></b>
</p>

<p align="center">
  <a href="https://gamehublauncher.netlify.app/"><b>Website</b></a> ·
  <a href="https://github.com/schmavis777-hue/GameHub/releases/latest"><b>Herunterladen</b></a> ·
  <a href="https://github.com/schmavis777-hue/GameHub/releases/download/android/GameHub-Android.apk"><b>Android-APK</b></a> ·
  <a href="#selbst-bauen">Selbst bauen</a> ·
  <a href="#english">English</a>
</p>

![GameHub-Bibliothek](docs/screenshot-library.png)

## Funktionen

- **Eine Bibliothek für fünf Launcher.** Installierte Spiele werden automatisch erkannt. Mit verbundenen Konten erscheinen auch gekaufte, nicht installierte Spiele.
- **Starten, installieren, deinstallieren, aktualisieren.** Jede Aktion läuft über den passenden Launcher. Updates erkennt GameHub bei Steam und Epic.
- **Shop-Fenster.** Die Shops von Steam, Epic, GOG, EA und Ubisoft in Tabs. Gekaufte Spiele landen automatisch in der Bibliothek.
- **Steam-Familienbibliothek** mit eigenem Schild für geteilte Spiele.
- **Versteckte Steam-Spiele** bleiben versteckt. <kbd>Strg</kbd>+<kbd>Umschalt</kbd>+<kbd>H</kbd> zeigt sie an.
- **Cover für alle Spiele.** Wo ein Launcher keine Bilder liefert, sucht GameHub sie im Steam-Shop.
- **Minecraft inklusive** (siehe unten): Profile, Mod-Loader, Modrinth, Microsoft-Anmeldung, Skins, Offline-Modus.
- **Deutsch und Englisch**, umschaltbar in der Seitenleiste.
- Weiterspielen-Leiste, Favoriten, Suche, Filter, Sortierung, Spiele ausblenden, Diagnose.

## Was mit welchem Launcher geht

| Launcher | Installierte Spiele | Ganze Bibliothek | Starten | Installieren | Updates |
|---|---|---|---|---|---|
| Steam | ✓ | ✓ mit Web API Key | ✓ | ✓ | erkennt Updates |
| Epic Games | ✓ | ✓ mit Anmeldung | ✓ | ✓ | erkennt Updates |
| GOG | ✓ | ✓ mit Anmeldung | ✓ auch ohne Galaxy | über GOG Galaxy | über GOG Galaxy |
| EA app | ✓ | inoffiziell | ✓ | über die EA app | beim Start |
| Ubisoft Connect | ✓ | inoffiziell | ✓ | ✓ | beim Start |
| Minecraft (Schmavis) | deine Profile | mit Microsoft-Konto | ✓ auch offline | Java + Minecraft automatisch | Mods über Modrinth |

Die Launcher selbst müssen installiert bleiben. GameHub steuert sie nur, Kopierschutz, Downloads und Cloud-Spielstände bleiben bei ihnen.

## Minecraft (Schmavis)

GameHub enthält den [Schmavis Client](https://github.com/schmavis777-hue/Schmavis-Client), einen Launcher für **Minecraft: Java Edition**. Er ist aus Rust/Tauri nach JavaScript portiert und in GameHub eingebaut. Seine Profile erscheinen in der Bibliothek neben allen anderen Spielen, den eigenen Bereich öffnest du links unter **Minecraft → Schmavis**.

![Minecraft in GameHub](docs/screenshot-minecraft.png)

- **Profile** für Vanilla, Fabric, Quilt, Forge und NeoForge, jedes mit eigenem Spielordner. Ein vorhandener `.minecraft`-Ordner lässt sich importieren.
- **Keine Einrichtung:** Die passende Java-Version (8, 17, 21 oder 25, von Eclipse Adoptium), Minecraft, Bibliotheken und Assets werden beim ersten Start geladen.
- **Entdecken:** Mods, Shader, Resourcepacks, Datapacks und Modpacks von [Modrinth](https://modrinth.com). Pflicht-Abhängigkeiten werden mitinstalliert. Bei `.mrpack`-Modpacks übernimmt GameHub Minecraft-Version und Loader automatisch ins Profil.
- **Microsoft-Anmeldung** im normalen Browser (OAuth mit PKCE), bleibt gespeichert und wird automatisch erneuert. Die Anmeldung liegt verschlüsselt in GameHub.
- **Skins** ansehen und hochladen (Classic/Slim) über die offizielle Minecraft-Profil-API.
- **Offline-Modus** für Einzelspieler mit eigenem Spielernamen.
- **Kompatibel mit dem Schmavis Client:** Gleicher Datenordner `%APPDATA%\SchmavisClient`. Vorhandene Profile und die Anmeldung werden übernommen.

Unterschiede zum eigenständigen Schmavis Client: Die Oberfläche ist in GameHub integriert. Modpacks stellen das Profil selbst auf die richtige Version um. Die Anmeldung wird verschlüsselt gespeichert. ZIP-Archive entpackt GameHub ohne Zusatzpakete.

Hinweis: Die Microsoft-Anmeldung nutzt die App-ID des Schmavis Client. Bis Mojang diese App-ID für die Minecraft-API freigegeben hat, kann die Anmeldung mit „Minecraft-Login: HTTP 403“ enden. Der Offline-Modus funktioniert unabhängig davon.

## GameHub für Android

Im Ordner [`android/`](android) liegt GameHub fürs Handy. Es sieht aus wie die App am PC (dunkel, Kacheln nach Herkunft geordnet, grüner „Spielen“-Knopf) und ist bewusst schlicht gebaut: reines Java, keine Bibliotheken, eine APK von rund 130 KB.

- **Erkennt installierte Spiele von selbst:** an der Android-Kategorie „Spiel“ und an der Spiel-Engine (Unity, Unreal, Godot, Cocos2d-x, libGDX, GameMaker, Defold, SDL). Fehlt ein Spiel, fügst du es mit **+** hinzu. Mit „Aus GameHub entfernen“ blendest du eines aus.
- **Kurzbeschreibung:** GameHub lädt die Beschreibung des Spiels aus Google Play und speichert sie. Ohne Internet bleibt die gespeicherte Beschreibung stehen.
- **Spielen:** ein Tipp auf „Spielen“ (oder lange auf die Kachel drücken).
- **Aktualisieren:** öffnet das Spiel in dem Store, aus dem es installiert wurde (Google Play, Galaxy Store, Amazon, AppGallery, F-Droid oder die Epic-Games-App). Dort steht dann „Aktualisieren“, falls ein Update bereitliegt. Selbst installieren darf eine normale App Updates aus Stores nicht, das macht Android nur über den Store.
- Weiterspielen-Leiste, Favoriten, Suche, Sortierung (A–Z, zuletzt gespielt, zuletzt aktualisiert), Version, Engine und Datum des letzten Updates.
- **Deutsch und Englisch**, je nach Sprache des Handys. Android 8 oder neuer.

**Installieren:** [`GameHub-Android.apk`](https://github.com/schmavis777-hue/GameHub/releases/download/android/GameHub-Android.apk) auf dem Handy herunterladen, öffnen und „Installation aus dieser Quelle erlauben“ bestätigen. Neue Versionen installierst du einfach darüber.

**APK bauen:**

- **Automatisch:** Jeder Push, der etwas in `android/` ändert, baut auf GitHub die APK (Workflow „Android“) und ersetzt sie im Release [`android`](https://github.com/schmavis777-hue/GameHub/releases/tag/android).
- **Selbst:** Android Studio öffnen und den Ordner `android` laden, oder mit installiertem Android SDK:
  ```
  cd android
  ./gradlew assembleRelease
  ```
  Die APK liegt danach in `android/app/build/outputs/apk/release/app-release.apk`.
- **Signatur:** Die APK wird mit `android/app/gamehub.keystore` signiert (Passwort `gamehub`), damit jede neue Version eine vorhandene Installation aktualisieren kann. Der Schlüssel ist öffentlich, wie ein Debug-Schlüssel. Wer einen eigenen will, legt in den Repository-Secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` und `ANDROID_KEY_ALIAS` an. Achtung: Ein Wechsel des Schlüssels verlangt einmal Deinstallieren und neu Installieren.

## Installation

1. Unter [Releases](https://github.com/schmavis777-hue/GameHub/releases/latest) `GameHub-Setup-x.y.z.exe` (Installer) oder `GameHub-Portable-x.y.z.exe` (ohne Installation) herunterladen.
2. Starten. Installierte Spiele erscheinen sofort.
3. Unter **Konten** die Launcher verbinden, damit auch nicht installierte Spiele erscheinen.

Die App ist nicht code-signiert. Windows SmartScreen fragt deshalb beim ersten Start nach: **Weitere Informationen → Trotzdem ausführen**.

### Steam Web API Key

1. <https://steamcommunity.com/dev/apikey> öffnen und anmelden.
2. Als Domainname `localhost` eintragen (eine echte Domain ist nicht nötig), Bedingungen bestätigen, **Registrieren**.
3. Anfrage in der Steam-App auf dem Handy bestätigen (Steam Guard Mobile Authenticator ist Pflicht).
4. Den Key in GameHub unter **Konten → Steam** zusammen mit deinem Profil-Link einfügen.

Das Steam-Konto darf nicht eingeschränkt sein, es müssen also mindestens 5 USD im Steam-Shop ausgegeben worden sein.

## Selbst bauen

Voraussetzungen: Windows 10/11 und [Node.js](https://nodejs.org) 20 oder neuer.

```bash
git clone https://github.com/schmavis777-hue/GameHub.git
cd GameHub
npm install
npm start          # App starten
npm run demo       # mit Beispieldaten (läuft auch auf macOS/Linux)
npm test           # Scanner-Tests
npm run dist       # Installer + portable .exe nach dist/
```

Oder einfach **`build.bat`** doppelklicken: installiert alles, führt `npm audit fix --force` und die Tests aus und baut die .exe.

### Neue Version veröffentlichen

Tag setzen und pushen, den Rest macht GitHub Actions (`.github/workflows/release.yml`):

```bash
git tag v0.2.0
git push origin v0.2.0
```

Danach liegen Installer und portable .exe automatisch unter Releases.

## Werbeseite (Netlify)

**Live: <https://gamehublauncher.netlify.app/>** ([English](https://gamehublauncher.netlify.app/?lang=en))

Die Landingpage liegt in [`website/`](website/) und ist reines HTML/CSS ohne Build-Schritt, mit selbst gehosteten Schriften (keine Google-Server). Sie ist **zweisprachig (Deutsch/Englisch)**: Schalter oben rechts, automatische Erkennung der Browsersprache, direkte Links mit `?lang=de` bzw. `?lang=en`. Deutsch steht im HTML und funktioniert auch ohne JavaScript, Englisch kommt aus `website/i18n.js`.

- **Automatisch:** Die Seite ist mit diesem Repository verbunden. Jeder Push auf `main` veröffentlicht sie neu.
- **Neu verbinden:** In Netlify **Add new site → Import an existing project → GitHub → GameHub**. Die `netlify.toml` setzt den Veröffentlichungsordner auf `website`, sonst ist nichts einzustellen.
- **Link-Vorschau und Suchmaschinen:** `og-image.png` / `og-image-en.png`, `sitemap.xml`, `robots.txt` und strukturierte Daten sind enthalten.
- **Ohne GitHub:** Den Ordner `website` auf <https://app.netlify.com/drop> ziehen.

![Werbeseite](docs/website.png)

## Wie es funktioniert

| | Installierte Spiele | Konto |
|---|---|---|
| Steam | `libraryfolders.vdf`, `appmanifest_*.acf` | Steam Web API (offiziell). Familie über `IFamilyGroupsService`. Versteckte Spiele aus `userdata/…/cloud-storage-namespace-1.json` |
| Epic | Manifeste in `C:\ProgramData\Epic\…\Manifests` | Epic-Login wie Heroic/Legendary (inoffiziell) |
| GOG | Registry `GOG.com\Games` + `goggame-<id>.info` | gog.com-Sitzung (inoffiziell) |
| EA | Uninstall-Einträge + `__Installer\installerdata.xml` | Anmeldung wie die EA app (PKCE + pc_sign), GraphQL (inoffiziell) |
| Ubisoft | Registry `Ubisoft\Launcher\Installs` | Ubisoft-Connect-Sitzung (inoffiziell) |

Gestartet und installiert wird über die Protokoll-Links der Launcher (`steam://`, `com.epicgames.launcher://`, `goggalaxy://`, `origin2://`, `uplay://`).

Die EA- und Ubisoft-Anbindung folgt den Open-Source-Integrationen für GOG Galaxy ([galaxy-integration-ead](https://github.com/BellezaEmporium/galaxy-integration-ead), [galaxy-integration-uplay](https://github.com/melcom-creations/galaxy-integration-uplay)). Die Epic-Anbindung folgt [Legendary](https://github.com/derrod/legendary)/[Heroic](https://github.com/Heroic-Games-Launcher/HeroicGamesLauncher). Die dort verwendeten Client-Kennungen der offiziellen Launcher sind öffentlich bekannt und auch in diesem Repository enthalten.

### Datenschutz

- Anmeldedaten (Steam-Key, Tokens) werden mit Windows DPAPI verschlüsselt in `%APPDATA%\GameHub\gamehub.json` gespeichert.
- Passwörter gibst du nur auf den Original-Anmeldeseiten der Anbieter ein. GameHub sieht sie nicht.
- Bezahlt wird direkt im jeweiligen Shop. GameHub sieht und speichert keine Zahlungsdaten.
- Fehler werden lokal in `%APPDATA%\GameHub\gamehub.log` protokolliert. Unter **Einstellungen → Diagnose** lässt sich ein Bericht mit geschwärzten Tokens erstellen.

## Projektstruktur

```
src/main.js            Fenster, IPC, Library zusammenführen, Sync
src/preload.js         sichere Brücke zur Oberfläche
src/shop.js            Shop-Fenster mit Kauf-Erkennung
src/store.js           Einstellungen, Konten, Favoriten (verschlüsselt)
src/covers.js          Cover-Suche über den Steam-Shop
src/i18n-main.js       englische Meldungen des Hauptprozesses
src/minecraft/         Schmavis: core (Profile, Java, Loader, Start), auth (Microsoft, Skins), zip, i18n
src/scanners/          steam, epic, gog, ea, ubisoft, vdf
src/accounts/          steam, steamFamily, epic, gog, ea (+ eaPcSign), ubisoft
renderer/              Oberfläche (HTML/CSS/JS ohne Framework), i18n.js, shop.*, minecraft.js
website/               Werbeseite für Netlify
test/                  Tests für Scanner und Minecraft
build.bat              Ein-Klick-Build für Windows
```

## Tastenkürzel

Beim Start zeigt GameHub einen Ladebildschirm, bis alle Launcher durchsucht sind. Wer ihn nicht will, startet GameHub mit `--no-splash`.

| Kürzel | Funktion |
|---|---|
| <kbd>Strg</kbd>+<kbd>F</kbd> | Suche |
| <kbd>Strg</kbd>+<kbd>Umschalt</kbd>+<kbd>H</kbd> | Versteckte Spiele ein- und ausblenden |
| <kbd>Esc</kbd> | Detailfenster schliessen |

## Bekannte Grenzen

- EA und Ubisoft haben keine offizielle Schnittstelle für Bibliotheken. Ändern sie etwas, kann die Anmeldung zeitweise ausfallen.
- Für die Steam-Familienbibliothek braucht es ein Web-Token aus dem Steam-Shop. Steam hat im Dezember 2026 den bisherigen Weg dorthin geändert.
- Updates erkennt GameHub nur bei Steam und Epic selbst. Bei den anderen prüft der Launcher beim Start.

## Rechtliches

GameHub ist ein privates Open-Source-Projekt unter der [MIT-Lizenz](LICENSE). Es steht in keiner Verbindung zu Valve, Epic Games, CD PROJEKT (GOG), Electronic Arts, Ubisoft, Mojang oder Microsoft. Minecraft ist eine Marke von Mojang Synergies AB. Für Online-Spiel brauchst du eine Lizenz für Minecraft: Java Edition. Alle Marken gehören ihren Inhabern. Die Nutzung inoffizieller Schnittstellen erfolgt auf eigenes Risiko und kann den Nutzungsbedingungen der Anbieter widersprechen.

Schriften der Webseite: Bricolage Grotesque und Atkinson Hyperlegible, beide unter der SIL Open Font License (siehe `website/fonts/`).

---

## English

**GameHub** is a free, open-source Windows launcher that puts your games from Steam, Epic Games, GOG, EA app and Ubisoft Connect into one library, with a built-in Minecraft: Java Edition launcher (Schmavis) for profiles, mod loaders, Modrinth mods, Microsoft sign-in, skins and offline play. Launch, install, update and shop from one place. The UI is available in English (switch at the bottom of the sidebar).

- **Download:** [latest release](https://github.com/schmavis777-hue/GameHub/releases/latest). Installer or portable .exe.
- **Android:** [GameHub-Android.apk](https://github.com/schmavis777-hue/GameHub/releases/download/android/GameHub-Android.apk) (Android 8+). The phone app in `android/` detects installed games (Android game category or game engine such as Unity, Unreal, Godot), shows a short description from Google Play, launches games and opens updates in the store each game came from. Same dark design as the PC app, plain Java with no libraries. Build with `cd android && ./gradlew assembleRelease`, or let the "Android" workflow build it on every push.
- **Build:** `npm install && npm run dist`, or double-click `build.bat`.
- **Release:** push a tag like `v0.2.0` and GitHub Actions builds and attaches the .exe files.
- **Website:** live at <https://gamehublauncher.netlify.app/?lang=en>. `website/` deploys to Netlify as is (`netlify.toml` included). It is bilingual (English/German) with a switch in the header, browser-language detection and `?lang=en` links.

EA and Ubisoft library sync uses unofficial interfaces and may break when those services change. Not affiliated with Valve, Epic Games, GOG, Electronic Arts or Ubisoft.
