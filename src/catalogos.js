// Dónde buscar un libro fuera de la app. Las páginas se abren en el navegador; nada se compra ni se envía solo.
const b = (id, nombre, base) => ({ id, nombre, url: (q) => base + encodeURIComponent(q) });
export const BUSCADORES = [
  b('buscalibre', 'Buscalibre', 'https://www.buscalibre.cl/libros/search?q='),
  b('antartica', 'Antártica', 'https://www.antartica.cl/catalogsearch/result/?q='),
  b('trayecto', 'Trayecto', 'https://www.trayectobookstore.cl/search?q='),
  b('catalonia', 'Catalonia', 'https://www.libreriacatalonia.cl/search?q='),
  b('queleo', 'Qué Leo', 'https://queleochile.cl/?post_type=product&s='),
  b('ulises', 'Ulises', 'https://uliseslastarria.cl/?post_type=product&s='),
  b('casadellibro', 'Casa del Libro', 'https://www.casadellibro.com/?query='),
  b('google', 'Google Books', 'https://www.google.com/search?tbm=bks&q='),
  b('goodreads', 'Goodreads', 'https://www.goodreads.com/search?q='),
  b('openlibrary', 'Open Library', 'https://openlibrary.org/search?q='),
];
/** Para leer más sobre un autor o un libro. */
export const REFERENCIAS = [
  b('wikipedia', 'Wikipedia', 'https://es.wikipedia.org/w/index.php?search='),
  b('wikipedia-en', 'Wikipedia', 'https://en.wikipedia.org/w/index.php?search='),
  b('autor-openlibrary', 'Open Library', 'https://openlibrary.org/search/authors?q='),
  b('archivo', 'Internet Archive', 'https://archive.org/search?query='),
  b('gutenberg', 'Proyecto Gutenberg', 'https://www.gutenberg.org/ebooks/search/?query='),
];
const de = (id) => [...BUSCADORES, ...REFERENCIAS].find((x) => x.id === id);
const wiki = (ingles) => de(ingles ? 'wikipedia-en' : 'wikipedia');
/** Páginas sobre un autor. Las obras libres de derechos solo se ofrecen si murió hace más de 70 años. */
export function sobreAutor({ nombre, muere = null }, { ingles = false, hoy = new Date().getFullYear() } = {}) {
  const libre = muere != null && hoy - muere > 70, plano = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return [[wiki(ingles), nombre], [de('goodreads'), nombre], [de('autor-openlibrary'), nombre], ...(libre ? [[de('gutenberg'), plano], [de('archivo'), plano]] : [])].map(([x, q]) => ({ nombre: x.nombre, url: x.url(q) }));
}
/** Páginas sobre un libro que ya se tiene. */
export const sobreLibro = ({ titulo, autor }, { ingles = false } = {}) => [wiki(ingles), de('goodreads'), de('google'), de('openlibrary')].map((x) => ({ nombre: x.nombre, url: x.url([titulo, autor].filter(Boolean).join(' ').slice(0, 200)) }));
const DE_CHILE = ['buscalibre', 'antartica', 'trayecto', 'catalonia', 'queleo', 'ulises'];
export const buscadoresPara = (region) => (region === 'CL' ? BUSCADORES : BUSCADORES.filter((x) => !DE_CHILE.includes(x.id)));
/** Solo se abren búsquedas en estas páginas. */
export const esBusqueda = (url) => typeof url === 'string' && url.length < 700 && [...BUSCADORES, ...REFERENCIAS].some((x) => url.startsWith(x.url('')) && !url.slice(x.url('').length).match(/[\s&#]/));

/** Deja solo un ISBN válido de 10 o 13 dígitos, o vacío. */
export function leerISBN(s) {
  const n = String(s ?? '').replace(/[\s-]/g, '').toUpperCase();
  if (/^97[89]\d{10}$/.test(n)) return [...n].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0) % 10 ? '' : n;
  if (/^\d{9}[\dX]$/.test(n)) return [...n].reduce((a, c, i) => a + (c === 'X' ? 10 : Number(c)) * (10 - i), 0) % 11 ? '' : n;
  return '';
}
