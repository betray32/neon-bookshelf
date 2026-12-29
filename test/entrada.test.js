import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cierre, encendido, llegada, turno } from '../src/entrada.js';

const R = 24;
test('el giro termina cerrado y el libro termina exacto en su lugar', () => {
  assert.deepEqual([cierre(0).radio, cierre(0).escala, cierre(1).radio, cierre(1).escala], [1, 1, 0, 0]);
  assert.deepEqual(llegada(1, R), { fuera: 0, escala: 1 }); assert.ok(llegada(0, R).escala < .01);
});
test('ningún libro crece más que su tamaño ni retrocede mientras entra', () => {
  let antes = llegada(0, R);
  for (let p = .01; p <= 1; p += .01) { const a = llegada(p, R); assert.ok(a.escala <= 1 && a.escala >= antes.escala && a.fuera <= antes.fuera); antes = a; }
});
test('dos vecinos que entran en momentos distintos no se atraviesan', () => {
  // Cada libro ocupa siempre el mismo ángulo de la pared o menos: si caben juntos en la repisa, caben en el camino.
  for (const ancho of [.3, .9, 1.65]) for (let p = 0; p <= 1; p += .02) { const { fuera, escala } = llegada(p, R); assert.ok(ancho * escala / (R - fuera) <= ancho / R + 1e-9); }
});
test('la ola va de izquierda a derecha y no se alarga con muchas repisas', () => {
  assert.ok(turno(0, 0) < turno(1, 0) && turno(.5, 0) < turno(.5, 2)); assert.ok(turno(1, 40) < .8);
});
test('el neón se prende sin bajones ni saltos', () => {
  let antes = encendido(-1); assert.equal(antes, 0); assert.equal(encendido(2), 1);
  for (let t = 0; t <= 1; t += 1 / 60) { const a = encendido(t); assert.ok(a >= antes && a - antes < .04); antes = a; }
});
