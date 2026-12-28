import { perfilDe, reunir, tengo } from './autores.js';
import { buscadoresPara, sobreAutor } from './catalogos.js';
import { contemporaneos, edadFinal, efemerides, faltanDias, lineaDeVida } from './detalle.js';
import { h, segmento } from './dom.js';
import { normalizar } from './inventario.js';
import { GUSTOS, IDS } from './recomendar.js';
import { di, idiomaActual } from './textos.js';
import VIDAS from './vidas.js';

const anio = (a) => (a < 0 ? di(`${-a} a. C.`, `${-a} BC`) : a);
const PAISES = { Rusia: 'Russia', Inglaterra: 'England', Irlanda: 'Ireland', 'Nueva Zelanda': 'New Zealand', Francia: 'France', Suiza: 'Switzerland', Alemania: 'Germany', 'Estados Unidos': 'United States', Gales: 'Wales', Escocia: 'Scotland', Polonia: 'Poland', España: 'Spain', Italia: 'Italy', Roma: 'Rome', Grecia: 'Greece', Dinamarca: 'Denmark', Rumania: 'Romania', 'Países Bajos': 'Netherlands', 'Corea del Sur': 'South Korea', Tíbet: 'Tibet', Japón: 'Japan', Canadá: 'Canada', Bélgica: 'Belgium', México: 'Mexico', Perú: 'Peru', Brasil: 'Brazil', Hungría: 'Hungary', Noruega: 'Norway', Chequia: 'Czechia' };
export const paisDe = (a) => di(a.pais, PAISES[a.pais] ?? a.pais);
export const vidaDe = (a) => (a.nace == null ? '' : a.muere == null ? (a.nace < 1900 ? di(`hacia ${anio(a.nace)}`, `c. ${anio(a.nace)}`) : di(`desde ${anio(a.nace)}`, `since ${anio(a.nace)}`)) : `${anio(a.nace)} – ${anio(a.muere)}`);
const EPOCAS = [[-900, ['Antigüedad', 'Antiquity']], [500, ['Edad Media', 'Middle Ages']], [1450, ['Siglos XV a XVIII', '15th to 18th century']], [1780, ['Nacidos entre 1780 y 1849', 'Born 1780 to 1849']], [1850, ['Entre 1850 y 1899', '1850 to 1899']], [1900, ['Entre 1900 y 1939', '1900 to 1939']], [1940, ['Desde 1940', 'Since 1940']]];
const epocaDe = (a) => (a.nace == null ? null : EPOCAS.findLast(([desde]) => a.nace >= desde));
// Escala por tramos [año, píxeles]: lo antiguo se comprime y los siglos con más autores se abren.
const TRAMOS = [[-800, 20], [200, 900], [1450, 1300], [1780, 2150], [1850, 3000], [1900, 4150], [1950, 5250], [1990, 5650]];
const enLinea = (a) => { const i = Math.min(TRAMOS.length - 2, Math.max(0, TRAMOS.findLastIndex(([x]) => a >= x))), [a0, x0] = TRAMOS[i], [a1, x1] = TRAMOS[i + 1]; return x0 + (a - a0) / (a1 - a0) * (x1 - x0); };

const fecha = ([dia, mes]) => new Intl.DateTimeFormat(idiomaActual(), { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(Date.UTC(2024, mes - 1, dia));
const cuando = (n) => (n === 0 ? di('hoy', 'today') : n === 1 ? di('mañana', 'tomorrow') : di(`en ${n} días`, `in ${n} days`));
const iniciales = (n) => n.replace(/\(.*\)/, '').split(/\s+/).filter((x) => /^\p{Lu}/u.test(x)).map((x) => x[0]).filter((_, i, l) => i === 0 || i === l.length - 1).join('');
const retratoDe = (a) => (a.dato?.r ? `/autores/${a.dato.r}.jpg` : null);
/** Retrato, o sus iniciales si no hay uno libre y bueno. */
const cara = (a, clase) => (retratoDe(a) ? h('img', { className: clase, src: retratoDe(a), alt: '', loading: 'lazy', decoding: 'async' }) : h('span', { className: `${clase} v-letras`, 'aria-hidden': 'true' }, iniciales(a.nombre)));
const cuantosLibros = (n) => di(`${n} ${n === 1 ? 'libro' : 'libros'}`, `${n} ${n === 1 ? 'book' : 'books'}`);

/** Autores: buscador con retratos, línea de tiempo general y la página de cada uno. */
export function panelAutores({ libros, inicial, abrirLibro, abrirEnlace, agregar }) {
  const todos = reunir(libros).map((a) => ({ ...a, dato: VIDAS[a.nombre] })).sort((a, b) => (a.nace ?? 3000) - (b.nace ?? 3000) || a.nombre.localeCompare(b.nombre)), deNombre = new Map(todos.map((a) => [a.nombre, a]));
  let quien = 'todos', tema = '', q = '', modo = 'retratos', actual = inicial ? deNombre.get(perfilDe(inicial)?.nombre ?? inicial) ?? null : null, altura = 0;
  const centro = h('div', { className: 'v-centro' }), cuenta = h('p', { className: 'nota', role: 'status' });
  const limpio = (a) => normalizar(`${a.nombre} ${a.pais} ${a.obras.map((o) => o.titulo).join(' ')}`);
  const pasa = () => {
    const ps = normalizar(q).split(' ').filter(Boolean), nombre = (a) => normalizar(a.nombre);
    const salen = todos.filter((a) => (quien === 'todos' || (quien === 'tuyos') === a.mios.length > 0) && (!tema || a.temas.includes(tema)) && ps.every((p) => limpio(a).includes(p)));
    // Con texto escrito, primero quienes calzan por nombre.
    return ps.length ? salen.sort((a, b) => ps.every((p) => nombre(b).includes(p)) - ps.every((p) => nombre(a).includes(p))) : salen;
  };
  const persona = (a) => h('button', { className: `v-persona${a.mios.length ? ' tuyo' : ''}`, onclick: () => ver(a) }, cara(a, 'v-mini'), h('span', {}, h('b', {}, a.nombre), h('small', {}, a.mios.length ? cuantosLibros(a.mios.length) : vidaDe(a))));

  function linea(salen) {
    const conAnio = salen.filter((a) => a.nace != null), finales = [], ALTO = 34;
    const puestos = conAnio.map((a) => { const x = enLinea(a.nace), ancho = a.nombre.length * 7.6 + 30; let c = finales.findIndex((f) => f <= x); if (c < 0) c = finales.push(0) - 1; finales[c] = x + ancho + 8; return { a, x, c }; });
    const alto = Math.max(260, finales.length * ALTO + 46), marcas = [-800, -400, 1, 1000, 1500, 1600, 1700, 1800, 1825, 1850, 1875, 1900, 1925, 1950, 1975];
    const cinta = h('div', { className: 'a-linea', tabindex: '0', role: 'group', 'aria-label': di('Línea de tiempo de autores', 'Author timeline'), onwheel: (e) => { if (!e.deltaX && !e.ctrlKey && cinta.scrollHeight <= cinta.clientHeight + 4) { cinta.scrollLeft += e.deltaY; e.preventDefault(); } } },
      h('div', { className: 'a-cinta', style: { width: '5900px', height: `${alto}px` } }, marcas.map((m) => h('span', { className: 'a-marca', style: { left: `${enLinea(m)}px` } }, anio(m))),
        puestos.map(({ a, x, c }) => h('button', { className: `a-nombre ${a.mios.length ? 'tuyo' : 'nuevo'}`, title: `${a.nombre}, ${vidaDe(a)}`, style: { left: `${x}px`, top: `${c * ALTO + 38}px` }, onclick: () => ver(a) }, a.nombre))));
    requestAnimationFrame(() => { cinta.scrollLeft = q || quien !== 'todos' || tema ? Math.max(0, (puestos[0]?.x ?? 0) - 60) : enLinea(1800) - 60; });
    const saltos = [[-800, di('Antigüedad', 'Antiquity')], [1450, di('Siglo XV', '15th century')], [1780, di('Siglo XVIII', '18th century')], [1850, '1850'], [1900, '1900'], [1940, '1940']];
    return [h('div', { className: 'v-saltos' }, h('div', { className: 'd-chips' }, saltos.map(([a, n]) => h('button', { className: 'd-chip', onclick: () => cinta.scrollTo({ left: enLinea(a) - 40, behavior: 'smooth' }) }, n))), h('p', { className: 'd-leyenda' }, h('span', {}, h('i', { className: 'tuyo' }), di('En tu biblioteca', 'In your library')), h('span', {}, h('i', { className: 'nuevo' }), di('Por descubrir', 'To discover')))), cinta];
  }
  const tarjeta = (a) => h('button', { className: `v-tarjeta${a.mios.length ? ' tuyo' : ''}`, 'data-foco': `autor-${a.nombre}`, onclick: () => ver(a) }, cara(a, 'v-cara'), a.mios.length ? h('em', {}, cuantosLibros(a.mios.length)) : '', h('span', {}, h('b', {}, a.nombre), h('small', {}, vidaDe(a) || di('Sin fechas', 'No dates'))));
  function hoy() {
    const es = efemerides(todos), deHoy = es.filter((x) => x.faltan === 0), salen = (deHoy.length ? deHoy : es).slice(0, 3);
    if (!salen.length) return '';
    return h('section', { className: 'v-hoy' }, h('h3', {}, deHoy.length ? di('Un día como hoy', 'On this day') : di('Próximas efemérides', 'Coming anniversaries')), h('div', {}, salen.map((x) => h('button', { onclick: () => ver(x.a) }, cara(x.a, 'v-mini'), h('span', {}, h('b', {}, x.tipo === 'nace' ? di(`Nace ${x.a.nombre}`, `${x.a.nombre} is born`) : di(`Muere ${x.a.nombre}`, `${x.a.nombre} dies`)), h('small', {}, di(`${fecha([x.dia, x.mes])} de ${x.tipo === 'nace' ? x.a.nace : x.a.muere}`, `${fecha([x.dia, x.mes])}, ${x.tipo === 'nace' ? x.a.nace : x.a.muere}`), x.faltan ? `, ${cuando(x.faltan)}` : ''))))));
  }
  function retratos(salen) {
    if (!salen.length) return [h('p', { className: 'n-espera' }, di('Nadie con ese nombre. Prueba con un país o una obra.', 'No one by that name. Try a country or a work.'))];
    if (q) return [h('div', { className: 'v-rejilla' }, salen.map(tarjeta))];
    const grupos = Map.groupBy(salen, epocaDe);
    return [quien === 'todos' && !tema ? hoy() : '', ...[...EPOCAS, null].flatMap((e) => { const as = grupos.get(e); return as ? [h('section', { className: 'v-epoca' }, h('h3', {}, e ? di(...e[1]) : di('Sin fecha conocida', 'No known date')), h('div', { className: 'v-rejilla' }, as.map(tarjeta)))] : []; })];
  }

  const tiendas = (texto) => h('div', { className: 'd-chips' }, buscadoresPara(window.biblioteca.region).slice(0, 6).map((b) => h('button', { className: 'd-chip', onclick: () => abrirEnlace(b.url(texto)) }, b.nombre)));
  function perfil(a) {
    const libroDe = (o) => tengo(o.titulo, a.nombre, a.mios), primera = a.obras[a.inicio], d = a.dato ?? {}, enObras = new Set(a.obras.map(libroDe).filter(Boolean).map((l) => l.id)), aparte = a.mios.filter((l) => !enObras.has(l.id));
    const cerca = [...new Set([...a.cerca, ...todos.filter((x) => x.cerca.includes(a.nombre)).map((x) => x.nombre)])].map((n) => deNombre.get(n)).filter(Boolean).slice(0, 8), epoca = contemporaneos(a, todos).filter((x) => !cerca.includes(x));
    const seccion = (titulo, ...hs) => h('section', {}, h('h4', {}, titulo), ...hs), detalle = h('div', { className: 'a-detalle' });
    const mirar = (o) => { detalle.replaceChildren(h('h4', {}, `${o.titulo}, ${anio(o.anio)}`), h('p', { className: 'nota' }, di('Buscarlo en:', 'Look for it at:')), tiendas(`${o.titulo} ${a.nombre}`), h('button', { className: 'texto', onclick: () => agregar({ titulo: o.titulo, autor: a.nombre }) }, di('Ya lo tengo, agregarlo', 'I own it, add it'))); detalle.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    const tapa = (l) => (l.portada ? h('img', { src: `/portadas/${l.portada}`, alt: '', loading: 'lazy' }) : h('span', { className: 'v-lomo', style: { background: l.color } }, l.titulo));
    const obra = (titulo, cuando, l, o) => h('button', { className: `v-obra ${l ? 'tuyo' : 'nuevo'}`, onclick: () => (l ? abrirLibro(l.id) : mirar(o)) }, l ? tapa(l) : h('span', { className: 'v-lomo' }, titulo), h('b', {}, titulo), h('small', {}, [cuando, o && o === primera && di('buen comienzo', 'good place to start')].filter(Boolean).join(', ')), l ? h('em', {}, di('La tienes', 'You own it')) : h('em', {}, di('Por descubrir', 'To discover')));
    const obras = [...a.obras].sort((x, y) => x.anio - y.anio), linea = lineaDeVida(a, libroDe), lugar = (x) => (x?.[2] ? di(` en ${x[2]}`, ` in ${x[2]}`) : '');
    const paso = (x) => {
      const texto = x.tipo === 'nace' ? [di(`Nace${lugar(x.dato)}`, `Born${lugar(x.dato)}`)] : x.tipo === 'muere' ? [x.texto ?? di(`Muere${lugar(x.dato)}`, `Dies${lugar(x.dato)}`)] : x.tipo === 'hito' ? [x.texto] : [h('button', { className: 'texto', onclick: () => (x.libro ? abrirLibro(x.libro.id) : mirar(x.obra)) }, x.obra.titulo), x.libro && h('em', {}, di('La tienes', 'You own it'))];
      return h('li', { className: `${x.tipo}${x.tipo === 'obra' ? (x.libro ? ' tuyo' : ' nuevo') : ''}` }, h('time', {}, h('b', {}, String(anio(x.anio))), x.edad ? h('small', {}, di(`${x.edad} años`, `age ${x.edad}`)) : ''), h('div', {}, h('p', {}, texto.filter(Boolean)), x.libro?.momento && h('small', {}, x.libro.momento)));
    };
    const fechas = [[d.n, di('Nacimiento', 'Birth'), a.nace], [d.m, di('Muerte', 'Death'), a.muere]].filter(([x]) => x?.[0]).sort((x, y) => faltanDias(x[0]) - faltanDias(y[0])), foto = retratoDe(a), edad = edadFinal(a), tapaFondo = a.mios.find((l) => l.portada)?.portada, fondo = foto ?? (tapaFondo ? `/portadas/${tapaFondo}` : null);
    return [h('header', { className: `v-portada${foto ? ' con-foto' : ''}` },
      h('div', { className: 'v-fondo', 'aria-hidden': 'true', style: fondo ? { 'background-image': `url("${fondo}")` } : {} }),
      h('button', { className: 'texto v-volver', 'data-foco': 'volver', onclick: () => ver(null) }, di('← Todos los autores', '← All authors')),
      cara(a, 'v-retrato'),
      h('div', { className: 'v-titulo' }, h('h3', {}, a.nombre), h('p', { className: 'v-fechas' }, [paisDe(a), vidaDe(a), edad && (edad.exacta ? di(`vivió ${edad.anios} años`, `lived ${edad.anios} years`) : di(`vivió unos ${edad.anios} años`, `lived about ${edad.anios} years`))].filter(Boolean).join(', ')), a.clave && h('p', { className: 'v-clave' }, a.clave),
        a.vida ? h('p', { className: 'v-vida' }, a.vida) : h('p', { className: 'nota' }, di('Todavía no hay una reseña de este autor. Puedes escribirla en la ficha de uno de sus libros.', 'No profile for this author yet. You can write one on the page of one of their books.')),
        idiomaActual() === 'en' && a.vida ? h('p', { className: 'nota' }, 'Profiles and titles are in Spanish for now.') : '',
        h('div', { className: 'd-chips' }, a.mios.length ? h('span', { className: 'v-tengo' }, di(`${cuantosLibros(a.mios.length)} en tu biblioteca`, `${cuantosLibros(a.mios.length)} in your library`)) : '', a.temas.map((x) => h('button', { className: 'd-chip', onclick: () => { tema = x; selector.value = x; ver(null); } }, di(...GUSTOS[x])))))),
    h('div', { className: 'v-cuerpo' },
      h('div', {},
        obras.length || aparte.length ? seccion(obras.length ? di('Obras principales', 'Major works') : di('En tu biblioteca', 'In your library'), h('div', { className: 'v-obras' }, obras.map((o) => obra(o.titulo, anio(o.anio), libroDe(o), o)), aparte.map((l) => obra(l.titulo, l.escrito, l))), detalle) : '',
        !obras.length ? seccion(di('Buscar más libros suyos', 'Find more of their books'), tiendas(a.nombre)) : '',
        linea.length > 1 ? seccion(di('Línea de tiempo', 'Timeline'), h('ol', { className: 'v-linea' }, linea.map(paso))) : '',
        epoca.length ? seccion(di('Vivieron en su misma época', 'Alive at the same time'), h('div', { className: 'v-gente ancha' }, epoca.slice(0, 8).map(persona))) : ''),
      h('aside', {},
        d.c?.length ? seccion(di('Curiosidades', 'Did you know?'), h('ul', { className: 'v-curiosas' }, d.c.map((x) => h('li', {}, x)))) : '',
        fechas.length ? seccion(di('Efemérides', 'Anniversaries'), h('dl', { className: 'v-efemerides' }, fechas.map(([x, n, y]) => { const f = faltanDias(x); return h('div', { className: f === 0 ? 'hoy' : '' }, h('dt', {}, fecha(x)), h('dd', {}, `${n}, ${y}`), h('dd', {}, f === 0 ? di('Es hoy', 'It is today') : cuando(f))); }))) : '',
        seccion(di('Leer más', 'Read more'), h('div', { className: 'd-chips' }, sobreAutor(a, { ingles: idiomaActual() === 'en' }).map((x) => h('button', { className: 'd-chip', title: di('Se abre en tu navegador', 'Opens in your browser'), onclick: () => abrirEnlace(x.url) }, x.nombre)))),
        cerca.length ? seccion(di('Autores cercanos', 'Kindred authors'), h('div', { className: 'v-gente' }, cerca.map(persona))) : '',
        d.cr ? h('p', { className: 'v-credito' }, di(`Retrato: ${d.cr}, en Wikimedia Commons.`, `Portrait: ${d.cr}, on Wikimedia Commons.`)) : ''))].filter(Boolean);
  }
  function ver(a) {
    const antes = actual;
    if (!antes && a) altura = centro.scrollTop;
    actual = a;
    const salen = pasa(), tuyos = salen.filter((x) => x.mios.length).length;
    cuenta.textContent = di(`${salen.length} ${salen.length === 1 ? 'autor' : 'autores'}, ${tuyos} en tu biblioteca`, `${salen.length} ${salen.length === 1 ? 'author' : 'authors'}, ${tuyos} in your library`);
    zona.classList.toggle('en-perfil', !!a);
    centro.className = `v-centro ${a ? 'perfil' : modo}`;
    centro.replaceChildren(...(a ? perfil(a) : modo === 'linea' ? linea(salen) : retratos(salen)).filter(Boolean));
    centro.querySelector('.con-foto')?.style.setProperty('--foto', `url("${retratoDe(a)}")`);
    centro.scrollTop = a || !antes ? 0 : altura;
    if (a) centro.querySelector('[data-foco=volver]').focus({ preventScroll: true });
    else if (antes) centro.querySelector(`[data-foco="autor-${CSS.escape(antes.nombre)}"]`)?.focus({ preventScroll: true });
  }
  const selector = h('select', { 'aria-label': di('Tema', 'Theme'), onchange: (e) => { tema = e.target.value; ver(null); } }, h('option', { value: '' }, di('Todos los temas', 'All themes')), IDS.map((k) => h('option', { value: k }, di(...GUSTOS[k]))));
  const quienes = h('div'), modos = h('div');
  const pintarMandos = () => {
    quienes.replaceChildren(segmento('autores', di('Mostrar', 'Show'), [['todos', di('Todos', 'All')], ['tuyos', di('Los que tengo', 'The ones I have')], ['nuevos', di('Por descubrir', 'To discover')]], quien, (x) => { quien = x; pintarMandos(); ver(null); }));
    modos.replaceChildren(segmento('modo-autores', di('Vista', 'View'), [['retratos', di('Retratos', 'Portraits')], ['linea', di('Línea de tiempo', 'Timeline')]], modo, (x) => { modo = x; pintarMandos(); ver(null); }));
  };
  pintarMandos();
  let espera;
  const buscar = h('input', { type: 'search', className: 'v-buscar', placeholder: di('Busca un autor, un país o una obra', 'Search an author, a country or a work'), 'aria-label': di('Buscar autor, país u obra', 'Search author, country or work'),
    oninput: (e) => { q = e.target.value; clearTimeout(espera); espera = setTimeout(() => { modo = 'retratos'; pintarMandos(); ver(null); }, 130); },
    onkeydown: (e) => { if (e.key !== 'Enter' || !q.trim()) return; e.preventDefault(); clearTimeout(espera); const [primero] = pasa(); if (primero) ver(primero); } });
  const zona = h('div', { className: 'v-zona' }, h('div', { className: 'v-mando' }, buscar, h('div', { className: 'v-filtros' }, quienes, selector, modos, cuenta)), centro);
  ver(actual);
  return zona;
}
