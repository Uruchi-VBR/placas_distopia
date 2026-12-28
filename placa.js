// Geometría de la placa. Medidas en mm. triangula(contorno, huecos) la aporta la página.
const Z0 = 1.6, Z1 = 2.4, DY = PLACA.dy;
// Franja libre de cada línea: base habitual, altura habitual, límites y ancho máximo
const FRANJA = {
  1: { base: -3 + DY, cap: 3.9, lo: -3.95 + DY, hi: 1.35 + DY, ancho: 31, min: 2 },
  3: { base: -10.15 + DY, cap: 2.45, lo: -10.8 + DY, hi: -6.85 + DY, ancho: 27, min: 1.5 }
};
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const BASE_V = new Int32Array(bytes(PLACA.v)), BASE_T = new Uint16Array(bytes(PLACA.t));

// Perfil izquierdo y derecho de una letra por alturas, para que dos vecinas no se toquen
const FILA = 60, FMIN = -30, NF = 90;
function perfil(g) {
  if (g.p) return g.p;
  const l = Array(NF).fill(Infinity), r = Array(NF).fill(-Infinity);
  for (const pol of g[1]) {
    const a = pol[0], n = a.length;
    for (let i = 0; i < n; i += 2) {
      const x0 = a[i], y0 = a[i + 1], x1 = a[(i + 2) % n], y1 = a[(i + 3) % n];
      const m = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 20));
      for (let k = 0; k <= m; k++) {
        const x = x0 + (x1 - x0) * k / m, f = Math.floor((y0 + (y1 - y0) * k / m) / FILA) - FMIN;
        for (let j = f - 1; j <= f + 1; j++) if (j >= 0 && j < NF) { l[j] = Math.min(l[j], x); r[j] = Math.max(r[j], x); }
      }
    }
  }
  return g.p = { l, r };
}
const tabla = F => F.kt || (F.kt = Object.fromEntries(Object.entries(F.k).map(([a, o]) => {
  const m = {}; for (const d in o) for (const c of o[d]) m[c] = +d; return [a, m];
})));

function linea(txt, n) {
  const F = n === 1 ? PLACA.f1 : PLACA.f3, B = FRANJA[n], K = tabla(F), faltan = new Set(), pon = [];
  let x = 0, prev = null, der = Array(NF).fill(-Infinity);
  for (const c of txt.normalize('NFC').replace(/\s+/g, ' ').trim()) {
    if (c === ' ') { x += F.space + F.track; prev = null; continue; }
    const g = Object.hasOwn(F.g, c) ? F.g[c] : null;
    if (!g) { faltan.add(c); continue; }
    if (prev) x += K[prev]?.[c] || 0;
    const p = perfil(g), hueco = 0.14 / B.cap * F.q;
    for (let i = 0; i < NF; i++) if (p.l[i] < Infinity && der[i] > -Infinity) x = Math.max(x, der[i] + hueco - p.l[i]);
    pon.push([g, x]);
    for (let i = 0; i < NF; i++) if (p.r[i] > -Infinity) der[i] = Math.max(der[i], x + p.r[i]);
    x += g[0] + F.track; prev = c;
  }
  if (!pon.length) return { letras: [], faltan, cap: 0 };
  let x0 = Infinity, x1 = -Infinity, y0 = 0, y1 = 0;
  for (const [g, gx] of pon) for (const pol of g[1]) for (let i = 0; i < pol[0].length; i += 2) {
    x0 = Math.min(x0, gx + pol[0][i]); x1 = Math.max(x1, gx + pol[0][i]);
    y0 = Math.min(y0, pol[0][i + 1]); y1 = Math.max(y1, pol[0][i + 1]);
  }
  const cap = Math.min(B.cap, B.ancho / (x1 - x0) * F.q, (B.hi - B.lo) / (y1 - y0) * F.q), s = cap / F.q;
  let base = B.base + (B.cap - cap) * 0.42;
  base = Math.max(base, B.lo - y0 * s);
  base = Math.min(base, B.hi - y1 * s);
  const cx = (x0 + x1) / 2;
  const letras = pon.flatMap(([g, gx]) => g[1].map(pol => pol.map(r => {
    const o = []; for (let i = 0; i < r.length; i += 2) o.push([(r[i] + gx - cx) * s, r[i + 1] * s + base]); return o;
  })));
  return { letras, faltan, cap, base, ancho: (x1 - x0) * s, pequena: cap < B.min };
}

// Filetes con rombo a los lados de la última línea, si queda sitio
function filetes(l) {
  if (!l.cap) return [];
  const a = l.ancho / 2 + 1, b = 13.8, y = l.base + l.cap * 0.42;
  if (b - a < 2.4) return [];
  const c = (a + b) / 2, m = 0.24, sup = [[a, 0.1], [a + 0.12, 0.2], [c - 0.52, m], [c, 0.62], [c + 0.52, m], [b - 0.12, 0.2], [b, 0.1]];
  const p = [...sup.map(q => [q[0], y - q[1]]), ...sup.toReversed().map(q => [q[0], y + q[1]])];
  return [[p], [p.map(q => [-q[0], q[1]]).reverse()]];
}

const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

function placa(t1, t3, triangula) {
  const l1 = linea(t1, 1), l3 = linea(t3, 3), V = Array.from(BASE_V), T = Array.from(BASE_T);
  const nuevo = (r, z) => r.map(p => { V.push(Math.round(p[0] * 1e4), Math.round(p[1] * 1e4), Math.round(z * 1e4)); return V.length / 3 - 1; });
  const xy = l => l.map(i => [V[3 * i] / 1e4, V[3 * i + 1] / 1e4]);
  const tapa = (fuera, huecos) => {
    const ids = [...fuera, ...huecos.flat()];
    for (const [a, b, c] of triangula(xy(fuera), huecos.map(xy))) {
      const i = ids[a], j = ids[b], k = ids[c];
      const s = (V[3 * j] - V[3 * i]) * (V[3 * k + 1] - V[3 * i + 1]) - (V[3 * k] - V[3 * i]) * (V[3 * j + 1] - V[3 * i + 1]);
      s >= 0 ? T.push(i, j, k) : T.push(i, k, j);
    }
  };
  const pies = [];
  for (const pol of [...l1.letras, ...l3.letras, ...filetes(l3)]) {
    const an = pol.map((r, i) => (area(r) > 0) === (i === 0) ? r : r.toReversed());
    const ab = an.map(r => nuevo(r, Z0)), ar = an.map(r => nuevo(r, Z1));
    ab.forEach((r, k) => r.forEach((i, n) => {
      const m = (n + 1) % r.length;
      T.push(i, r[m], ar[k][m], i, ar[k][m], ar[k][n]);
    }));
    tapa(ar[0], ar.slice(1));
    ab.slice(1).forEach(r => tapa(r, []));
    pies.push(ab[0]);
  }
  tapa(PLACA.loops[0], [...PLACA.loops.slice(1), ...pies]);
  return { V, T, l1, l3, cerrada: cerrada(T) };
}

// Cada arista debe usarse una vez en cada sentido
function cerrada(T) {
  const m = new Map(), N = 1 << 20;
  for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = T[i + k], b = T[i + (k + 1) % 3], key = a * N + b;
    if (a === b || m.has(key)) return false;
    m.set(key, 1);
  }
  for (const k of m.keys()) if (!m.has((k % N) * N + Math.floor(k / N))) return false;
  return true;
}

function stl({ V, T }) {
  const n = T.length / 3, b = new ArrayBuffer(84 + 50 * n), d = new DataView(b);
  d.setUint32(80, n, true);
  for (let i = 0, o = 84; i < n; i++, o += 50) {
    const p = [0, 1, 2].map(k => [0, 1, 2].map(c => V[3 * T[3 * i + k] + c] / 1e4));
    const u = p[1].map((v, c) => v - p[0][c]), w = p[2].map((v, c) => v - p[0][c]);
    const q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...q) || 1;
    [...q.map(v => v / L), ...p.flat()].forEach((v, k) => d.setFloat32(o + 4 * k, v, true));
  }
  return b;
}
