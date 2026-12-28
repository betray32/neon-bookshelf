import { perfilDe, reunir } from './autores.js';
import { buscadoresPara } from './catalogos.js';
import { h, segmento } from './dom.js';
import { normalizar } from './inventario.js';
import { GUSTOS, IDS } from './recomendar.js';
import { di, idiomaActual, local } from './textos.js';

const anio = (a) => (a < 0 ? di(`${-a} a. C.`, `${-a} BC`) : a);
const PAISES = { Rusia: 'Russia', Inglaterra: 'England', Irlanda: 'Ireland', 'Nueva Zelanda': 'New Zealand', Francia: 'France', Suiza: 'Switzerland', Alemania: 'Germany', 'Estados Unidos': 'United States', Gales: 'Wales', Escocia: 'Scotland', Polonia: 'Poland', España: 'Spain', Italia: 'Italy', Roma: 'Rome', Grecia: 'Greece', Dinamarca: 'Denmark', Rumania: 'Romania', 'Países Bajos': 'Netherlands', 'Corea del Sur': 'South Korea', Tíbet: 'Tibet', Japón: 'Japan', Canadá: 'Canada', Bélgica: 'Belgium', México: 'Mexico', Perú: 'Peru', Brasil: 'Brazil', Hungría: 'Hungary', Noruega: 'Norway', Chequia: 'Czechia' };
export const paisDe = (a) => di(a.pais, PAISES[a.pais] ?? a.pais);
export const vidaDe = (a) => (a.nace == null ? '' : a.muere == null ? di(`desde ${anio(a.nace)}`, `since ${anio(a.nace)}`) : `${anio(a.nace)} – ${anio(a.muere)}`);
const EPOCAS = [[-900, ['Antigüedad', 'Antiquity']], [500, ['Edad Media', 'Middle Ages']], [1450, ['Siglos XV a XVIII', '15th to 18th century']], [1780, ['Nacidos entre 1780 y 1849', 'Born 1780 to 1849']], [1850, ['Entre 1850 y 1899', '1850 to 1899']], [1900, ['Entre 1900 y 1939', '1900 to 1939']], [1940, ['Desde 1940', 'Since 1940']]];
const epocaDe = (a) => (a.nace == null ? null : EPOCAS.findLast(([desde]) => a.nace >= desde));
// Escala por tramos [año, píxeles]: lo antiguo se comprime y los siglos con más autores se abren.
const TRAMOS = [[-800, 20], [200, 900], [1450, 1300], [1780, 2150], [1850, 3000], [1900, 4150], [1950, 5250], [1990, 5650]];
const enLinea = (a) => { const i = Math.min(TRAMOS.length - 2, Math.max(0, TRAMOS.findLastIndex(([x]) => a >= x))), [a0, x0] = TRAMOS[i], [a1, x1] = TRAMOS[i + 1]; return x0 + (a - a0) / (a1 - a0) * (x1 - x0); };

/** Biblioteca de autores: lista por época, línea de tiempo y ficha de cada uno. */
export function panelAutores({ libros, inicial, abrirLibro, abrirEnlace, agregar }) {
  const todos = reunir(libros).sort((a, b) => (a.nace ?? 3000) - (b.nace ?? 3000) || a.nombre.localeCompare(b.nombre)), deNombre = new Map(todos.map((a) => [a.nombre, a]));
  let quien = 'todos', tema = '', q = '', actual = inicial ? deNombre.get(perfilDe(inicial)?.nombre ?? inicial) ?? null : null;
  const lista = h('div', { className: 'a-lista' }), centro = h('div', { className: 'a-centro' }), cuenta = h('p', { className: 'nota', role: 'status' });
  const pasa = () => { const ps = normalizar(q).split(' ').filter(Boolean); return todos.filter((a) => (quien === 'todos' || (quien === 'tuyos') === a.mios.length > 0) && (!tema || a.temas.includes(tema)) && (!ps.length || ps.every((p) => normalizar(`${a.nombre} ${a.pais} ${a.obras.map((o) => o.titulo).join(' ')}`).includes(p)))); };
  const boton = (a, clase) => h('button', { className: `${clase}${a.mios.length ? ' tuyo' : ' nuevo'}${a === actual ? ' elegido' : ''}`, 'aria-current': a === actual ? 'true' : null, onclick: () => ver(a) });

  function pintarLista() {
    const salen = pasa(), grupos = Map.groupBy(salen, epocaDe), y = lista.scrollTop;
    cuenta.textContent = di(`${salen.length} ${salen.length === 1 ? 'autor' : 'autores'}, ${salen.filter((a) => a.mios.length).length} en tu biblioteca`, `${salen.length} ${salen.length === 1 ? 'author' : 'authors'}, ${salen.filter((a) => a.mios.length).length} in your library`);
    lista.replaceChildren(...[...EPOCAS, null].flatMap((e) => { const as = grupos.get(e); return as ? [h('h4', {}, e ? di(...e[1]) : di('Sin fecha conocida', 'No known date')), ...as.map((a) => { const b = boton(a, 'a-fila'); b.append(h('i'), h('b', {}, a.nombre), h('span', {}, a.mios.length ? di(`${a.mios.length} ${a.mios.length === 1 ? 'libro' : 'libros'}`, `${a.mios.length} ${a.mios.length === 1 ? 'book' : 'books'}`) : '')); return b; })] : []; }),
      ...(salen.length ? [] : [h('p', { className: 'n-espera' }, di('Nadie con ese nombre. Prueba con un país o una obra.', 'No one by that name. Try a country or a work.'))]));
    lista.scrollTop = y;
    return salen;
  }
  function linea(salen) {
    const conAnio = salen.filter((a) => a.nace != null), finales = [], ALTO = 34;
    const puestos = conAnio.map((a) => { const x = enLinea(a.nace), ancho = a.nombre.length * 7.6 + 30; let c = finales.findIndex((f) => f <= x); if (c < 0) c = finales.push(0) - 1; finales[c] = x + ancho + 8; return { a, x, c }; });
    const alto = Math.max(260, finales.length * ALTO + 46), marcas = [-800, -400, 1, 1000, 1500, 1600, 1700, 1800, 1825, 1850, 1875, 1900, 1925, 1950, 1975];
    const cinta = h('div', { className: 'a-linea', tabindex: '0', role: 'group', 'aria-label': di('Línea de tiempo de autores', 'Author timeline'), onwheel: (e) => { if (!e.deltaX && !e.ctrlKey && cinta.scrollHeight <= cinta.clientHeight + 4) { cinta.scrollLeft += e.deltaY; e.preventDefault(); } } },
      h('div', { className: 'a-cinta', style: { width: '5900px', height: `${alto}px` } }, marcas.map((m) => h('span', { className: 'a-marca', style: { left: `${enLinea(m)}px` } }, anio(m))),
        puestos.map(({ a, x, c }) => { const b = boton(a, 'a-nombre'); Object.assign(b.style, { left: `${x}px`, top: `${c * ALTO + 38}px` }); b.title = `${a.nombre}, ${vidaDe(a)}`; b.append(a.nombre); return b; })));
    requestAnimationFrame(() => { cinta.scrollLeft = q || quien !== 'todos' || tema ? Math.max(0, (puestos[0]?.x ?? 0) - 60) : enLinea(1800) - 60; });
    const saltos = [[-800, di('Antigüedad', 'Antiquity')], [1450, di('Siglo XV', '15th century')], [1780, di('Siglo XVIII', '18th century')], [1850, '1850'], [1900, '1900'], [1940, '1940']];
    return [h('header', { className: 'a-cabeza' }, h('div', {}, h('h3', {}, di('Todos en una línea', 'Everyone on one line')), h('p', { className: 'nota' }, di('Cada nombre parte en su año de nacimiento. Elige uno para ver su vida y sus libros.', 'Each name starts at the year of birth. Pick one to see their life and books.'))),
      h('p', { className: 'd-leyenda' }, h('span', {}, h('i', { className: 'tuyo' }), di('En tu biblioteca', 'In your library')), h('span', {}, h('i', { className: 'nuevo' }), di('Por descubrir', 'To discover')))),
    h('div', { className: 'd-chips' }, saltos.map(([a, n]) => h('button', { className: 'd-chip', onclick: () => cinta.scrollTo({ left: enLinea(a) - 40, behavior: 'smooth' }) }, n))), cinta];
  }
  const tiendas = (texto) => h('div', { className: 'd-chips' }, buscadoresPara(window.biblioteca.region).slice(0, 6).map((b) => h('button', { className: 'd-chip', onclick: () => abrirEnlace(b.url(texto)) }, b.nombre)));
  function ficha(a) {
    const cerca = [...new Set([...a.cerca, ...todos.filter((x) => x.cerca.includes(a.nombre)).map((x) => x.nombre)])].map((n) => deNombre.get(n)).filter(Boolean).slice(0, 9);
    const nuevas = new Set(a.faltan), detalle = h('div', { className: 'a-detalle' });
    const mirar = (o) => { const suyo = !nuevas.has(o) && a.mios.find((l) => normalizar(l.titulo).includes(normalizar(o.titulo))); detalle.replaceChildren(h('h4', {}, `${o.titulo}, ${anio(o.anio)}`), suyo ? h('button', { onclick: () => abrirLibro(suyo.id) }, di('Abrir su ficha', 'Open its page')) : nuevas.has(o) ? h('div', { className: 'a-buscar' }, h('p', { className: 'nota' }, di('Buscarlo en:', 'Look for it at:')), tiendas(`${o.titulo} ${a.nombre}`), h('button', { className: 'texto', onclick: () => agregar({ titulo: o.titulo, autor: a.nombre }) }, di('Ya lo tengo, agregarlo', 'I own it, add it'))) : h('p', { className: 'nota' }, di('Está en tu biblioteca.', 'It is in your library.'))); };
    const obras = [...a.obras].sort((x, y) => x.anio - y.anio), primera = a.obras[a.inicio];
    return [h('button', { className: 'texto d-volver', onclick: () => ver(null) }, di('← Línea de tiempo', '← Timeline')),
      h('header', { className: 'd-portada' }, h('h3', {}, a.nombre), h('p', { className: 'd-pregunta' }, [paisDe(a), vidaDe(a)].filter(Boolean).join(', ')), a.clave && h('p', { className: 'a-clave' }, a.clave), a.vida ? h('p', {}, a.vida) : h('p', { className: 'nota' }, di('Todavía no hay una reseña de este autor. Puedes escribirla en la ficha de uno de sus libros.', 'No profile for this author yet. You can write one on the page of one of their books.')),
        idiomaActual() === 'en' && a.vida ? h('p', { className: 'nota' }, 'Profiles and titles are in Spanish for now.') : ''),
      a.temas.length ? h('div', { className: 'd-chips' }, a.temas.map((x) => h('button', { className: 'd-chip', onclick: () => { tema = x; selector.value = x; ver(null); } }, di(...GUSTOS[x])))) : '',
      a.mios.length ? h('section', {}, h('h4', {}, di('En tu biblioteca', 'In your library')), h('div', { className: 'd-tapas' }, a.mios.map((l) => h('button', { className: 'd-tapa', title: l.titulo, 'aria-label': l.titulo, style: { background: l.color }, onclick: () => abrirLibro(l.id) }, l.portada ? h('img', { src: `/portadas/${l.portada}`, alt: '', loading: 'lazy' }) : h('span', { className: 'a-lomo' }, l.titulo))))) : '',
      obras.length ? h('section', {}, h('h4', {}, di('Sus obras, en orden', 'Works, in order')), h('ol', { className: 'a-obras' }, obras.map((o) => h('li', { className: nuevas.has(o) ? 'nuevo' : 'tuyo' }, h('span', {}, anio(o.anio)), h('button', { className: 'texto', onclick: () => mirar(o) }, o.titulo), h('small', {}, [!nuevas.has(o) && di('la tienes', 'you have it'), o === primera && di('buen comienzo', 'good place to start')].filter(Boolean).join(', '))))), detalle) : h('section', {}, h('h4', {}, di('Buscar más libros suyos', 'Find more of their books')), tiendas(a.nombre)),
      cerca.length ? h('section', {}, h('h4', {}, di('Autores cercanos', 'Kindred authors')), h('div', { className: 'd-chips' }, cerca.map((x) => { const b = boton(x, 'd-chip a-chip'); b.append(x.nombre); return b; }))) : ''];
  }
  function ver(a) {
    actual = a;
    const salen = pintarLista();
    centro.replaceChildren(...(a ? ficha(a) : linea(salen)).filter(Boolean));
    centro.scrollTop = 0;
    if (a) lista.querySelector('.elegido')?.scrollIntoView({ block: 'nearest' });
  }
  const selector = h('select', { 'aria-label': di('Tema', 'Theme'), onchange: (e) => { tema = e.target.value; ver(null); } }, h('option', { value: '' }, di('Todos los temas', 'All themes')), IDS.map((k) => h('option', { value: k }, di(...GUSTOS[k]))));
  const quienes = h('div'), pintarQuien = () => quienes.replaceChildren(segmento('autores', di('Mostrar', 'Show'), [['todos', di('Todos', 'All')], ['tuyos', di('Los que tengo', 'The ones I have')], ['nuevos', di('Por descubrir', 'To discover')]], quien, (x) => { quien = x; pintarQuien(); quienes.querySelector(`[data-foco=autores-${x}]`).focus(); ver(null); }));
  pintarQuien();
  let espera;
  const zona = h('div', { className: 'a-zona' },
    h('div', { className: 'd-mando' }, quienes, selector, h('input', { type: 'search', placeholder: di('Autor, país u obra', 'Author, country or work'), 'aria-label': di('Buscar autor, país u obra', 'Search author, country or work'), oninput: (e) => { q = e.target.value; clearTimeout(espera); espera = setTimeout(() => ver(null), 130); } }), cuenta),
    lista, centro);
  ver(actual);
  return zona;
}
