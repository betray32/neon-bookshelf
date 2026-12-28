import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { claveEditorial, contarEditoriales, editorialConocida, entreVistas, separarTitulo, unir } from '../src/ediciones.js';

test('una editorial se reconoce aunque el catálogo la escriba de otra forma', () => {
  assert.equal(new Set(['EDAF', 'Editorial Edaf, S.L.', 'Edaf'].map(claveEditorial)).size, 1);
  assert.equal(editorialConocida('MI-LLA EDICIONES', ['Mi-lla Ediciones']), 'Mi-lla Ediciones');
  assert.equal(editorialConocida('ZIG ZAG', ['Zig-Zag']), 'Zig-Zag');
  assert.equal(editorialConocida('HERMIDA EDITORES S.L.'), 'Hermida Editores');
  assert.equal(editorialConocida(' '), '');
  assert.notEqual(claveEditorial('Alma'), claveEditorial('Alba'));
});
test('la colección sale del título, pero el tomo no', () => {
  assert.deepEqual(separarTitulo('Las olas (clásicos ilustrados)'), { titulo: 'Las olas', nota: 'clásicos ilustrados' });
  assert.deepEqual(separarTitulo('El invitado de Drácula (2.ª ed.)'), { titulo: 'El invitado de Drácula', nota: '2.ª ed.' });
  for (const s of ['Los miserables (Tomo II)', 'Guerra y paz (vol. 1)', '1984']) assert.deepEqual(separarTitulo(s), { titulo: s, nota: '' });
});
test('cuenta las editoriales de los resultados', () => {
  assert.deepEqual(contarEditoriales([{ editorial: 'EDAF' }, { editorial: 'Alma' }, { editorial: 'Editorial Edaf, S.L.' }, { editorial: '' }, {}]), [{ nombre: 'EDAF', n: 2, valores: ['EDAF'] }, { nombre: 'Alma', n: 1, valores: ['Alma'] }]);
});
test('lo ya visto se junta sin repetir y se encuentra sin tildes', () => {
  const a = { titulo: 'Drácula', autor: 'Bram Stoker', editorial: 'Alma', isbn: '9788415618836', tapa: '' }, v = unir([a], [{ ...a, editorial: 'Otra', tapa: '12' }]);
  assert.deepEqual(v, [{ ...a, tapa: '12' }]);
  assert.equal(entreVistas(v, 'dracula alma').length, 1);
  assert.equal(entreVistas(v, '978-84-15618-83-6').length, 1);
  assert.equal(entreVistas(v, 'dracula valdemar').length, 0);
});
test('el instalador lleva todo lo que el proceso principal importa', async () => {
  const { build } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')), vistos = new Set();
  const seguir = async (ruta) => { if (vistos.has(ruta)) return; vistos.add(ruta); const s = await readFile(new URL(`../${ruta}`, import.meta.url), 'utf8'); for (const [, r] of s.matchAll(/from '(\.[^']+)'/g)) await seguir(new URL(r, `x:/${ruta}`).pathname.slice(1)); };
  await seguir('electron/main.js');
  for (const r of vistos) assert.ok(r.startsWith('electron/') || build.files.includes(r), r);
});

test('las ediciones en otro alfabeto quedan al final', async () => {
  const { unir } = await import('../src/ediciones.js');
  const x = (titulo, autor) => ({ titulo, autor, editorial: '', isbn: '' });
  assert.deepEqual(unir([x('Voskresenīe', 'Лев Толстой'), x('Resurrección', 'Lev Tolstói'), x('Rāmāyaṇa', 'Vālmīki')]).map((l) => l.titulo), ['Resurrección', 'Rāmāyaṇa', 'Voskresenīe']);
});

test('un autor en otro alfabeto se muestra en letras latinas', async () => {
  const { autorLegible } = await import('../src/ediciones.js');
  assert.equal(autorLegible(['Ὅμηρος'], ['Гомер', 'Homerus', 'HOMER', 'Homer']), 'Homer');
  assert.equal(autorLegible(['Лев Толстой'], []), 'Лев Толстой');
  assert.equal(autorLegible(['Jane Austen', 'Seth Grahame-Smith', 'Otro']), 'Jane Austen y Seth Grahame-Smith');
});
