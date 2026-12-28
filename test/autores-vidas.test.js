import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { AUTORES } from '../src/autores.js';
import { edadFinal, efemerides, faltanDias, lineaDeVida } from '../src/detalle.js';
import { MUNDO, vivio } from '../src/epoca.js';
import HECHOS from '../src/hechos.js';
import VIDAS from '../src/vidas.js';

const DIAS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
test('días que faltan para una fecha: hoy, mañana, año siguiente y 29 de febrero', () => {
  const hoy = new Date(2026, 11, 28, 23, 50);
  assert.equal(faltanDias([28, 12], hoy), 0);
  assert.equal(faltanDias([29, 12], hoy), 1);
  assert.equal(faltanDias([27, 12], hoy), 364);
  assert.equal(faltanDias([29, 2], new Date(2027, 0, 1)), 424); // 2028 es el próximo bisiesto
});
test('efemérides: solo con día conocido, la más próxima primero', () => {
  const a = { nombre: 'A', mios: [], dato: { n: [2, 1, 'X'], m: [0, 0, 'Y'] } }, b = { nombre: 'B', mios: [], dato: { m: [30, 12] } };
  assert.deepEqual(efemerides([a, b, { nombre: 'C', mios: [] }], new Date(2026, 11, 28)).map((x) => [x.a.nombre, x.tipo, x.faltan]), [['B', 'muere', 2], ['A', 'nace', 5]]);
});
test('edad al morir: exacta con los dos días, aproximada si falta uno', () => {
  assert.deepEqual(edadFinal({ nace: 1883, muere: 1924, dato: { n: [3, 7], m: [3, 6] } }), { anios: 40, exacta: true });
  assert.deepEqual(edadFinal({ nace: 1883, muere: 1924 }), { anios: 41, exacta: false });
  assert.equal(edadFinal({ nace: 1949, muere: null }), null);
});
test('línea de vida: en orden, sin edades después de la muerte y sin repetirla', () => {
  const l = lineaDeVida({ nace: 1900, muere: 1950, dato: { h: [[1950, 'Muere en París.'], [1920, 'Viaja.']] }, obras: [{ titulo: 'Póstuma', anio: 1955 }] }, () => null);
  assert.deepEqual(l.map((x) => [x.tipo, x.anio, x.edad]), [['nace', 1900, null], ['hito', 1920, 20], ['muere', 1950, 50], ['obra', 1955, null]]);
  assert.equal(l[2].texto, 'Muere en París.');
});
test('datos de vidas: autores que existen, fechas válidas, hitos dentro de lo posible y retratos con crédito', () => {
  const nombres = new Map(AUTORES.map((a) => [a.nombre, a])), usados = new Set();
  for (const [n, v] of Object.entries(VIDAS)) {
    const a = nombres.get(n); assert.ok(a, n);
    for (const f of [v.n, v.m]) if (f?.[0]) assert.ok(f[1] >= 1 && f[1] <= 12 && f[0] <= DIAS[f[1] - 1], `${n}: ${f}`);
    for (const [anio] of v.h ?? []) assert.ok(anio >= (a.nace ?? -Infinity) && anio <= 2026, `${n}: ${anio}`);
    if (v.r) { assert.ok(v.cr, n); assert.ok(existsSync(new URL(`../public/autores/${v.r}.jpg`, import.meta.url)), v.r); usados.add(`${v.r}.jpg`); }
  }
  assert.deepEqual(readdirSync(new URL('../public/autores', import.meta.url)).filter((f) => !usados.has(f)), []);
});

test('los datos de Wikidata son de autores de la lista', () => {
  const nombres = new Set(AUTORES.map((a) => a.nombre));
  for (const n of Object.keys(HECHOS)) assert.ok(nombres.has(n), n);
});

test('los hechos del mundo caen dentro de la vida y van en orden', () => {
  assert.ok(MUNDO.every((x, i) => !i || x.anio >= MUNDO[i - 1].anio));
  const v = vivio({ nace: 1851, muere: 1927 }, 6);
  assert.equal(v.length, 6);
  assert.ok(v.every((x) => x.anio >= 1856 && x.anio <= 1927 && x.edad === x.anio - 1851));
  assert.deepEqual(vivio({ nace: null }), []);
});
