// Reglas completas del ajedrez y un rival. Tablero de 64 casillas: 0 es a8, 63 es h1. Blancas en mayúscula.
export const INICIO = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const fila = (c) => c >> 3, col = (c) => c & 7, blanca = (p) => p < 'a';
export const nombre = (c) => 'abcdefgh'[col(c)] + (8 - fila(c));
const casilla = (n) => (8 - n[1]) * 8 + 'abcdefgh'.indexOf(n[0]);
export function leerFen(fen) {
  const [tab, turno, enroque, paso, medio = 0] = fen.split(' ');
  return { t: [...tab.replace(/\//g, '').replace(/\d/g, (n) => '.'.repeat(n))], blancas: turno === 'w', enroque: enroque === '-' ? '' : enroque, paso: paso === '-' ? -1 : casilla(paso), medio: Number(medio) };
}
export const clave = (e) => `${e.t.join('')}${e.blancas}${e.enroque}${e.paso >= 0 && jugadas(e).some((j) => j.alPaso) ? e.paso : ''}`;
const SALTOS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], RECTAS = [[-1, 0], [1, 0], [0, -1], [0, 1]], DIAGONALES = [[-1, -1], [-1, 1], [1, -1], [1, 1]], TODAS = [...RECTAS, ...DIAGONALES];
const RAYOS = { b: DIAGONALES, r: RECTAS, q: TODAS };
const dentro = (f, c) => f >= 0 && f < 8 && c >= 0 && c < 8;

export function atacada(t, c, porBlancas) {
  const f = fila(c), k = col(c), es = (ff, cc, ps) => { if (!dentro(ff, cc)) return false; const p = t[ff * 8 + cc]; return p !== '.' && blanca(p) === porBlancas && ps.includes(p.toLowerCase()); };
  const d = porBlancas ? 1 : -1;
  if (es(f + d, k - 1, 'p') || es(f + d, k + 1, 'p')) return true;
  if (SALTOS.some(([a, b]) => es(f + a, k + b, 'n')) || TODAS.some(([a, b]) => es(f + a, k + b, 'k'))) return true;
  for (const [ds, ps] of [[RECTAS, 'rq'], [DIAGONALES, 'bq']]) for (const [a, b] of ds) {
    let ff = f + a, cc = k + b;
    while (dentro(ff, cc)) { if (t[ff * 8 + cc] !== '.') { if (es(ff, cc, ps)) return true; break; } ff += a; cc += b; }
  }
  return false;
}
export const enJaque = (e, blancas = e.blancas) => atacada(e.t, e.t.indexOf(blancas ? 'K' : 'k'), !blancas);

function* tentativas(e, soloCapturas) {
  const { t, blancas } = e;
  for (let c = 0; c < 64; c++) {
    const p = t[c];
    if (p === '.' || blanca(p) !== blancas) continue;
    const f = fila(c), k = col(c), tipo = p.toLowerCase();
    if (tipo === 'p') {
      const d = blancas ? -1 : 1, corona = f + d === 0 || f + d === 7;
      const poner = function* (a, extra) { if (corona) for (const x of 'qrbn') yield { de: c, a, corona: x, ...extra }; else yield { de: c, a, ...extra }; };
      if (t[(f + d) * 8 + k] === '.' && (!soloCapturas || corona)) {
        yield* poner((f + d) * 8 + k);
        if (f === (blancas ? 6 : 1) && t[(f + 2 * d) * 8 + k] === '.' && !soloCapturas) yield { de: c, a: (f + 2 * d) * 8 + k, doble: true };
      }
      for (const cc of [k - 1, k + 1]) {
        if (!dentro(f + d, cc)) continue;
        const a = (f + d) * 8 + cc, o = t[a];
        if (o !== '.' && blanca(o) !== blancas) yield* poner(a, { come: o });
        else if (a === e.paso) yield { de: c, a, come: blancas ? 'p' : 'P', alPaso: true };
      }
      continue;
    }
    for (const [df, dc] of tipo === 'n' ? SALTOS : tipo === 'k' ? TODAS : RAYOS[tipo]) {
      let ff = f + df, cc = k + dc;
      while (dentro(ff, cc)) {
        const a = ff * 8 + cc, o = t[a];
        if (o === '.') { if (!soloCapturas) yield { de: c, a }; } else { if (blanca(o) !== blancas) yield { de: c, a, come: o }; break; }
        if (tipo === 'n' || tipo === 'k') break;
        ff += df; cc += dc;
      }
    }
    if (tipo === 'k' && !soloCapturas && !atacada(t, c, !blancas)) {
      if (e.enroque.includes(blancas ? 'K' : 'k') && t[c + 1] === '.' && t[c + 2] === '.' && !atacada(t, c + 1, !blancas)) yield { de: c, a: c + 2, enroque: true };
      if (e.enroque.includes(blancas ? 'Q' : 'q') && t[c - 1] === '.' && t[c - 2] === '.' && t[c - 3] === '.' && !atacada(t, c - 1, !blancas)) yield { de: c, a: c - 2, enroque: true };
    }
  }
}
const PIERDE = { 0: 'q', 4: 'kq', 7: 'k', 56: 'Q', 60: 'KQ', 63: 'K' };
export function mover(e, j) {
  const t = [...e.t], p = t[j.de];
  t[j.de] = '.'; t[j.a] = j.corona ? (e.blancas ? j.corona.toUpperCase() : j.corona) : p;
  if (j.alPaso) t[j.a + (e.blancas ? 8 : -8)] = '.';
  if (j.enroque) { const corto = j.a > j.de, de = corto ? j.a + 1 : j.a - 2, a = corto ? j.a - 1 : j.a + 1; t[a] = t[de]; t[de] = '.'; }
  const quita = (PIERDE[j.de] ?? '') + (PIERDE[j.a] ?? '');
  return { t, blancas: !e.blancas, enroque: quita && e.enroque ? [...e.enroque].filter((x) => !quita.includes(x)).join('') : e.enroque, paso: j.doble ? (j.de + j.a) / 2 : -1, medio: p.toLowerCase() === 'p' || j.come ? 0 : e.medio + 1 };
}
export function jugadas(e, soloCapturas = false) {
  const salen = [];
  for (const j of tentativas(e, soloCapturas)) if (!enJaque(mover(e, j), e.blancas)) salen.push(j);
  return salen;
}
/** null si sigue; si no: 'mate', 'ahogado', 'cincuenta', 'repeticion' o 'material'. */
export function final(e, historia = []) {
  if (!jugadas(e).length) return enJaque(e) ? 'mate' : 'ahogado';
  if (e.medio >= 100) return 'cincuenta';
  if (historia.length) { const k = clave(e); if (historia.filter((x) => x === k).length >= 3) return 'repeticion'; }
  const menores = e.t.map((p, i) => [p.toLowerCase(), i]).filter(([p]) => p !== '.' && p !== 'k');
  if (!menores.length || (menores.length === 1 && 'bn'.includes(menores[0][0])) || (menores.every(([p]) => p === 'b') && new Set(menores.map(([, i]) => (fila(i) + col(i)) % 2)).size === 1)) return 'material';
  return null;
}
/** Notación en español: R rey, D dama, T torre, A alfil, C caballo. */
export function notacion(e, j) {
  if (j.enroque) return (j.a > j.de ? 'O-O' : 'O-O-O') + remate(e, j);
  const p = e.t[j.de].toLowerCase(), L = { k: 'R', q: 'D', r: 'T', b: 'A', n: 'C', p: '' };
  let quien = L[p];
  if (p === 'p') quien = j.come ? nombre(j.de)[0] : '';
  else { const otros = jugadas(e).filter((x) => x.a === j.a && x.de !== j.de && e.t[x.de] === e.t[j.de]); if (otros.length) quien += otros.every((x) => col(x.de) !== col(j.de)) ? nombre(j.de)[0] : otros.every((x) => fila(x.de) !== fila(j.de)) ? nombre(j.de)[1] : nombre(j.de); }
  return `${quien}${j.come ? 'x' : ''}${nombre(j.a)}${j.corona ? `=${L[j.corona]}` : ''}${remate(e, j)}`;
}
const remate = (e, j) => { const d = mover(e, j); return enJaque(d) ? (jugadas(d).length ? '+' : '#') : ''; };

/* ---------- Rival ---------- */
const VALOR = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const lista = (s) => s.trim().split(/\s+/).map(Number);
const LUGAR = { // desde el lado de las blancas
  p: lista('0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0'),
  n: lista('-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50'),
  b: lista('-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20'),
  r: lista('0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0'),
  q: lista('-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20'),
  k: lista('-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20'),
};
const REY_FINAL = lista('-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50');
function evaluar(e) {
  let s = 0, fuerza = 0;
  for (const p of e.t) if (p !== '.') fuerza += VALOR[p.toLowerCase()];
  for (let i = 0; i < 64; i++) {
    const p = e.t[i];
    if (p === '.') continue;
    const k = p.toLowerCase(), b = blanca(p), tabla = k === 'k' && fuerza < 2600 ? REY_FINAL : LUGAR[k];
    s += (b ? 1 : -1) * (VALOR[k] + tabla[b ? i : i ^ 56]);
  }
  return e.blancas ? s : -s;
}
const orden = (e) => (a, b) => peso(e, b) - peso(e, a);
const peso = (e, j) => (j.come ? 10 * VALOR[j.come.toLowerCase()] - VALOR[e.t[j.de].toLowerCase()] + 1000 : 0) + (j.corona ? VALOR[j.corona] : 0);
class Tiempo extends Error {}
/** Niveles 1 a 3. Busca más hondo mientras le quede tiempo. */
export function pensar(e, nivel = 2, historia = [], azar = Math.random) {
  const limite = [150, 600, 1800][nivel - 1], hondo = [1, 3, 6][nivel - 1], fin = Date.now() + limite;
  let nodos = 0;
  const calma = (p, alfa, beta) => {
    if ((++nodos & 255) === 0 && Date.now() > fin) throw new Tiempo();
    const base = evaluar(p); if (base >= beta) return beta; if (base > alfa) alfa = base;
    for (const j of [...tentativas(p, true)].sort(orden(p))) { const s = mover(p, j); if (enJaque(s, p.blancas)) continue; const v = -calma(s, -beta, -alfa); if (v >= beta) return beta; if (v > alfa) alfa = v; }
    return alfa;
  };
  const buscar = (p, n, alfa, beta, ply) => {
    if ((++nodos & 255) === 0 && Date.now() > fin) throw new Tiempo();
    if (p.medio >= 100) return 0;
    const js = enJaque(p);
    if (n <= 0 && !js) return calma(p, alfa, beta);
    if (ply > 12) return evaluar(p);
    let hay = false;
    for (const j of [...tentativas(p)].sort(orden(p))) {
      const s = mover(p, j); if (enJaque(s, p.blancas)) continue;
      hay = true;
      const v = -buscar(s, n - 1, -beta, -alfa, ply + 1);
      if (v >= beta) return beta; if (v > alfa) alfa = v;
    }
    return hay ? alfa : js ? -100000 + ply : 0;
  };
  let raiz = jugadas(e).map((j) => ({ j, v: 0 })).sort((a, b) => orden(e)(a.j, b.j));
  if (raiz.length < 2) return raiz[0]?.j ?? null;
  try {
    for (let n = 1; n <= hondo; n++) {
      const nueva = []; let mejor = -Infinity;
      const margen = nivel === 1 ? 90 : 12; // jugadas casi iguales: para no repetir siempre la misma partida
      for (const { j } of raiz) {
        const s = mover(e, j), v = historia.includes(clave(s)) ? Math.min(0, -buscar(s, n - 1, -Infinity, Infinity, 1)) : -buscar(s, n - 1, -Infinity, -(mejor - margen), 1);
        nueva.push({ j, v }); mejor = Math.max(mejor, v);
      }
      raiz = nueva.sort((a, b) => b.v - a.v);
      if (raiz[0].v > 90000) break;
    }
  } catch (x) { if (!(x instanceof Tiempo)) throw x; }
  const cerca = raiz.filter((r) => r.v > raiz[0].v - (nivel === 1 ? 90 : 12));
  return cerca[Math.floor(azar() * cerca.length)].j;
}
