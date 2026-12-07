// Minimaler Parser für Valves KeyValues-Format (.vdf / .acf)
function parseVdf(text) {
  const tokens = [];
  const re = /"((?:\\.|[^"\\])*)"|(\{)|(\})|\/\/[^\n]*/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1] !== undefined) tokens.push({ t: 's', v: m[1].replace(/\\\\/g, '\\').replace(/\\"/g, '"') });
    else if (m[2]) tokens.push({ t: '{' });
    else if (m[3]) tokens.push({ t: '}' });
  }
  let i = 0;
  function obj() {
    const o = {};
    while (i < tokens.length) {
      const tk = tokens[i++];
      if (tk.t === '}') return o;
      if (tk.t !== 's') continue;
      const next = tokens[i++];
      if (!next) break;
      if (next.t === '{') o[tk.v] = obj();
      else if (next.t === 's') o[tk.v] = next.v;
    }
    return o;
  }
  return obj();
}

module.exports = { parseVdf };
