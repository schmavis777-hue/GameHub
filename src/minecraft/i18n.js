// Englische Fassungen der Minecraft-Meldungen (Fortschritt, Fehler, Ergebnisse).
// Übernommen aus dem Schmavis Client (src/i18n_en.ts → BACKEND_EN) und um GameHub-Meldungen ergänzt.
const BACKEND_EN = [
  // Fortschritt beim Start
  [/Profil (.+?) wird vorbereitet…/g, "Preparing profile $1…"],
  [/Microsoft-Anmeldung wird geprüft…/g, "Checking Microsoft sign-in…"],
  [/Java (\d+) wird geprüft…/g, "Checking Java $1…"],
  [/Java (\d+) wird einmalig heruntergeladen \(ca\. 50 MB\)…/g, "Downloading Java $1 once (about 50 MB)…"],
  [/Java (\d+) wird entpackt…/g, "Unpacking Java $1…"],
  [/Lade Minecraft-Bibliotheken: (\d+)\/(\d+)/g, "Downloading Minecraft libraries: $1/$2"],
  [/Lade Minecraft-Bibliotheken…/g, "Downloading Minecraft libraries…"],
  [/Lade Asset-Index…/g, "Downloading asset index…"],
  [/Lade Minecraft-Assets: (\d+)\/(\d+)/g, "Downloading Minecraft assets: $1/$2"],
  [/Assets vollständig \((\d+)\)\. Starte Minecraft…/g, "Assets complete ($1). Starting Minecraft…"],
  [/Minecraft (\S+) wurde gestartet \(Prozess (\d+), Java (\d+)\)\./g, "Minecraft $1 has started (process $2, Java $3)."],
  [/Offline-Modus: Einzelspieler verfügbar; Online-Server funktionieren damit nicht\./g, "Offline mode: singleplayer available; online servers will not work."],
  [/Minecraft wurde mit Fehler beendet \(Code (.*?)\) nach (\d+) s\. Log:/g, "Minecraft exited with an error (code $1) after $2 s. Log:"],
  [/Minecraft wurde beendet\./g, "Minecraft has closed."],

  // Loader
  [/Minecraft (\S+) wird für die Loader-Installation vorbereitet…/g, "Preparing Minecraft $1 for the loader installation…"],
  [/Minecraft (\S+) ist bereit\./g, "Minecraft $1 is ready."],
  [/(\S+)-Installer wird heruntergeladen…/g, "Downloading the $1 installer…"],
  [/(\S+) (\S+) wird installiert\. Das kann bei Forge\/NeoForge einige Minuten dauern…/g, "Installing $1 $2. This can take a few minutes for Forge/NeoForge…"],
  [/Quilt (\S+) für Minecraft (\S+) wurde installiert\. Bibliotheken werden beim ersten Start geladen\./g, "Quilt $1 for Minecraft $2 has been installed. Libraries will be downloaded on first launch."],
  [/(\S+) (\S+) für Minecraft (\S+) wurde installiert \((.+?)\)\./g, "$1 $2 for Minecraft $3 has been installed ($4)."],
  [/(\S+) ist für Minecraft (\S+) nicht installiert\. Bitte im Profil «Loader reparieren» klicken\./g, "$1 is not installed for Minecraft $2. Please click “Repair loader” on the profile."],
  [/Bibliothek (.+?) fehlt\. Bitte im Profil «Loader reparieren» klicken\./g, "Library $1 is missing. Please click “Repair loader” on the profile."],
  [/(\S+)-Installer wurde mit Fehler beendet \(Code (.*?)\)\./g, "The $1 installer failed (code $2)."],
  [/(\S+)-Installer lief durch, aber im Ordner versions wurde keine passende Versionsdatei gefunden\./g, "The $1 installer finished, but no matching version file was found in the versions folder."],
  [/Keine passende (\S+)-Version gefunden/g, "No matching $1 version found"],
  [/Keine (\S+)-Version verfügbar/g, "No $1 version available"],
  [/Unbekannter Modloader: /g, "Unknown mod loader: "],

  // Profile
  [/Profil «(.+?)» und sein Spielordner wurden gelöscht\./g, "Profile “$1” and its game folder have been deleted."],
  [/Profil «(.+?)» wurde entfernt\. Die Spieldateien bleiben in (.+?)\.$/g, "Profile “$1” has been removed. The game files remain in $2."],
  [/Profil «(.+?)» wurde entfernt\. Der Spielordner existierte nicht mehr\./g, "Profile “$1” has been removed. The game folder no longer existed."],
  [/Profil «(.+?)» wurde entfernt\. Der Ordner (.+?) wurde nicht gelöscht, weil er importiert und nicht vom Launcher angelegt wurde\./g, "Profile “$1” has been removed. The folder $2 was not deleted because it was imported, not created by the launcher."],
  [/Profil entfernt, aber der Ordner konnte nicht vollständig gelöscht werden \(läuft Minecraft noch\?\): /g, "Profile removed, but the folder could not be fully deleted (is Minecraft still running?): "],
  [/Profil nicht gefunden/g, "Profile not found"],

  // Anmeldung
  [/Bitte zuerst mit deinem Microsoft-Konto anmelden\./g, "Please sign in with your Microsoft account first."],
  [/Die gespeicherte Anmeldung ist abgelaufen\. Bitte in den Einstellungen erneut mit Microsoft anmelden\./g, "The saved sign-in has expired. Please sign in with Microsoft again in the settings."],
  [/Die Anmeldung konnte nicht automatisch erneuert werden\. Bitte erneut anmelden oder offline spielen\./g, "The sign-in could not be renewed automatically. Please sign in again or play offline."],
  [/Microsoft-Anmeldung nach 5 Minuten abgelaufen\. Bitte erneut versuchen\./g, "Microsoft sign-in timed out after 5 minutes. Please try again."],
  [/Microsoft-Anmeldung abgebrochen: Sicherheitsprüfung \(state\) fehlgeschlagen\./g, "Microsoft sign-in cancelled: security check (state) failed."],
  [/Microsoft-Anmeldung fehlgeschlagen: /g, "Microsoft sign-in failed: "],
  [/Microsoft-Anmeldeseite konnte nicht geöffnet werden: /g, "Could not open the Microsoft sign-in page: "],
  [/Microsoft-Token-Endpunkt nicht erreichbar: /g, "Microsoft token endpoint not reachable: "],
  [/Keine Minecraft-Java-Berechtigung für dieses Konto gefunden\./g, "This account does not own Minecraft: Java Edition."],
  [/Minecraft-Berechtigung konnte nicht geprüft werden\./g, "Could not check Minecraft ownership."],
  [/Minecraft-Profil nicht verfügbar\./g, "Minecraft profile not available."],
  [/Anmeldung konnte nicht gespeichert werden: /g, "Could not save the sign-in: "],

  // Skins
  [/Dein Skin wurde an dein Minecraft-Profil übertragen! Es kann einen Moment dauern, bis er überall sichtbar ist\./g, "Your skin has been applied to your Minecraft profile! It may take a moment to show up everywhere."],
  [/Minecraft hat den Skin-Upload abgelehnt/g, "Minecraft rejected the skin upload"],
  [/Die Skin-Datei ist leer oder grösser als 2 MB\./g, "The skin file is empty or larger than 2 MB."],
  [/Bitte eine gültige PNG-Skin-Datei auswählen\./g, "Please choose a valid PNG skin file."],
  [/Ungültiges Skin-Modell\. Wähle Classic oder Slim\./g, "Invalid skin model. Choose Classic or Slim."],

  // Offline
  [/Offline-Spielername: 1 bis 16 Zeichen, nur A-Z, 0-9 und _ erlaubt\./g, "Offline player name: 1 to 16 characters, only A-Z, 0-9 and _ allowed."],
  [/Offline-Modus: Datei fehlt oder ist beschädigt: (.+?)\. Starte dieses Profil einmal mit Internetverbindung, damit alle Spieldateien geladen werden\./g, "Offline mode: file is missing or damaged: $1. Launch this profile once with an internet connection so all game files are downloaded."],
  [/Offline-Modus: Java (\d+) ist noch nicht installiert\. Starte das Profil einmal online\./g, "Offline mode: Java $1 is not installed yet. Launch the profile online once."],
  [/Offline-Modus: Minecraft (\S+) wurde noch nicht installiert\. Starte das Profil einmal online\./g, "Offline mode: Minecraft $1 has not been installed yet. Launch the profile online once."],

  // Mods & Modpacks
  [/(.+?) installiert\. Zusätzlich wurden (\d+) erforderliche Abhängigkeit\(en\) automatisch installiert\./g, "$1 installed. $2 required dependenc(y/ies) were installed automatically as well."],
  [/(.+?) installiert\. Alle erforderlichen Abhängigkeiten waren bereits vorhanden oder nicht nötig\./g, "$1 installed. All required dependencies were already present or not needed."],
  [/(.+?) wurde heruntergeladen nach (.+)/g, "$1 was downloaded to $2"],
  [/Modpack installiert: (\d+) Dateien und Overrides\. Bitte Loader und Minecraft-Version des Packs im Profil passend einstellen\./g, "Modpack installed: $1 files and overrides. Please set the pack's loader and Minecraft version in the profile."],
  [/Keine passende Version für erforderliche Abhängigkeit (\S+) gefunden\./g, "No matching version found for required dependency $1."],
  [/Keine passende Version gefunden/g, "No matching version found"],
  [/Keine Download-Datei gefunden/g, "No download file found"],

  // Java & Downloads
  [/Java (\d+) konnte nicht heruntergeladen werden: /g, "Java $1 could not be downloaded: "],
  [/Die heruntergeladene Java-Laufzeit \((.+?)\) lässt sich nicht starten\./g, "The downloaded Java runtime ($1) cannot be started."],
  [/Java wurde heruntergeladen, aber java ausführbar nicht gefunden/g, "Java was downloaded, but no java executable was found"],
  [/Java konnte nicht gestartet werden: /g, "Java could not be started: "],
  [/Minecraft konnte nicht gestartet werden/g, "Minecraft could not be started"],
  [/Download fehlgeschlagen: /g, "Download failed: "],
  [/SHA1-Prüfung fehlgeschlagen für /g, "SHA1 check failed for "],
  [/Datei fehlt und hat keine Download-Adresse: /g, "File is missing and has no download address: "],
  [/Minecraft (\S+) ist im Mojang-Manifest nicht vorhanden/g, "Minecraft $1 is not listed in the Mojang manifest"],
  [/Fabric-Metadaten konnten nicht geladen werden: /g, "Could not load Fabric metadata: "],
  [/Installer-Download: /g, "Installer download: "],

  [/Profil (.+?) wird vorbereitet…/g, "Preparing profile $1…"],
  [/Dieses Microsoft-Konto hat noch kein Xbox-Profil\. Melde dich einmal auf xbox\.com an und versuche es erneut\./g, "This Microsoft account has no Xbox profile yet. Sign in once at xbox.com and try again."],
  [/Kinderkonto: Ein Erwachsener muss das Konto erst in der Microsoft-Familie freigeben\./g, "Child account: an adult has to allow it in Microsoft Family first."],
  [/Modpack installiert: (\d+) Dateien und Overrides\./g, "Modpack installed: $1 files and overrides."],
  [/Profil auf Minecraft (\S+) \((\S+)\) umgestellt/g, "Profile switched to Minecraft $1 ($2)"],
  [/ – bitte «Loader reparieren» klicken/g, " – please click “Repair loader”"],
  [/Offline-Modus: Datei fehlt oder ist beschädigt: (.+?)\. Starte/g, "Offline mode: file is missing or damaged: $1. Launch"],
  [/Minecraft läuft bereits\./g, "Minecraft is already running."],
  [/Profil-Name fehlt\./g, "Profile name is missing."],
];

function translateMc(message, lang) {
  if (lang !== 'en' || !message) return message;
  let out = String(message);
  for (const [pattern, replacement] of BACKEND_EN) out = out.replace(pattern, replacement);
  return out;
}

module.exports = { translateMc };
