// Englische Fassungen der Meldungen aus dem Hauptprozess.
// Die Module werfen deutsche Fehler; bei Sprache „en“ werden sie hier übersetzt.
const ERRORS_EN = [
  [/^Anmeldung abgebrochen\.$/, 'Sign-in cancelled.'],
  [/^Bitte Profil-Link oder SteamID eingeben\.$/, 'Please enter a profile link or SteamID.'],
  [/^Bitte zuerst Steam verbinden\.$/, 'Please connect Steam first.'],
  [/^Das Spiel ist nicht installiert\.$/, 'The game is not installed.'],
  [/^Das ist kein gültiges Steam-Token.*/, 'That is not a valid Steam token. Copy the whole page or the value of "webapi_token".'],
  [/^Das sieht nicht nach einem Steam-Profil-Link aus\.$/, 'That doesn’t look like a Steam profile link.'],
  [/^EA-Anmeldung nicht abgeschlossen.*/, 'EA sign-in not completed. Please try again and wait until the window closes by itself.'],
  [/^EA-Sitzung abgelaufen.*/, 'EA session expired – please sign in again under Accounts.'],
  [/^Ein Steam Web API Key hat 32 Zeichen.*/, 'A Steam Web API key has 32 characters (0–9, A–F).'],
  [/^Familienbibliothek: bitte neu verbinden\.$/, 'Family library: please reconnect.'],
  [/^Für dieses Spiel ist kein Startbefehl bekannt\.$/, 'No launch command is known for this game.'],
  [/^GOG-Sitzung abgelaufen.*/, 'GOG session expired – please sign in again.'],
  [/^Keine SteamID erhalten\.$/, 'No SteamID received.'],
  [/^Nur https-Links\.$/, 'Only https links.'],
  [/^Spiel nicht gefunden\.$/, 'Game not found.'],
  [/^Steam hat die Anmeldung nicht bestätigt\.$/, 'Steam did not confirm the sign-in.'],
  [/^Steam lehnt den API Key ab.*/, 'Steam rejects the API key – please check it.'],
  [/^Steam-Token abgelaufen.*/, 'Steam token expired – reconnect the family library.'],
  [/^Ubisoft-Sitzung abgelaufen.*/, 'Ubisoft session expired – please sign in again.'],
  [/^Ubisoft: bitte neu anmelden.*/, 'Ubisoft: please sign in again (and tick “Stay signed in”).'],
  [/^Unbekannter Launcher\.$/, 'Unknown launcher.'],
  [/^Verbunden, aber Steam liefert 0 Spiele.*/, 'Connected, but Steam returns 0 games. In Steam, set Profile → Privacy → “Game details” to Public, then sync.'],
  [/^Verbunden, aber keine geteilten Spiele gefunden.*/, 'Connected, but no shared games found. Are you in a Steam family and do the others share their library?'],
  [/^EA: unerwartete Antwort \((\d+)\)$/, 'EA: unexpected response ($1)'],
  [/^Kein Steam-Profil „(.*)“ gefunden\.$/, 'No Steam profile “$1” found.'],
  [/^Steam API: (\d+) \(API-Key prüfen\)$/, 'Steam API: $1 (check API key)'],
  [/^Steam Familie: (\d+)$/, 'Steam family: $1'],
  [/^EA-Anmeldung abgelehnt \((.*)\)\.$/, 'EA rejected the sign-in ($1).'],
  [/^EA hat keinen Anmeldecode geliefert\.$/, 'EA did not return a sign-in code.'],
  [/^EA: PC-Kennung konnte nicht erstellt werden \((.*)\)\.$/, 'EA: could not create the PC signature ($1).'],
  [/^Zeitüberschreitung – keine Antwort vom Server\.$/, 'Timed out – no response from the server.'],
];

function translateOne(text) {
  for (const [re, en] of ERRORS_EN) if (re.test(text)) return text.replace(re, en);
  return null;
}

function translateError(msg, lang) {
  if (lang !== 'en') return msg;
  // Mehrere Fehler (Sync) sind mit „ · “ verbunden und haben ein Präfix wie „EA: …“
  return msg.split(' · ').map((part) => {
    const whole = translateOne(part);
    if (whole) return whole;
    const m = part.match(/^([\w -]+): (.*)$/);
    if (m) {
      const body = translateOne(m[2]);
      if (body) return `${m[1].replace('Steam-Familie', 'Steam family')}: ${body}`;
    }
    return part;
  }).join(' · ');
}

module.exports = { translateError };
