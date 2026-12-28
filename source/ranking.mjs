// Ranks Mexico's rivers from most polluted to cleanest with CONAGUA's station file (RENAMECA, 2012-2025).
// Index per station: mean of the official quality classes of BOD5, COD, suspended solids, fecal coliforms and E. coli
// (Excelente 0 ... Fuertemente contaminada 100). River index: mean of its stations.
import fs from 'fs';
import zlib from 'zlib';

function readXlsx(file) { // first sheet only, no dependencies
  const b = fs.readFileSync(file); let e = b.length - 22; while (b.readUInt32LE(e) !== 0x06054b50) e--;
  const files = {}; for (let p = b.readUInt32LE(e + 16), n = b.readUInt16LE(e + 10); n--;) {
    const nl = b.readUInt16LE(p + 28), name = b.toString('utf8', p + 46, p + 46 + nl), size = b.readUInt32LE(p + 20), at = b.readUInt32LE(p + 42), method = b.readUInt16LE(p + 10);
    files[name] = () => { const s = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), d = b.subarray(s, s + size); return (method ? zlib.inflateRawSync(d) : d).toString('utf8'); };
    p += 46 + nl + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32); }
  const un = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const ss = [...files['xl/sharedStrings.xml']().matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => un([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('')));
  const rows = [...files['xl/worksheets/sheet1.xml']().matchAll(/<row [^>]*?>([\s\S]*?)<\/row>/g)].map(r => { const o = [];
    for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { let i = 0; for (const ch of c[1]) i = i * 26 + ch.charCodeAt(0) - 64; const v = (c[3] || '').match(/<v>([\s\S]*?)<\/v>/); o[i - 1] = v ? (/t="s"/.test(c[2]) ? ss[+v[1]] : un(v[1])) : ''; }
    return o; });
  const [h, ...rest] = rows; return rest.map(r => Object.fromEntries(h.map((k, i) => [k, String(r[i] ?? '').trim()])));
}

const CLASS = { 'Excelente': 0, 'Buena calidad': 25, 'Aceptable': 50, 'Contaminada': 75, 'Fuertemente contaminada': 100 };
export const MIN_STATIONS = 5;
const LINK = 90; // km: same name but farther apart than this = a different river
const LONG = { LERMA: 1e4, BRAVO: 1e4, 'GRANDE DE SANTIAGO': 400, CONCHOS: 200, BALSAS: 250, YAQUI: 200, NAZAS: 200, USUMACINTA: 250, GRIJALVA: 250 };
const ACCENT = { PANUCO: 'Pánuco', CULIACAN: 'Culiacán', PESQUERIA: 'Pesquería', TOMATLAN: 'Tomatlán', PILON: 'Pilón', GONZALEZ: 'González', TAMESI: 'Tamesí', LAJA: 'Laja', COATAN: 'Coatán', CAHOACAN: 'Cahoacán', CIHUATLAN: 'Cihuatlán', 'SANTA MARIA': 'Santa María', 'EL MARQUES': 'El Marqués', TEHUANTEPEC: 'Tehuantepec' };
const STATE = { 'COAHUILA DE ZARAGOZA': 'Coahuila', 'MICHOACÁN DE OCAMPO': 'Michoacán', 'VERACRUZ DE IGNACIO DE LA LLAVE': 'Veracruz', 'PUEBLA DE ZARAGOZA': 'Puebla', 'QUERÉTARO ARTEAGA': 'Querétaro' };
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const title = s => s.toLowerCase().replace(/(^|[\s(-])(\p{L})/gu, (m, a, c) => a + c.toUpperCase()).replace(/ (De|Del|La|Las|Los|El|Y) /g, m => m.toLowerCase());
const km = (a, b) => Math.hypot((a.lon - b.lon) * 111 * Math.cos((a.lat + b.lat) * Math.PI / 360), (a.lat - b.lat) * 111);

export function rankRivers(file) {
  const names = {}, by = {}; let skipped = 0;
  for (const r of readXlsx(file)) {
    if (!/^R[IÍ]O\s+\S/.test(r['CUERPO DE AGUA'])) continue;
    const s = { id: r['CLAVE SITIO'], site: r['NOMBRE DEL SITIO'], state: STATE[r.ESTADO] || title(r.ESTADO), lat: +r.LATITUD, lon: +r.LONGITUD, light: r.SEMAFORO };
    const c = ['CALIDAD_DBO', 'CALIDAD_DQO', 'CALIDAD_SST', 'CALIDAD_COLI_FEC', 'CALIDAD_E_COLI'].map(k => CLASS[r[k]]);
    // needs organic matter and fecal bacteria measured; otherwise a station can look clean only for lack of data
    if ((c[0] == null && c[1] == null) || (c[3] == null && c[4] == null) || !s.lat || !s.lon) { skipped++; continue; }
    const v = c.filter(x => x != null); s.idx = v.reduce((a, b) => a + b) / v.length;
    const raw = r['CUERPO DE AGUA'].replace(/^R[IÍ]O\s+/, '').replace(/\s+/g, ' '); let k = plain(raw); if (k === 'SANTIAGO' && /JALISCO|NAYARIT/.test(r.ESTADO)) k = 'GRANDE DE SANTIAGO'; if (k === 'LA LAJA' && r.ESTADO === 'GUANAJUATO') k = 'LAJA'; // same river, two spellings
    if (!names[k] || raw !== plain(raw)) names[k] = raw; (by[k] ||= []).push(s);
  }
  const out = [];
  for (const [k, all] of Object.entries(by)) { const left = all.slice();
    while (left.length) { const g = [left.pop()]; for (let i = 0; i < g.length; i++) for (let j = left.length; j--;) if (km(g[i], left[j]) <= (LONG[k] || LINK)) g.push(...left.splice(j, 1));
      if (g.length < MIN_STATIONS) continue;
      const n = {}; g.forEach(s => n[s.state] = (n[s.state] || 0) + 1); const lit = g.filter(s => s.light);
      out.push({ key: k, name: 'Río ' + (k === 'GRANDE DE SANTIAGO' ? 'Santiago' : ACCENT[k] || title(names[k])), states: Object.entries(n).sort((a, b) => b[1] - a[1]).map(x => x[0]),
        idx: g.reduce((a, s) => a + s.idx, 0) / g.length, n: g.length, red: lit.filter(s => s.light === 'ROJO').length, yellow: lit.filter(s => s.light === 'AMARILLO').length, green: lit.filter(s => s.light === 'VERDE').length, stations: g }); } }
  out.sort((a, b) => b.idx - a.idx || b.red / b.n - a.red / a.n); return { rivers: out, skipped };
}
