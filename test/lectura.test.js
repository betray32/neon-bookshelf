import assert from 'node:assert/strict';
import test from 'node:test';
import { AUTORES, perfilDe, reunir, tengo } from '../src/autores.js';
import { BUSCADORES, buscadoresPara, esBusqueda, leerISBN, sobreAutor, sobreLibro } from '../src/catalogos.js';
import { afines, conPagina, contemporaneos, delMismoAutor, edadAl, haceCuanto } from '../src/detalle.js';
import { limpiarLibro } from '../src/inventario.js';
import { GUSTOS, perfilar, recomendar, temasDe } from '../src/recomendar.js';

const libro = (titulo, autor, mas = {}) => limpiarLibro({ id: titulo, titulo, autor, ...mas });

test('la biblioteca de autores está completa y sin cabos sueltos', () => {
  const nombres = new Set(AUTORES.map((a) => a.nombre));
  assert.ok(AUTORES.length > 200);
  assert.equal(nombres.size, AUTORES.length);
  for (const a of AUTORES) {
    assert.ok(a.vida && a.clave && a.pais && Number.isInteger(a.nace), a.nombre);
    assert.ok(a.muere === null || a.muere > a.nace, a.nombre);
    assert.ok(a.obras[a.inicio], a.nombre);
    for (const t of a.temas) assert.ok(GUSTOS[t], `${a.nombre}: ${t}`);
    for (const c of a.cerca) assert.ok(nombres.has(c), `${a.nombre}: ${c}`);
  }
});
test('reconoce autores aunque el nombre venga distinto', () => {
  for (const [dicho, real] of [['Dostoyevski', 'Fiódor M. Dostoievski'], ['Fyodor Dostoevsky', 'Fiódor M. Dostoievski'], ['Leo Tolstoy', 'Lev N. Tolstói'], ['Anton Chekhov', 'Antón Chéjov'], ['J.R.R. Tolkien', 'J. R. R. Tolkien'], ['Poe', 'Edgar Allan Poe'], ['García Márquez', 'Gabriel García Márquez'], ['H. P. Lovecraft y otros', 'H. P. Lovecraft']]) assert.equal(perfilDe(dicho)?.nombre, real, dicho);
  for (const nadie of ['', 'Murakami', 'Juan Pérez', 'Ana King', 'Anónimo']) assert.equal(perfilDe(nadie), null, nadie);
});
test('sabe qué obras ya están y cuáles faltan', () => {
  const ls = [libro('Guerra y paz, vol. II', 'León Tolstói'), libro('Emma', 'Jane Austen')];
  assert.ok(tengo('Guerra y paz', 'Lev N. Tolstói', ls));
  assert.ok(!tengo('Resurrección', 'Lev N. Tolstói', ls));
  const austen = reunir(ls).find((a) => a.nombre === 'Jane Austen');
  assert.ok(!austen.faltan.some((o) => o.titulo === 'Emma') && austen.faltan.some((o) => o.titulo === 'Persuasión'));
});
test('deduce temas y respeta lo corregido a mano', () => {
  assert.equal(temasDe(libro('Fundación', 'Isaac Asimov'))[0].id, 'futuro');
  assert.equal(temasDe(libro('Un caso', '', { genero: 'Policial' }))[0].id, 'misterio');
  assert.deepEqual(temasDe(libro('x', '')), []);
  assert.deepEqual(temasDe(libro('Fundación', 'Isaac Asimov', { temas: ['amor', 'noexiste'] })).map((x) => x.id), ['amor']);
});
test('recomienda sin repetir lo que está, lo descartado ni al mismo autor', () => {
  const ls = [libro('Drácula', 'Bram Stoker'), libro('El resplandor', 'Stephen King'), libro('Emma', 'Jane Austen', { gusto: 'no' })], p = perfilar(ls);
  assert.equal(p.temas[0].id, 'gotico');
  const r = recomendar(ls, p), claves = r.map((x) => x.autor.nombre);
  assert.equal(r.length, 12); assert.equal(new Set(claves).size, 12);
  assert.ok(!claves.includes('Jane Austen'));
  assert.ok(!r.some((x) => tengo(x.obra.titulo, x.autor.nombre, ls)));
  const fuera = `${r[0].autor.nombre}|${r[0].obra.titulo}`;
  assert.ok(!recomendar(ls, p, { vistos: new Set([fuera]) }).some((x) => `${x.autor.nombre}|${x.obra.titulo}` === fuera));
  assert.ok(recomendar(ls, p, { tema: 'japon' }).every((x) => x.autor.temas.includes('japon')));
});
test('sin libros parte por los gustos elegidos', () => {
  assert.equal(perfilar([]).temas.length, 0);
  const r = recomendar([], perfilar([], { gustos: ['misterio'] }), { cuantos: 5 });
  assert.ok(r.every((x) => x.autor.temas.includes('misterio')));
});
test('valida ISBN y solo abre buscadores conocidos', () => {
  assert.equal(leerISBN('978-84-376-2474-7'), '9788437624747');
  assert.equal(leerISBN('9788437624748'), ''); assert.equal(leerISBN('080442957X'), '080442957X'); assert.equal(leerISBN('rayuela'), '');
  for (const b of BUSCADORES) assert.ok(esBusqueda(b.url('¿Sueñan los androides? & más')), b.id);
  for (const malo of ['https://www.google.com/', 'https://www.goodreads.com/search?q=a&otro=1', 'https://malo.cl/?q=x', 'javascript:alert(1)', null]) assert.ok(!esBusqueda(malo));
  assert.ok(buscadoresPara('ES').every((b) => b.id !== 'antartica'));
});
test('página, temas e ISBN se guardan solo si existen', () => {
  assert.ok(!['pagina', 'temas', 'isbn'].some((c) => c in libro('a', 'b')));
  const l = libro('a', 'b', { pagina: 42, temas: ['amor', '<b>'], isbn: '9788437624747' });
  assert.deepEqual([l.pagina, l.temas, l.isbn], [42, ['amor'], '9788437624747']);
});

test('ficha ampliada: edad, antigüedad y libros relacionados', () => {
  const levi = { nace: 1810, muere: 1875 };
  assert.equal(edadAl(levi, '1860'), 50);
  for (const x of ['', 'Hacia 1860', 'Siglo XIX', 'Obra de 1855–1870', 'En español, 1999', '1920', '1815']) assert.equal(edadAl(levi, x), null, x);
  assert.equal(edadAl(undefined, '1860'), null);
  assert.deepEqual(haceCuanto('1860', 2026), { anios: 166, vago: false });
  assert.deepEqual(haceCuanto('Hacia el siglo VIII a. C.', 2026).vago, true);
  assert.equal(haceCuanto('En español, 1999', 2026), null); assert.equal(haceCuanto('', 2026), null);
  const l = (id, titulo, autor, escrito = '', genero = '') => ({ id, titulo, autor, escrito, genero, descripcion: '', biografia: '' });
  const ls = [l('1', 'El idiota', 'Fiódor M. Dostoievski', '1869', 'Novela'), l('2', 'Crimen y castigo', 'Dostoyevski', '1866', 'Novela'), l('3', 'El idiota', 'Fiódor M. Dostoievski', '1869', 'Novela'), l('4', 'Resurrección', 'Lev N. Tolstói', '1899', 'Novela'), l('5', 'Dune', 'Frank Herbert', '1965', 'Ciencia ficción')];
  assert.deepEqual(delMismoAutor(ls[0], ls).map((x) => x.id), ['2']);
  assert.deepEqual(afines(ls[0], ls).map((x) => x.id), ['4']);
  assert.ok(!conPagina('Anónimo') && !conPagina('') && conPagina('Jane Austen'));
  const gente = reunir(ls), quien = (n) => gente.find((a) => a.nombre === n), juntos = contemporaneos(quien('Fiódor M. Dostoievski'), gente);
  assert.equal(juntos[0].nombre, 'Lev N. Tolstói'); assert.ok(juntos.every((a) => a.nace < 1881 - 18 && a.nombre !== 'Fiódor M. Dostoievski'));
});
test('enlaces para leer más: solo direcciones permitidas', () => {
  const viejo = sobreAutor({ nombre: 'Éliphas Lévi', muere: 1875 }, { hoy: 2026 }), nuevo = sobreAutor({ nombre: 'Han Kang', muere: null }, { hoy: 2026, ingles: true });
  for (const x of [...viejo, ...nuevo, ...sobreLibro({ titulo: '¿Sueñan los androides? & más', autor: 'Dick' })]) assert.ok(esBusqueda(x.url), x.url);
  assert.ok(viejo.some((x) => /gutenberg/.test(x.url)) && !nuevo.some((x) => /gutenberg|archive/.test(x.url)) && /en\.wikipedia/.test(nuevo[0].url));
  assert.ok(!esBusqueda('https://es.wikipedia.org/wiki/Otra'));
});
