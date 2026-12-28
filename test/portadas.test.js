import test from 'node:test';
import assert from 'node:assert/strict';
import { leerCodigo } from '../src/codigo.js';
import { esTapa, enderezar, homografia, medidaPlana } from '../src/enderezar.js';

test('las esquinas de la foto van a las esquinas de la tapa', () => {
  const e = [[120, 80], [610, 140], [580, 900], [60, 820]], [a, b, c, d, f, g, i, j] = homografia(e, 400, 600);
  [[0, 0], [400, 0], [400, 600], [0, 600]].forEach(([x, y], k) => { const z = i * x + j * y + 1; assert.ok(Math.hypot((a * x + b * y + c) / z - e[k][0], (d * x + f * y + g) / z - e[k][1]) < 1e-6); });
});
test('enderezar deja fuera el fondo y conserva la orientación', () => {
  const width = 200, height = 200, data = new Uint8ClampedArray(width * height * 4), e = [[40, 30], [160, 50], [150, 180], [30, 160]];
  const dentro = (x, y) => e.every((p, i) => { const q = e[(i + 1) % 4]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= 0; });
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(dentro(x, y) ? [y < 100 ? 255 : 0, 200, 0, 255] : [0, 0, 255, 255], (y * width + x) * 4);
  const [w, h] = medidaPlana(e), s = enderezar({ data, width, height }, e, w, h), p = (x, y) => s[(y * w + x) * 4 + 2];
  for (const [x, y] of [[4, 4], [w - 5, 4], [w - 5, h - 5], [4, h - 5]]) assert.equal(p(x, y), 0);
  assert.deepEqual([s[(10 * w + (w >> 1)) * 4], s[((h - 10) * w + (w >> 1)) * 4]], [255, 0]);
});
test('no acepta esquinas cruzadas ni una tapa sin ancho', () => {
  assert.ok(esTapa([[0, 0], [100, 0], [100, 150], [0, 150]]));
  assert.ok(!esTapa([[100, 0], [0, 0], [100, 150], [0, 150]]));
  assert.ok(!esTapa([[0, 0], [10, 0], [10, 150], [0, 150]]));
  assert.deepEqual(medidaPlana([[0, 0], [2400, 0], [2400, 3600], [0, 3600]]), [1200, 1800]);
});

const P = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], FORMA = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const inv = (s) => [...s].map((c) => (c === '1' ? '0' : '1')).join(''), vuelta = (s) => [...s].reverse().join('');
const barras = (n) => `101${[...n.slice(1, 7)].map((c, i) => (FORMA[n[0]][i] === 'L' ? P[c] : vuelta(inv(P[c])))).join('')}01010${[...n.slice(7)].map((c) => inv(P[c])).join('')}101`;
function dibujar(n, { modulo = 4, giro = 0, ruido = 0, deLado = false } = {}) {
  const width = 700, height = 420, data = new Uint8ClampedArray(width * height * 4).fill(255), b = barras(n), x0 = (width - 95 * modulo) / 2;
  let s = 7;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let v = 0;
    for (let k = 0; k < 4; k++) { const dx = x + k / 4 - 350, dy = y - 210, u = dx * Math.cos(giro) + dy * Math.sin(giro) + 350, w = dy * Math.cos(giro) - dx * Math.sin(giro); v += Math.abs(w) < 100 && b[Math.floor((u - x0) / modulo)] === '1' ? 45 : 215; }
    s = s * 16807 % 2147483647;
    data.fill(v / 4 + (s / 2147483647 - .5) * ruido, (y * width + x) * 4, (y * width + x) * 4 + 3);
  }
  if (!deLado) return { data, width, height };
  const g = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) g.set(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4), (x * height + (height - 1 - y)) * 4);
  return { data: g, width: height, height: width };
}
test('lee el ISBN de un código derecho, inclinado, de lado, al revés y con ruido', () => {
  for (const n of ['9788477029533', '9788410233072', '9791387896003', '9789879396179']) for (const o of [{}, { modulo: 2.6 }, { giro: .1 }, { giro: -.15 }, { giro: Math.PI }, { deLado: true }, { ruido: 50 }]) assert.equal(leerCodigo(dibujar(n, o)), n, JSON.stringify(o));
});
test('sin código no inventa un ISBN', () => {
  let s = 3; const data = new Uint8ClampedArray(500 * 300 * 4).map(() => (s = s * 16807 % 2147483647) % 256);
  assert.equal(leerCodigo({ data, width: 500, height: 300 }), '');
});
