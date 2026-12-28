// Ediciones que llegan de los catálogos: se ordenan los nombres y se juntan las repetidas (sin DOM ni red).
import { leerISBN } from './catalogos.js';
import { normalizar } from './inventario.js';

const SOBRA = /\b(editorial|ediciones|editora|editores|edicions|s l u|s l|s a|slu|sl|sa|srl|spa)\b/g;
/** «Editorial Edaf, S.L.», «EDAF» y «Edaf» son la misma. */
export function claveEditorial(nombre) {
  const n = normalizar(nombre);
  return n.replace(SOBRA, ' ').replace(/\s+/g, ' ').trim() || n;
}
const gritado = (s) => /\p{Lu}{3}/u.test(s) && s === s.toLocaleUpperCase('es');
const MENUDAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'von', 'van', 'da', 'di']);
const enNombre = (s) => s.toLocaleLowerCase('es').replace(/[\p{L}\p{N}]+/gu, (p, i) => (i && MENUDAS.has(p) ? p : p[0].toLocaleUpperCase('es') + p.slice(1)));
/** Un título todo en mayúsculas pasa a frase; los números romanos se quedan como estaban. */
const enFrase = (s) => s.toLocaleLowerCase('es').replace(/^[^\p{L}]*\p{L}|[.:?!]\s+\p{L}/gu, (x) => x.toLocaleUpperCase('es')).replace(/\b(?=[ivx]{2})(x{0,3})(ix|iv|v?i{0,3})\b/g, (x) => x.toUpperCase());

/** El nombre de la editorial como ya está escrito en la biblioteca; si es nueva, sin su razón social. */
export function editorialConocida(nombre, propias = []) {
  const limpio = String(nombre ?? '').replace(/[,\s]+(s\.?\s?l\.?\s?u?\.?|s\.?\s?a\.?|s\.?r\.?l\.?|spa)$/i, '').trim(), clave = claveEditorial(limpio);
  if (!clave) return '';
  return propias.find((p) => claveEditorial(p) === clave) ?? (gritado(limpio) && limpio.length > 4 ? enNombre(limpio) : limpio);
}
/** Separa lo que describe la edición («Clásicos ilustrados»); un tomo o un número sigue siendo parte del título. */
export function separarTitulo(s) {
  const titulo = String(s ?? '').replace(/\s+/g, ' ').trim(), m = titulo.match(/^(.+?)\s*\(([^()]+)\)$/) ?? titulo.match(/^(.+?)\s+[-–]\s+(edici[oó]n .+)$/i);
  if (!m || (/\d|\b(vol|tomo|parte|libro|[ivx]+)\b/i.test(m[2]) && !/\bed(\.|ici[oó]n)/i.test(m[2]))) return { titulo, nota: '' };
  return { titulo: m[1], nota: m[2] };
}
function autores(lista) {
  const vistos = new Map();
  for (const a of Array.isArray(lista) ? lista : []) { const k = normalizar(a); if (k && (!vistos.has(k) || gritado(vistos.get(k)))) vistos.set(k, String(a).trim()); }
  return [...vistos.values()].slice(0, 2).map((a) => (gritado(a) ? enNombre(a) : a)).join(' y ');
}

/** Editoriales de una lista de ediciones, de la más repetida a la menos. */
export function contarEditoriales(libros) {
  const m = new Map();
  for (const { editorial } of libros) { const k = claveEditorial(editorial ?? ''); if (!k) continue; const e = m.get(k) ?? { nombre: editorial, n: 0, valores: [editorial] }; e.n++; m.set(k, e); }
  return [...m.values()].sort((a, b) => b.n - a.n);
}

const latino = (s) => !/[^\P{L}\p{Script=Latin}]/u.test(s);
/** Hasta dos autores. Si el catálogo trae un nombre en otro alfabeto, usa su forma latina más corta. */
export function autorLegible(nombres = [], otros = []) {
  if (nombres.length === 1 && !latino(nombres[0])) return otros.filter((x) => latino(x) && /^\p{Lu}\p{Ll}[\p{L} .'-]{2,}$/u.test(x)).sort((a, b) => a.length - b.length || a.localeCompare(b))[0] ?? nombres[0];
  return nombres.slice(0, 2).join(' y ');
}

const firma = (x) => x.isbn || normalizar(`${x.titulo} ${x.autor} ${x.editorial}`);
/** Junta listas sin repetir ediciones: gana la primera y la otra completa lo que falte. */
export function unir(...listas) {
  const m = new Map();
  for (const x of listas.flat()) { const k = firma(x), y = m.get(k); m.set(k, y ? { ...y, ...Object.fromEntries(Object.entries(x).filter(([c]) => !y[c])) } : x); }
  // Las ediciones escritas en otro alfabeto quedan al final.
  const otro = (x) => !latino(`${x.titulo} ${x.autor}`);
  return [...m.values()].sort((a, b) => otro(a) - otro(b));
}
/** Lo ya encontrado antes, para cuando no hay conexión. */
export function entreVistas(vistas, q, tope = 40) {
  const isbn = leerISBN(q), ps = normalizar(q).split(' ').filter((p) => p.length > 1);
  if (isbn) return vistas.filter((x) => x.isbn === isbn);
  return ps.length ? vistas.filter((x) => { const t = ` ${normalizar(`${x.titulo} ${x.autor} ${x.editorial} ${x.nota ?? ''}`)}`; return ps.every((p) => t.includes(` ${p}`)); }).slice(0, tope) : [];
}
