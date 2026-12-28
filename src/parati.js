import { buscadoresPara } from './catalogos.js';
import { h, segmento } from './dom.js';
import { GUSTOS, IDS, perfilar, recomendar } from './recomendar.js';
import { di, t } from './textos.js';

const leer = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } };
const nombre = (id) => di(GUSTOS[id][0], GUSTOS[id][1]);

/** El nombre dentro de una frase; los lugares conservan su mayúscula. */
const menor = (id) => { const n = nombre(id); return ['america', 'japon'].includes(id) || n.startsWith('Eastern') ? n : n[0].toLowerCase() + n.slice(1); };

/** Recomendaciones calculadas en este computador. Todo se puede corregir: gustos, temas de cada libro y lo descartado. */
export function panelParaTi({ libros, cambiar, abrirLibro, abrirEnlace, abrirAutor, agregar }) {
  const zona = h('div', { className: 'd-cuerpo p-zona' });
  let gustos = leer('gustos').filter((x) => IDS.includes(x)), descartes = new Set(leer('descartes')), tema = null, abierta = null, q = '', cuantos = 9;
  const guardarGustos = (x) => { gustos = x; localStorage.setItem('gustos', JSON.stringify(x)); };
  const porque = (r) => {
    const suyos = r.mios.length, cerca = r.puente.slice(0, 2).map((a) => a.nombre);
    if (suyos) return di(`Ya tienes ${suyos === 1 ? 'un libro' : `${suyos} libros`} de este autor y este te falta.`, `You already have ${suyos === 1 ? 'one book' : `${suyos} books`} by this author, but not this one.`);
    if (cerca.length) return di(`Conversa con ${cerca.join(' y ')}, que ya ${cerca.length > 1 ? 'están' : 'está'} en tu biblioteca.`, `In conversation with ${cerca.join(' and ')}, already in your library.`);
    return di(`Entra por ${menor(r.tema)}, de lo que más te acompaña.`, `A way in through ${menor(r.tema)}, one of your strongest themes.`);
  };
  const tarjeta = (r) => {
    const clave = `${r.autor.nombre}|${r.obra.titulo}`, donde = h('div', { className: 'd-chips', hidden: true }, buscadoresPara(window.biblioteca.region).slice(0, 6).map((b) => h('button', { className: 'd-chip', onclick: () => abrirEnlace(b.url(`${r.obra.titulo} ${r.autor.nombre}`)) }, b.nombre)));
    return h('article', { className: 'd-tarjeta' }, h('h3', {}, r.obra.titulo), h('button', { className: 'texto p-autor', onclick: () => abrirAutor(r.autor.nombre) }, `${r.autor.nombre}, ${r.obra.anio < 0 ? di(`${-r.obra.anio} a. C.`, `${-r.obra.anio} BC`) : r.obra.anio}`),
      h('p', {}, r.autor.clave), h('p', { className: 'p-porque' }, porque(r)),
      h('div', { className: 'd-medida' }, h('span', {}, nombre(r.tema)), libros.length >= 10 && h('span', {}, di(`${r.afinidad}% afín`, `${r.afinidad}% match`))), libros.length >= 10 && h('div', { className: 'd-pista' }, h('i', { style: { width: `${r.afinidad}%` } })), // con pocos libros el número no dice nada
      h('div', { className: 'pie' }, h('button', { onclick: (e) => { donde.hidden = !donde.hidden; e.target.setAttribute('aria-expanded', String(!donde.hidden)); }, 'aria-expanded': 'false' }, di('Dónde buscarlo', 'Where to look')),
        h('button', { className: 'texto', onclick: () => agregar({ titulo: r.obra.titulo, autor: r.autor.nombre }) }, di('Ya lo tengo', 'I own it')),
        h('button', { className: 'texto', onclick: () => { descartes.add(clave); localStorage.setItem('descartes', JSON.stringify([...descartes])); pintar(); } }, di('Descartar', 'Dismiss'))), donde);
  };
  function pintar() {
    const p = perfilar(libros, { gustos }), pocos = libros.length < 10, salen = recomendar(libros, p, { tema, cuantos, vistos: descartes }), y = zona.scrollTop;
    const nivel = libros.length < 10 ? di('Todavía conozco poco tu biblioteca, así que mira esto como un primer intento.', 'I barely know your library yet, so take this as a first try.') : libros.length < 40 ? di('Con más libros y puntajes, las sugerencias afinan.', 'More books and ratings will sharpen these.') : di('Hay libros suficientes para un retrato bastante fiel. Los puntajes lo afinan todavía más.', 'There are enough books for a fairly faithful portrait. Ratings sharpen it further.');
    const barras = h('div', { className: 'p-barras' }, p.temas.slice(0, 8).map((x) => h('button', { className: x.id === tema ? 'elegido' : '', 'aria-pressed': String(x.id === tema), onclick: () => { tema = tema === x.id ? null : x.id; cuantos = 9; pintar(); } }, h('span', {}, nombre(x.id)), h('span', { className: 'd-pista' }, h('i', { style: { width: `${Math.max(3, x.peso * 100)}%` } })), h('span', { className: 'monto' }, x.libros.length ? di(`${x.libros.length} ${x.libros.length === 1 ? 'libro' : 'libros'}`, `${x.libros.length} ${x.libros.length === 1 ? 'book' : 'books'}`) : di('elegido', 'chosen')))));
    const chips = h('div', { className: 'd-chips' }, IDS.map((id) => h('button', { className: `d-chip${gustos.includes(id) ? ' elegido' : ''}`, 'aria-pressed': String(gustos.includes(id)), 'data-foco': `gusto-${id}`, onclick: () => { guardarGustos(gustos.includes(id) ? gustos.filter((g) => g !== id) : [...gustos, id]); pintar(); zona.querySelector(`[data-foco=gusto-${id}]`)?.focus(); } }, nombre(id))));
    const preguntar = h('section', {}, h('h3', {}, pocos ? di('Cuéntame qué te gusta', 'Tell me what you like') : di('Dale más peso a algo', 'Give something more weight')), h('p', { className: 'nota' }, di('Elige los que quieras. Se guardan en este computador.', 'Pick as many as you want. They are kept on this computer.')), chips);
    const listos = p.temas.length > 0;
    zona.replaceChildren(
      h('header', { className: 'd-portada' }, h('h3', {}, tema ? nombre(tema) : listos ? di(`Lo tuyo: ${p.temas.slice(0, 3).map((x) => menor(x.id)).join(', ')}`, `Your thing: ${p.temas.slice(0, 3).map((x) => menor(x.id)).join(', ')}`) : di('Partamos por conocerte', 'Let’s get to know you')),
        h('p', {}, tema ? di(GUSTOS[tema][2], GUSTOS[tema][3]) : listos ? nivel : di('Elige un par de temas y aparecerán los primeros libros. Mientras más agregues a tu biblioteca, mejor irán calzando.', 'Pick a couple of themes and the first books will appear. The more you add to your library, the better they will fit.')), h('p', { className: 'nota' }, di('Se calcula en este computador, sin internet ni inteligencia artificial.', 'Worked out on this computer, with no internet and no AI.'))),
      pocos ? preguntar : '',
      listos ? h('section', {}, h('h3', {}, di('Tus temas', 'Your themes')), h('p', { className: 'nota' }, di('Toca uno para ver solo sus sugerencias.', 'Tap one to see only its suggestions.')), barras) : '',
      listos ? h('section', {}, h('h3', {}, di('Para leer después', 'What to read next')), salen.length ? h('div', { className: 'p-tarjetas' }, salen.map(tarjeta)) : h('p', { className: 'nota' }, di('Ya tienes o descartaste todo lo que trae la app para este tema.', 'You own or dismissed everything the app has for this theme.')),
        h('div', { className: 'pie' }, salen.length === cuantos && h('button', { onclick: () => { cuantos += 9; pintar(); } }, di('Ver más', 'See more')), descartes.size > 0 && h('button', { className: 'texto', onclick: () => { descartes = new Set(); localStorage.removeItem('descartes'); pintar(); } }, di(`Recuperar ${descartes.size === 1 ? 'el descartado' : `los ${descartes.size} descartados`}`, `Restore ${descartes.size} dismissed`)))) : '',
      pocos ? '' : preguntar,
      libros.length ? corregir(p) : '');
    zona.scrollTop = y;
  }
  /** La app adivina los temas de cada libro; aquí se corrigen, y esa corrección manda. */
  function corregir(p) {
    const lista = h('div', { className: 'p-libros' }), sin = p.sinTema.length;
    const mostrar = () => {
      const que = q.trim().toLowerCase(), hallados = libros.filter((l) => (que ? `${l.titulo} ${l.autor}`.toLowerCase().includes(que) : l.id === abierta || p.sinTema.includes(l))).slice(0, 12);
      lista.replaceChildren(...hallados.map((l) => { const ts = p.deLibro.get(l.id).map((x) => x.id); return h('div', {}, h('button', { className: 'texto', 'aria-expanded': String(abierta === l.id), onclick: () => { abierta = abierta === l.id ? null : l.id; mostrar(); } }, h('b', {}, l.titulo), h('span', {}, ts.length ? ts.map(nombre).join(', ') : di('sin tema', 'no theme')), l.temas ? h('em', {}, di('corregido por ti', 'edited by you')) : ''),
        abierta === l.id ? h('div', { className: 'd-chips' }, IDS.map((id) => h('button', { className: `d-chip${ts.includes(id) ? ' elegido' : ''}`, 'aria-pressed': String(ts.includes(id)), onclick: () => guardarTemas(l, ts.includes(id) ? ts.filter((x) => x !== id) : [...ts, id].slice(-5)) }, nombre(id))), l.temas ? h('button', { className: 'texto', onclick: () => guardarTemas(l, null) }, di('Volver a lo automático', 'Back to automatic')) : '') : ''); }),
        ...(que && !hallados.length ? [h('p', { className: 'nota' }, t('nada'))] : []));
    };
    const guardarTemas = async (l, temas) => { const nuevos = await cambiar(l.id, { temas }); if (nuevos) { libros = nuevos; pintar(); } };
    mostrar();
    return h('section', {}, h('h3', {}, di('Corregir los temas de un libro', 'Fix a book’s themes')), h('p', { className: 'nota' }, sin ? di(`La app los deduce sola y a veces falla. ${sin === 1 ? 'Hay un libro' : `Hay ${sin} libros`} sin tema claro.`, `The app guesses them and sometimes misses. ${sin === 1 ? 'One book has' : `${sin} books have`} no clear theme.`) : di('La app los deduce sola y a veces falla. Busca el libro y cámbialos.', 'The app guesses them and sometimes misses. Find the book and change them.')),
      h('input', { type: 'search', value: q, placeholder: di('Título o autor', 'Title or author'), 'aria-label': di('Buscar un libro tuyo', 'Search your books'), oninput: (e) => { q = e.target.value; mostrar(); } }), lista);
  }
  pintar();
  return zona;
}
