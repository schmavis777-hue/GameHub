# Changelog

## 0.3.1 – 2026-12-10

- **Ladebildschirm am PC:** Beim Start füllt sich ein Regal, ein Buchrücken pro Launcher. Jeder leuchtet auf, sobald GameHub ihn durchsucht hat, dazu Fortschrittsbalken und Status. Das Hauptfenster erscheint erst, wenn die Bibliothek fertig ist. Mit `--no-splash` lässt er sich abschalten.
- **GameHub für Android** (Ordner `android/`), gleiches Design wie am PC
  - Erkennt installierte Spiele an der Android-Kategorie und an der Spiel-Engine (Unity, Unreal, Godot, …)
  - Kurzbeschreibung aus Google Play, dazu Version, Engine und letztes Update
  - Spielen, Aktualisieren über den passenden Store, Favoriten, Weiterspielen, Suche, Sortierung
  - Spiele von Hand hinzufügen oder ausblenden, Deutsch und Englisch
  - APK-Build per GitHub Actions, Download im Release `android`
- Website: Abschnitt „Android“ mit Handy-Ansicht und APK-Download (Deutsch/Englisch)
- Website ist live unter <https://gamehublauncher.netlify.app/> und überall verlinkt (README, App, package.json)
- Website: feste Adresse, Vorschaubilder für geteilte Links (Deutsch/Englisch), Sitemap, robots.txt, strukturierte Daten
- App: Bereich „Über GameHub“ in den Einstellungen mit Version und Links

## 0.2.0 – 2026-12-08

- **Minecraft (Schmavis) eingebaut:** der Schmavis Client, von Rust/Tauri nach JavaScript portiert
  - Profile für Vanilla, Fabric, Quilt, Forge und NeoForge, Import vorhandener Ordner
  - Automatischer Download von Java, Minecraft, Bibliotheken und Assets
  - Modrinth: Mods, Shader, Resourcepacks, Datapacks, Modpacks mit Abhängigkeiten
  - Modpacks stellen Minecraft-Version und Loader im Profil automatisch um
  - Microsoft-Anmeldung (verschlüsselt gespeichert), Skins, Offline-Modus
  - Übernimmt Profile und Anmeldung aus dem Schmavis Client
  - Minecraft-Profile erscheinen in der Bibliothek und starten von dort
- Werbeseite: Minecraft-Abschnitt, Tabelle und Regal erweitert (Deutsch/Englisch)
- Tests für den Minecraft-Bereich

## 0.1.0 – 2026-12-07

Erste Version.

- Bibliothek für Steam, Epic Games, GOG, EA app und Ubisoft Connect
- Konten: Steam (Web API Key, Familienbibliothek), Epic, GOG, EA, Ubisoft
- Starten, installieren, deinstallieren, aktualisieren
- Shop-Fenster mit automatischer Übernahme von Käufen
- Versteckte Steam-Spiele (Strg+Umschalt+H)
- Cover über den Steam-Shop, Deutsch/Englisch, Diagnose
- build.bat, GitHub Actions für Tests und Releases, Werbeseite für Netlify
