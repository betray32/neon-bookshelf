import assert from 'node:assert/strict';
import { test } from 'node:test';
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { SECCIONES, TECLAS, accionDe, mapaAtajos } = await import('../src/atajos.js');
const { ubicar } = await import('../src/menu.js');
const tecla = (key, mas = {}) => ({ key, ...mas });

test('cada tecla del mapa hace algo, y cada acción está en el mapa', () => {
  const filas = mapaAtajos().flatMap(([, f]) => f), sueltas = new Set(filas.flatMap(([k]) => k).filter((k) => k.length === 1).map(([k]) => k));
  for (const [k, a] of Object.entries(TECLAS)) if (k !== '=') assert.ok(sueltas.has(k === '-' ? '−' : k.length === 1 ? k.toUpperCase() : k), `${k} (${a}) falta en el mapa`);
  for (const k of sueltas) if (!/^[←→↑↓]$|^Esc$|lic/.test(k)) assert.ok(accionDe(tecla(k === '−' ? '-' : k), true), `${k} no hace nada`);
});
test('las teclas de un libro solo valen con uno abierto, y Ctrl no dispara las sueltas', () => {
  assert.equal(accionDe(tecla('e')), null);
  assert.equal(accionDe(tecla('E'), true), 'editar');
  assert.equal(accionDe(tecla('n', { ctrlKey: true })), null);
  assert.equal(accionDe(tecla('F', { ctrlKey: true })), 'buscar');
  assert.equal(accionDe(tecla('constructor')), null);
});
test('Alt y un número abren las secciones en orden', () => {
  SECCIONES.forEach((s, i) => assert.equal(accionDe(tecla('¡', { altKey: true, code: `Digit${i + 1}` })), s));
  assert.equal(accionDe(tecla('9', { altKey: true, code: 'Digit9' })), null);
  assert.equal(accionDe(tecla('n', { altKey: true, code: 'KeyN' })), null);
});
test('el menú nace en el clic y nunca se sale de la ventana', () => {
  assert.deepEqual(ubicar(300, 200, 250, 400, 1400, 900), [300, 200]);
  assert.deepEqual(ubicar(1390, 890, 250, 400, 1400, 900), [1140, 490]); // crece hacia arriba y a la izquierda
  assert.deepEqual(ubicar(1390, 500, 200, 300, 1400, 900, 1100), [900, 500]); // submenú: al otro lado de su dueño
  for (const [x, y] of [[0, 0], [899, 619], [450, 310]]) { const [a, b] = ubicar(x, y, 280, 560, 900, 620); assert.ok(a >= 8 && b >= 8 && a + 280 <= 892); }
});
