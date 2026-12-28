// Lector de códigos de barras EAN-13, para los equipos que no traen uno (sin DOM).
import { leerISBN } from './catalogos.js';
const L = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map((s) => [...s].map(Number));
const PARIDAD = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const G = L.map((p) => p.toReversed());

/** El dígito cuyo dibujo se parece más a estas cuatro barras; null si ninguno se parece bastante. */
function digito(t, i, tablas) {
  const suma = t[i] + t[i + 1] + t[i + 2] + t[i + 3];
  let mejor = null, error = 1.15;
  for (const [nombre, tabla] of tablas) tabla.forEach((p, n) => { let e = 0; for (let k = 0; k < 4; k++) e += Math.abs(t[i + k] * 7 / suma - p[k]); if (e < error) { error = e; mejor = [n, nombre]; } });
  return mejor;
}
function decodificar(t, negro) {
  for (let i = negro ? 0 : 1; i + 59 <= t.length; i += 2) {
    const m = (t[i] + t[i + 1] + t[i + 2]) / 3, ancho = t.slice(i, i + 59).reduce((a, b) => a + b, 0) / 95;
    if ([0, 1, 2].some((k) => Math.abs(t[i + k] - m) > m * .7) || m > ancho * 1.8 || m < ancho * .5) continue;
    const izq = [0, 1, 2, 3, 4, 5].map((k) => digito(t, i + 3 + k * 4, [['L', L], ['G', G]]));
    if (izq.includes(null)) continue;
    const primero = PARIDAD.indexOf(izq.map((x) => x[1]).join('')), der = [0, 1, 2, 3, 4, 5].map((k) => digito(t, i + 32 + k * 4, [['R', L]]));
    if (primero < 0 || der.includes(null)) continue;
    const isbn = leerISBN([primero, ...izq.map((x) => x[0]), ...der.map((x) => x[0])].join(''));
    if (isbn) return isbn;
  }
  return '';
}
/** Una línea de la imagen: se parte en barras según la luz de alrededor. */
function linea(luz) {
  const n = luz.length, r = Math.max(8, n >> 5), acum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) acum[i + 1] = acum[i] + luz[i];
  const sobre = (i) => { const a = Math.max(0, i - r), b = Math.min(n, i + r + 1); return luz[i] - (acum[b] - acum[a]) / (b - a) + 4; };
  // El borde se ubica entre dos píxeles: así se leen también códigos pequeños.
  const tramos = [], negro = sobre(0) < 0; let antes = sobre(0), desde = 0;
  for (let i = 1; i < n; i++) {
    const v = sobre(i);
    if ((v < 0) !== (antes < 0)) { const borde = i - 1 + antes / (antes - v); tramos.push(borde - desde); desde = borde; }
    antes = v;
  }
  tramos.push(n - desde);
  if (tramos.length < 59) return '';
  return decodificar(tramos, negro) || decodificar(tramos.toReversed(), tramos.length % 2 ? negro : !negro);
}
/** Busca un ISBN en la imagen, en horizontal, algo inclinado o de lado. */
export function leerCodigo({ data, width, height }) {
  const luz = (x, y) => { const p = (y * width + x) * 4; return data[p] * .3 + data[p + 1] * .59 + data[p + 2] * .11; };
  for (const [w, h, de] of [[width, height, luz], [height, width, (x, y) => luz(y, x)]]) for (const giro of [0, .09, -.09, .2, -.2]) for (let k = 1; k < 32; k++) {
    // Del centro hacia afuera: ahí suele estar el código.
    const y0 = h / 2 + (k % 2 ? 1 : -1) * (k >> 1) * h / 32, fila = new Float64Array(w);
    for (let x = 0; x < w; x++) { const y = Math.round(y0 + (x - w / 2) * giro); fila[x] = y >= 1 && y < h - 1 ? (de(x, y - 1) + de(x, y) + de(x, y + 1)) / 3 : 255; }
    const isbn = linea(fila);
    if (isbn) return isbn;
  }
  return '';
}
