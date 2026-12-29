import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anotar, comoEstaban, conMovimientos } from '../src/acomodo.js';
import { cambiarRepisa, moverLibro } from '../src/inventario.js';

const L = (id, estante, posicion = '', fuera) => ({ id, titulo: id, estante, posicion, ...(fuera ? { fuera } : {}) });
const casa = () => [L('a', '1'), L('b', '1'), L('c', '1'), L('d', '2'), L('e', '2'), L('p', '1', 'izquierda'), L('v', '', '', 'vender')];
const fila = (ls, r) => ls.filter((l) => l.estante === r && !l.posicion).map((l) => l.id).join('');
const mover = (fis, ms, cambio, id) => anotar(fis, ms, cambio(conMovimientos(fis, ms)), id);

test('mover en la app no toca el orden físico, y se ve igual que el movimiento pedido', () => {
  const fis = casa(), copia = structuredClone(fis);
  let ms = mover(fis, [], (ls) => moverLibro(ls, 'a', { id: 'd', despues: true, encima: '' }), 'a');
  ms = mover(fis, ms, (ls) => moverLibro(ls, 'c', { id: 'b', despues: false, encima: '' }), 'c');
  const v = conMovimientos(fis, ms);
  assert.equal(fila(v, '1'), 'cb'); assert.equal(fila(v, '2'), 'dae');
  assert.deepEqual(fis, copia); assert.equal(ms.length, 2);
});
test('un libro devuelto a su sitio deja de contar como movido', () => {
  const fis = casa(), ida = mover(fis, [], (ls) => moverLibro(ls, 'b', { id: 'e', despues: true, encima: '' }), 'b');
  assert.equal(mover(fis, ida, (ls) => moverLibro(ls, 'b', { id: 'a', despues: true, encima: '' }), 'b').length, 0);
});
test('confirmar uno solo pasa ese al librero físico y los demás siguen a prueba', () => {
  const fis = casa();
  let ms = mover(fis, [], (ls) => cambiarRepisa(ls, 'a', '2'), 'a');
  ms = mover(fis, ms, (ls) => cambiarRepisa(ls, 'b', '', 'vender'), 'b');
  const nuevo = conMovimientos(fis, ms.filter((m) => m.id === 'a'));
  assert.equal(fila(nuevo, '2'), 'dea'); assert.equal(fila(nuevo, '1'), 'bc');
  assert.deepEqual(conMovimientos(nuevo, ms.filter((m) => m.id === 'b')).map((l) => [l.id, l.estante]).sort(), conMovimientos(fis, ms).map((l) => [l.id, l.estante]).sort());
});
test('si el inventario cambió entremedio, los movimientos se acomodan y no reviven ni pierden libros', () => {
  const ms = mover(casa(), [], (ls) => moverLibro(ls, 'a', { id: 'd', despues: true, encima: '' }), 'a');
  const otro = [...casa().filter((l) => l.id !== 'd'), L('n', '2')], v = conMovimientos(otro, [...ms, { ...ms[0], id: 'borrado' }]);
  assert.equal(v.length, otro.length); assert.equal(fila(v, '2'), 'aen');
});
test('volver atrás recupera también el motivo de los que están fuera', () => {
  const fis = casa(), ido = cambiarRepisa(fis, 'v', '1');
  assert.deepEqual(comoEstaban(ido, fis).map((l) => [l.id, l.estante, l.fuera]), fis.map((l) => [l.id, l.estante, l.fuera]));
});
