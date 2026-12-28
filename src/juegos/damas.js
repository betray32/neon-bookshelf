// Damas en 8×8 con dama voladora. Capturar es obligatorio y hay que comer la mayor cantidad posible.
// 'b'/'n' peones, 'B'/'N' damas. Las blancas parten abajo.
export const inicial = () => ({ t: Array.from({ length: 64 }, (_, i) => ((i >> 3) + i) % 2 ? (i < 24 ? 'n' : i >= 40 ? 'b' : '.') : '.'), blancas: true, quietas: 0 });
const es = (p, blancas) => p !== '.' && (p.toLowerCase() === 'b') === blancas, dama = (p) => p === 'B' || p === 'N';
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], dentro = (f, c) => f >= 0 && f < 8 && c >= 0 && c < 8;

/** Cadenas de captura desde una casilla: [{ ruta: [casillas], come: [casillas] }]. */
function capturas(t, de, p, blancas) {
  const salen = [], tab = [...t]; tab[de] = '.';
  const seguir = (c, ruta, come) => {
    let sigue = false;
    for (const [df, dc] of dama(p) ? DIAG : DIAG.filter(([f]) => f === (blancas ? -1 : 1))) {
      let f = (c >> 3) + df, k = (c & 7) + dc;
      if (dama(p)) while (dentro(f, k) && tab[f * 8 + k] === '.') { f += df; k += dc; }
      if (!dentro(f, k)) continue;
      const presa = f * 8 + k;
      if (!es(tab[presa], !blancas) || come.includes(presa)) continue;
      f += df; k += dc;
      while (dentro(f, k) && tab[f * 8 + k] === '.') {
        sigue = true;
        seguir(f * 8 + k, [...ruta, f * 8 + k], [...come, presa]); // las comidas siguen en el tablero hasta terminar
        if (!dama(p)) break;
        f += df; k += dc;
      }
    }
    if (!sigue && come.length) salen.push({ de, ruta, come });
  };
  seguir(de, [], []);
  return salen;
}
export function jugadas({ t, blancas }) {
  const suyas = t.flatMap((p, i) => (es(p, blancas) ? [i] : [])), comen = suyas.flatMap((i) => capturas(t, i, t[i], blancas));
  if (comen.length) { const mas = Math.max(...comen.map((j) => j.come.length)); return comen.filter((j) => j.come.length === mas); }
  return suyas.flatMap((i) => (dama(t[i]) ? DIAG : DIAG.filter(([f]) => f === (blancas ? -1 : 1))).flatMap(([df, dc]) => {
    const v = []; let f = (i >> 3) + df, k = (i & 7) + dc;
    while (dentro(f, k) && t[f * 8 + k] === '.') { v.push({ de: i, ruta: [f * 8 + k], come: [] }); if (!dama(t[i])) break; f += df; k += dc; }
    return v;
  }));
}
export function mover(e, j) {
  const t = [...e.t], a = j.ruta.at(-1), p = t[j.de];
  t[j.de] = '.'; for (const c of j.come) t[c] = '.';
  t[a] = !dama(p) && (a >> 3) === (e.blancas ? 0 : 7) ? p.toUpperCase() : p;
  return { t, blancas: !e.blancas, quietas: j.come.length || !dama(p) ? 0 : e.quietas + 1 };
}
/** null si sigue, 'gana' si quien acaba de mover ganó, 'tablas' tras 40 movimientos solo de damas. */
export const final = (e) => (!jugadas(e).length ? 'gana' : e.quietas >= 40 ? 'tablas' : null);
function evaluar({ t, blancas }) {
  let s = 0;
  t.forEach((p, i) => { if (p === '.') return; const b = p.toLowerCase() === 'b', f = i >> 3, k = i & 7; s += (b ? 1 : -1) * (dama(p) ? 330 : 100 + (b ? 7 - f : f) * 4 + (k > 1 && k < 6 ? 3 : 0) + ((b ? f === 7 : f === 0) ? 8 : 0)); });
  return blancas ? s : -s;
}
export function pensar(e, nivel = 2, azar = Math.random) {
  const fin = Date.now() + [80, 350, 900][nivel - 1], hondo = [1, 4, 10][nivel - 1];
  const buscar = (p, n, alfa, beta, ply) => {
    if (Date.now() > fin) throw new RangeError('tiempo');
    const js = jugadas(p);
    if (!js.length) return -100000 + ply;
    if (p.quietas >= 40) return 0;
    if (n <= 0 && !js[0].come.length) return evaluar(p);
    for (const j of js) { const v = -buscar(mover(p, j), n - 1, -beta, -alfa, ply + 1); if (v >= beta) return beta; if (v > alfa) alfa = v; }
    return alfa;
  };
  let raiz = jugadas(e).map((j) => ({ j, v: 0 }));
  if (raiz.length < 2) return raiz[0]?.j ?? null;
  const margen = nivel === 1 ? 45 : 4;
  try {
    for (let n = 1; n <= hondo; n++) { let mejor = -Infinity; const nueva = []; for (const { j } of raiz) { const v = -buscar(mover(e, j), n - 1, -Infinity, -(mejor - margen), 1); nueva.push({ j, v }); mejor = Math.max(mejor, v); } raiz = nueva.sort((a, b) => b.v - a.v); }
  } catch (x) { if (!(x instanceof RangeError) || x.message !== 'tiempo') throw x; }
  const cerca = raiz.filter((r) => r.v > raiz[0].v - margen);
  return cerca[Math.floor(azar() * cerca.length)].j;
}
