// „pc_sign“ der EA app: signierte Kennung des PCs, die EA bei der Anmeldung verlangt.
// Nachgebaut nach der Open-Source-Integration „galaxy-integration-ead“ (GOG Galaxy).
const crypto = require('crypto');
const os = require('os');
const { execFile } = require('child_process');

const SIGN_KEYS = { v1: 'ISa3dpGOc8wW7Adn4auACSQmaccrOyR2', v2: 'nt5FfJbdPzNcl2pkC3zgjO43Knvscxft' };

const PS_SCRIPT = `
$ErrorActionPreference = "SilentlyContinue"
$bios = Get-CimInstance Win32_BIOS | Select-Object -First 1
$bb = Get-CimInstance Win32_BaseBoard | Select-Object -First 1
$os = Get-CimInstance Win32_OperatingSystem | Select-Object -First 1
$gpu = Get-CimInstance Win32_VideoController | Where-Object { $_.PNPDeviceID -match "DEV_[0-9A-F]+" } | Select-Object -First 1
$disk = Get-CimInstance Win32_DiskDrive | Select-Object -First 1
$nic = Get-CimInstance Win32_NetworkAdapter -Filter "PhysicalAdapter=True AND NetEnabled=True" | Where-Object { $_.MACAddress -and $_.ServiceName -notmatch "vmnetadapter|vboxnetadp|ndisip|tap|hyperv|loopback" } | Select-Object -First 1
$gid = 0
if ($gpu -and $gpu.PNPDeviceID -match "DEV_([0-9A-Fa-f]+)") { $gid = [Convert]::ToInt32($Matches[1], 16) }
$mac = ""
if ($nic -and $nic.MACAddress) { $mac = "$" + ($nic.MACAddress -replace "[:\\-]", "").ToLower() }
$osi = "1970-01-0100:00:00.000000000+0000"
try { $w = ([wmiclass]"Win32_OperatingSystem").GetInstances() | Select-Object -First 1; if ($w) { $osi = $w.InstallDate } } catch {}
function V($x) { if ($x) { "$x".Trim() } else { "None" } }
[ordered]@{ bbm = V $bios.Manufacturer; bsn = V $bios.SerialNumber; gid = $gid; hsn = V $disk.SerialNumber; mac = $mac; mbm = V $bb.Manufacturer; msn = V $bb.SerialNumber; osi = $osi; osn = V $os.SerialNumber } | ConvertTo-Json -Compress
`;

let cache = null;

function hardware() {
  if (cache) return Promise.resolve(cache);
  return new Promise((resolve) => {
    const encoded = Buffer.from(PS_SCRIPT, 'utf16le').toString('base64');
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { windowsHide: true, timeout: 20000 }, (err, stdout) => {
        let hw = {};
        try { hw = JSON.parse(String(stdout).trim()); } catch { /* Fallback unten */ }
        if (!hw.mac) {
          const nic = Object.values(os.networkInterfaces()).flat().find((n) => n && !n.internal && n.mac && n.mac !== '00:00:00:00:00:00');
          if (nic) hw.mac = '$' + nic.mac.replace(/:/g, '').toLowerCase();
        }
        cache = {
          bbm: hw.bbm || 'None', bsn: hw.bsn || 'None', gid: Number(hw.gid) || 0, hsn: hw.hsn || 'None',
          mac: hw.mac || '', mbm: hw.mbm || 'None', msn: hw.msn || 'None',
          osi: hw.osi || '1970-01-0100:00:00.000000000+0000', osn: hw.osn || 'None',
        };
        resolve(cache);
      });
  });
}

function fnv1a64(str) {
  let h = 0xcbf29ce484222325n;
  for (const byte of Buffer.from(str, 'utf8')) {
    h ^= BigInt(byte);
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return h.toString();
}

const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// Wie Pythons json.dumps: Nicht-ASCII-Zeichen als \uXXXX
const asciiJson = (obj) => JSON.stringify(obj).replace(/[\u007f-￿]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

function timestamp() {
  const d = new Date();
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}:${p(d.getUTCMilliseconds(), 3)}`;
}

async function pcSign() {
  const hw = await hardware();
  const sv = Math.random() < 0.5 ? 'v1' : 'v2';
  const midParts = [hw.mbm, hw.msn, hw.bbm, hw.bsn, hw.osi, hw.osn];
  if (hw.mac) midParts.push(hw.mac);
  const data = { av: 'v1', bsn: hw.bsn, gid: hw.gid, hsn: hw.hsn, mid: fnv1a64(midParts.join('')), msn: hw.msn, sv, ts: timestamp() };
  if (hw.mac) data.mac = hw.mac;
  const payload = b64url(Buffer.from(asciiJson(data)));
  const sig = crypto.createHmac('sha256', SIGN_KEYS[sv]).update(payload).digest();
  return `${payload}.${b64url(sig)}`;
}

module.exports = { pcSign, fnv1a64, b64url, asciiJson };
