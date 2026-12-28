// Errores que ya ocurrieron: cada prueba fallaba antes de su corrección.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { guardar, leer } from '../electron/almacen.js';
import { fusionar, limpiarLibro } from '../src/inventario.js';
import { temasDe } from '../src/recomendar.js';
import { leerFeed } from '../src/rss.js';

const resumen = (d) => leerFeed(`<rss><item><title>T</title><link>https://a.cl/x</link><description>${d}</description></item></rss>`)[0].resumen;

test('un año a medio escribir no es una fecha de compra', () => {
  for (const f of ['0002-03-15', '0202-03-15', '1899-12-31']) assert.equal(limpiarLibro({ titulo: 'x', fechaCompra: f }).fechaCompra, '');
  assert.equal(limpiarLibro({ titulo: 'x', fechaCompra: '2024-03-15' }).fechaCompra, '2024-03-15');
});

test('guardar conserva lo que escribió una versión más nueva', async () => {
  const carpeta = await mkdtemp(join(tmpdir(), 'neon-')), ruta = join(carpeta, 'inventario.json');
  try {
    await writeFile(ruta, JSON.stringify({ libros: [{ id: 'a', titulo: 'Uno', campoNuevo: [1, 2] }], ajustes: { x: 1 } }));
    const a = await leer(ruta);
    await guardar(ruta, a.libros.map((l) => ({ ...l, notas: 'hola' })), a.version);
    const d = JSON.parse(await readFile(ruta, 'utf8'));
    assert.deepEqual([d.libros[0].campoNuevo, d.libros[0].notas, d.ajustes], [[1, 2], 'hola', { x: 1 }]);
  } finally { await rm(carpeta, { recursive: true }); }
});

test('editar solo cambia lo editado y respeta lo que llegó de otro equipo', () => {
  const antes = { id: 'a', titulo: 'Uno', notas: '', editorial: 'A', temas: ['mito'] };
  assert.deepEqual(fusionar({ ...antes, notas: 'de otro equipo' }, antes, { ...antes, editorial: 'B', temas: ['mito'] }), { ...antes, notas: 'de otro equipo', editorial: 'B' });
});

test('el resumen de una noticia solo pierde el pie de WordPress', () => {
  for (const s of ['La entrada al museo será gratuita este domingo.', 'La feria abre el lunes. La entrada general cuesta tres mil pesos.', 'The post office closes early.']) assert.equal(resumen(s), s);
  assert.equal(resumen('Un gran libro. La entrada Reseña de La entrada secreta se publicó primero en Blog de libros.'), 'Un gran libro.');
  assert.equal(resumen('A fine book. The post Review appeared first on Some Blog.'), 'A fine book.');
  assert.equal(resumen('x'.repeat(400)).length, 261);
});

test('palabras corrientes no suman temas; las frases sí', () => {
  const temas = (descripcion) => temasDe({ titulo: 'Sin título', autor: '', genero: '', descripcion, biografia: '' }).map((x) => x.id);
  assert.deepEqual(temas('La historia más simple del campo, en una casa del interior con buenos vecinos.'), []);
  assert.ok(temas('La máquina del tiempo y una nave en el futuro.').includes('futuro'));
  assert.ok(temas('Qué hay más allá de la muerte.').includes('muerte'));
});
