# Changelog

## Unveröffentlicht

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
