import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { guardar, leer } from '../electron/almacen.js';
import { aCSV, agrupar, buscar, buscarRepetido, cambiarRepisa, contraste, gastos, holguras, leerPrecio, limpiarInventario, limpiarLibro, medidas, moverLibro } from '../src/inventario.js';
import { anchoLibro } from '../src/cofre.js';
import { IDEAS, RECETAS, TONOS, anioDe, aplicarOrden, limpiarReceta, observar, proponer, tonoDe } from '../src/organizar.js';
import { leerFeed } from '../src/rss.js';
import { autoresEn } from '../src/fuentes.js';
import { cielo, luna } from '../src/clima.js';
import { TEXTOS } from '../src/textos.js';

const l = (id, titulo, autor = '', mas = {}) => limpiarLibro({ id, titulo, autor, ...mas });

test('detecta repetidos aunque cambien tildes o falte el nombre', () => {
  const inv = [l('1', 'Al faro', 'Virginia Woolf')];
  assert.ok(buscarRepetido(l('', 'AL FARO', 'Woolf'), inv));
  assert.ok(!buscarRepetido(l('', 'Al faro', 'Otra Persona'), inv));
});

test('la búsqueda ignora tildes, tolera errores y ordena por relevancia', () => {
  const inv = [l('1', 'Ensayos', 'X', { descripcion: 'Sobre Drácula' }), l('2', 'Drácula', 'Bram Stoker'), l('3', 'El gólem', 'Gustav Meyrink')];
  assert.deepEqual(buscar(inv, 'dracula').map((x) => x.id), ['2', '1']);
  assert.deepEqual(buscar(inv, 'golen').map((x) => x.id), ['3']);
  assert.deepEqual(buscar(inv, 'meyrink golem').map((x) => x.id), ['3']);
  assert.equal(buscar(inv, 'zzz').length, 0);
  assert.equal(buscar(inv, ' ').length, 3);
});

test('agrupa y deja lo vacío al final', () => {
  const inv = [l('1', 'A', '', { estrellas: 0 }), l('2', 'B', '', { estrellas: 3 }), l('3', 'C', '', { estrellas: 5 })];
  assert.deepEqual(agrupar(inv, 'estrellas').map((g) => g.clave), [5, 3, 0]);
  assert.deepEqual(agrupar([l('1', 'A'), l('2', 'B', '', { estante: 'Nivel 10' }), l('3', 'C', '', { estante: 'Nivel 2' })], 'estante').map((g) => g.clave), ['Nivel 2', 'Nivel 10', '']);
});

test('lee precios con y sin decimales', () => {
  assert.equal(leerPrecio('$12.990', false), 12990);
  assert.equal(leerPrecio('12990', false), 12990);
  assert.equal(leerPrecio('12.99', true), 12.99);
  assert.equal(leerPrecio('1.234,50', true), 1234.5);
  assert.equal(leerPrecio('', true), null);
  assert.ok(Number.isNaN(leerPrecio('12.99', false)));
  assert.ok(Number.isNaN(leerPrecio('-5', true)));
});

test('suma los gastos del año y avisa los que no tienen precio', () => {
  const g = gastos([
    l('1', 'A', '', { fechaCompra: '2026-03-31', precio: 100, genero: 'Novela' }),
    l('2', 'B', '', { fechaCompra: '2026-03-01', precio: 50, genero: 'Poesía' }),
    l('3', 'C', '', { fechaCompra: '2026-05-01' }), l('4', 'D', '', { fechaCompra: '2025-05-01', precio: 9 }),
  ], '2026');
  assert.equal(g.total, 150);
  assert.deepEqual(g.meses[2], { total: 150, cantidad: 2 });
  assert.equal(g.sinPrecio, 1);
  assert.equal(g.promedio, 75);
  assert.deepEqual(g.generos[0], ['Novela', 100]);
});

test('corrige datos inválidos y mantiene legible el lomo', () => {
  const x = l('1', 'X', '', { estado: 'raro', color: 'rojo', estrellas: 9, fechaCompra: '2026-02-31', precio: -1, grosor: 40 });
  assert.deepEqual([x.estado, x.estrellas, x.fechaCompra, x.precio], ['', 5, '', null]);
  assert.ok(contraste(l('1', 'X', '', { color: '#ffffff', tinta: '#fefefe' }).tinta, '#ffffff') > 4.5);
  assert.deepEqual(limpiarInventario(null).libros, []);
  assert.equal(new Set(limpiarInventario({ libros: [{ id: 'a', titulo: 'A' }, { id: 'a', titulo: 'B' }] }).libros.map((b) => b.id)).size, 2);
});

test('CSV escapa comillas y fórmulas', () => {
  assert.equal(aCSV([['=1+1', 'A "B"', null]]), '\ufeff"\'=1+1","A ""B""",""');
});

test('español e inglés tienen los mismos textos', () => {
  assert.deepEqual(Object.keys(TEXTOS.en), Object.keys(TEXTOS.es));
});

test('la semilla es un inventario válido y completo', async () => {
  const crudo = JSON.parse(await readFile(new URL('../semilla/inventario.json', import.meta.url), 'utf8'));
  const { libros } = limpiarInventario(crudo);
  assert.equal(libros.length, crudo.libros.length);
  assert.ok(libros.every((x) => x.descripcion));
});

test('guardar respalda y no pisa cambios hechos por fuera', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'biblioteca-'));
  const ruta = join(dir, 'datos', 'inventario.json');
  try {
    const v0 = await leer(ruta);
    const v1 = await guardar(ruta, [l('1', 'Uno')], v0.version);
    await guardar(ruta, [l('1', 'Uno'), l('2', 'Dos')], v1.version);
    assert.equal(await guardar(ruta, [], v1.version), null);
    assert.equal((await leer(ruta)).libros.length, 2);
    assert.equal(JSON.parse(await readFile(ruta.replace('.json', '.anterior.json'), 'utf8')).libros.length, 1);
    await writeFile(ruta, '{roto');
    await assert.rejects(guardar(ruta, [], 'x'));
    assert.equal(await readFile(ruta, 'utf8'), '{roto');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('mover un libro adopta la repisa, el orden y la pila del destino', () => {
  const inv = [l('a', 'A', '', { estante: '1' }), l('b', 'B', '', { estante: '1' }), l('c', 'C', '', { estante: '2' }), l('p', 'P', '', { estante: '2', posicion: 'centro' })];
  const ids = (x) => x.map((b) => b.id).join('');
  const x = moverLibro(inv, 'a', { id: 'c', despues: true, encima: '' });
  assert.equal(ids(x), 'bcap');
  assert.equal(x[2].estante, '2');
  const y = moverLibro(inv, 'a', { id: 'c', despues: false, encima: 'centro' });
  assert.deepEqual([ids(y), y[2].posicion], ['bcap', 'centro']);
  assert.equal(moverLibro(inv, 'p', { id: 'b', despues: false, encima: '' }).find((b) => b.id === 'p').posicion, '');
  assert.equal(ids(cambiarRepisa(inv, 'c', '1')), 'abcp');
  assert.equal(moverLibro(inv, 'a', { id: 'zz' }), inv);
});

test('una portada solo puede ser el nombre de un JPG', () => {
  assert.equal(l('1', 'X', '', { portada: 'foto-001.jpg' }).portada, 'foto-001.jpg');
  for (const mala of ['../a.jpg', 'a/b.jpg', 'a.svg', 'http://x/a.jpg']) assert.equal(l('1', 'X', '', { portada: mala }).portada, '');
});

test('entiende años, siglos y fechas antes de Cristo', () => {
  const casos = { '1984': 1984, 'Hacia 385–370 a. C.': -385, 'Siglos III–I a. C.': -250, 'Hacia los siglos V a. C.–III d. C.': -450, 'Siglos IX–XVIII': 850, 'Hacia el año 58': 58, 'Around 400 BC': -400, '9th century': 850, 'En español, 1999': 1999, '': null };
  for (const [x, a] of Object.entries(casos)) assert.equal(anioDe(x), a, x);
});

const librero = Array.from({ length: 60 }, (_, i) => l(`b${i}`, `Título ${i}`, `Autor ${i % 13}`, { estante: `Nivel ${1 + i % 4}`, genero: `G${i % 5}`, escrito: String(1800 + i * 3), posicion: i % 11 === 0 ? 'centro' : i === 7 ? 'atras' : '' }));

test('ninguna idea pierde, repite ni inventa libros, y respeta la fila de atrás', () => {
  for (const idea of IDEAS) {
    const p = proponer(librero, idea);
    if (idea === 'lectura') { assert.equal(p, null); continue; }
    assert.deepEqual(p.libros.map((x) => x.id).sort(), librero.map((x) => x.id).sort(), idea);
    const atras = p.libros.find((x) => x.id === 'b7');
    assert.deepEqual([atras.estante, atras.posicion], ['Nivel 4', 'atras']);
    assert.ok(p.repisas.every((r) => r.libros.length > 0), idea);
  }
  assert.equal(proponer([l('1', 'A'), l('2', 'B')], 'genero'), null);
});

test('juntar autores los deja en una sola repisa y aplicar se puede deshacer', () => {
  const p = proponer(librero, 'reunir');
  assert.equal(observar(p.libros).dispersos.length, 0);
  assert.ok(observar(librero).dispersos.length > 0);
  const aplicado = aplicarOrden(librero, p.libros);
  assert.deepEqual(aplicado, p.libros);
  assert.deepEqual(aplicarOrden(aplicado, librero), librero);
});

test('noticias: lee RSS y Atom como texto plano y solo enlaces https', () => {
  const [a, b] = leerFeed(`<rss><item><title><![CDATA[Vuelve &#8220;Borges&#8221; <b>hoy</b>]]></title><link>https://x.cl/1</link><pubDate>Mon, 28 Dec 2026 10:00:00 GMT</pubDate><description>&lt;p&gt;Un &lt;script&gt;malo()&lt;/script&gt;ensayo&lt;/p&gt;</description><enclosure url="https://x.cl/a.jpg?w=1&amp;h=2" type="image/jpeg"/></item>
    <item><title>Mala</title><link>javascript:alert(1)</link></item><entry><title>Atom</title><link rel="alternate" href="https://x.cl/2"/><updated>2026-12-27T00:00:00Z</updated></entry></rss>`);
  assert.deepEqual([a.titulo, a.enlace, a.resumen, a.imagen], ['Vuelve “Borges” hoy', 'https://x.cl/1', 'Un ensayo', 'https://x.cl/a.jpg?w=1&h=2']);
  assert.equal(b.enlace, 'https://x.cl/2');
  assert.deepEqual(autoresEn(a, ['Jorge Luis Borges', 'Franz Kafka']), ['Jorge Luis Borges']);
  assert.deepEqual(autoresEn({ titulo: 'Habla García', resumen: '', temas: [] }, ['Gabriel García']), []);
});

test('clima: cielo y luna', () => {
  assert.equal(cielo(0)[1], 'Despejado'); assert.equal(cielo(95)[2], 'tormenta');
  assert.ok(Math.abs(luna(new Date('2025-01-13T22:27Z')) - .5) < .03); // luna llena conocida
});

test('un precio con letras se rechaza en vez de borrar el que había', () => {
  assert.ok(Number.isNaN(leerPrecio('abc', false)));
  assert.ok(Number.isNaN(leerPrecio('$', false)));
  assert.equal(leerPrecio('  ', false), null);
  assert.equal(leerPrecio('$ 12.990', false), 12990);
});

test('un libro fuera del estante guarda su motivo y lo pierde al volver', async () => {
  const { motivoDe } = await import('../src/inventario.js');
  const uno = limpiarLibro({ id: '1', titulo: 'A', estante: '', posicion: 'atras', fuera: 'vender' });
  assert.equal(uno.fuera, 'vender'); assert.equal(uno.posicion, '');
  assert.equal(limpiarLibro({ id: '1', titulo: 'A', estante: 'Nivel 1', fuera: 'vender' }).fuera, undefined);
  assert.equal(limpiarLibro({ id: '1', titulo: 'A', estante: '', fuera: 'otro' }).fuera, undefined);
  const libros = [uno, limpiarLibro({ id: '2', titulo: 'B', estante: '' }), limpiarLibro({ id: '3', titulo: 'C', estante: 'Nivel 1' })];
  const claves = agrupar(libros, 'estante').map((g) => g.clave);
  assert.equal(claves.length, 3); assert.equal(claves[0], 'Nivel 1'); assert.ok(claves.some((c) => motivoDe(c) === 'vender'));
  const dentro = cambiarRepisa(libros, '1', 'Nivel 1').find((l) => l.id === '1');
  assert.equal(dentro.estante, 'Nivel 1'); assert.equal(dentro.fuera, undefined);
  assert.equal(cambiarRepisa(libros, '3', '', 'rotacion').find((l) => l.id === '3').fuera, 'rotacion');
  // Ninguna idea para organizar lo devuelve al estante.
  const muchos = [uno, ...Array.from({ length: 24 }, (_, i) => limpiarLibro({ id: `m${i}`, titulo: `T${i}`, autor: `Autor ${i % 5}`, genero: ['Novela', 'Ensayo', 'Poesía'][i % 3], estante: `Nivel ${1 + i % 3}` }))];
  const ideas = IDEAS.map((i) => proponer(muchos, i)).filter(Boolean);
  assert.ok(ideas.length);
  for (const r of ideas) { const l = r.libros.find((x) => x.id === '1'); assert.equal(l.estante, ''); assert.equal(l.fuera, 'vender'); }
});

test('cada repisa casi llena se ajusta al ancho del librero', () => {
  const fila = (e, n, posicion = '') => Array.from({ length: n }, (_, i) => limpiarLibro({ id: `${e}${posicion}${i}`, titulo: `${e}${i}`, estante: e, grosor: 3, posicion }));
  const libros = [...fila('A', 28), ...fila('B', 22), ...fila('C', 4), ...fila('B', 2, 'atras')], f = holguras(libros);
  const ancho = (e) => libros.filter((l) => l.estante === e && !l.posicion).reduce((s, l) => s + medidas(l).grosor * (f.get(l.id) ?? 1) + .012, 0);
  assert.ok(ancho('B') <= ancho('A') && ancho('B') > ancho('A') - .2);
  assert.equal(f.get('A0'), undefined); assert.equal(f.get('C0'), undefined); assert.equal(f.get('Batras0'), undefined);
  assert.equal(holguras([]).size, 0);
});

test('en el baúl los libros se achican solo lo necesario', () => {
  assert.equal(anchoLibro(1, 1500, 700), 340);
  assert.ok(anchoLibro(12, 1500, 700) > anchoLibro(40, 1500, 700));
  assert.equal(anchoLibro(500, 1500, 700), 92);
});

test('cada orden de color conserva todos los libros y respeta su secuencia', () => {
  const colores = ['#f4f1ea', '#e3ae3c', '#c33b3b', '#7d4a9e', '#3565b8', '#3f8f5f', '#101014'];
  const libros = Array.from({ length: 63 }, (_, i) => limpiarLibro({ id: `c${i}`, titulo: `Libro ${i}`, autor: `Autor ${i % 9}`, estante: `Nivel ${1 + i % 3}`, posicion: i > 59 ? 'atras' : '', color: colores[i * 5 % 7] }));
  const vista = (p) => p.repisas.flatMap((r) => r.libros), propio = ['azul', 'negro', 'rojo', 'claro', 'verde', 'morado', 'amarillo'];
  for (const id of Object.keys(RECETAS)) {
    const p = proponer(libros, 'color', 'es', limpiarReceta({ id, orden: propio }));
    assert.deepEqual(p.libros.map((l) => l.id).sort(), libros.map((l) => l.id).sort(), id);
    assert.ok(p.repisas.every((r) => r.libros.length > 10), id);
    assert.deepEqual(p.libros.filter((l) => l.posicion === 'atras').map((l) => [l.id, l.estante]), libros.filter((l) => l.posicion === 'atras').map((l) => [l.id, l.estante]));
    const orden = id === 'propio' ? propio : RECETAS[id];
    if (orden && id !== 'columnas') assert.deepEqual([...new Set(vista(p).map(tonoDe))], orden, id);
    if (id === 'columnas') for (const r of p.repisas) assert.deepEqual([...new Set(r.libros.map(tonoDe))], orden);
  }
  assert.deepEqual(limpiarReceta({ id: 'constructor', orden: ['azul', 'azul', 'x'] }), { id: 'degradado', orden: ['azul', ...TONOS.filter((x) => x !== 'azul')] });
  assert.deepEqual(limpiarReceta(null), { id: 'degradado', orden: null });
});
