import { equis, h } from './dom.js';
import { RECETAS } from './organizar.js';
import { di, t } from './textos.js';

const temaTexto = (idea, x) => (idea === 'mio' ? x || t('sin_genero') : idea === 'epoca' ? t(`epoca_${x}`) : idea === 'color' ? (x === 'medio' ? di('Medios', 'Medium') : t(`tono_${x}`)) : idea === 'lectura' ? t(`estado_${x}`) : idea === 'autor' ? x || t('sin_autor') : x || t('sin_genero'));
/** "A, B, C": con autores basta la primera y la última letra. */
const resumen = (idea, temas) => (idea === 'autor' && temas.length > 1 ? t('entre', temaTexto(idea, temas[0]), temaTexto(idea, temas.at(-1)))
  : temas.slice(0, 4).map((x) => temaTexto(idea, x)).join(', ') + (temas.length > 4 ? t('yMas', temas.length - 4) : ''));
const linea = (l) => `${l.titulo}${l.autor ? `, ${l.autor}` : ''}`;

const MUESTRA = { claro: '#e9e6df', amarillo: '#e3ae3c', rojo: '#c33b3b', morado: '#7d4a9e', azul: '#3565b8', verde: '#3f8f5f', negro: '#262833' };
const nombresReceta = () => ({
  degradado: [di('Degradado', 'Gradient'), di('De claros a oscuros, pasando por los cálidos', 'Light to dark, through the warm ones')],
  arcoiris: [di('Arcoíris', 'Rainbow'), di('Del rojo al morado; blancos y negros al final', 'Red to purple; whites and blacks last')],
  calidos: [di('Cálidos y fríos', 'Warm and cool'), di('Cálidos arriba, fríos abajo, claros al medio', 'Warm on top, cool below, light in between')],
  columnas: [di('Columnas', 'Columns'), di('Cada repisa recorre todos los colores', 'Every shelf runs through all the colors')],
  noche: [di('De la noche al día', 'Night to day'), di('De lo más oscuro a lo más claro', 'From darkest to lightest')],
  contraste: [di('Contraste', 'Contrast'), di('Uno oscuro y uno claro, siempre', 'One dark, one light, all along')],
  propio: [di('El mío', 'My own'), di('Tú eliges qué color va primero', 'You choose which color goes first')],
});
export const nombreReceta = (id) => nombresReceta()[id][0];
/** «Por color: arcoíris», o el nombre de la idea a secas. */
export const nombreIdea = (idea, receta) => (idea === 'color' ? `${t('idea_color')}, ${nombreReceta(receta.id).toLocaleLowerCase()}` : t(`idea_${idea}`));
/** Seis lomos de muestra con el orden de la receta. */
function franjas(id, orden) {
  const arco = RECETAS.columnas, tonos = id === 'columnas' ? [...arco, ...arco] : id === 'contraste' ? ['negro', 'claro', 'azul', 'amarillo', 'morado', 'claro', 'rojo', 'claro'] : null;
  const colores = id === 'noche' ? ['#1a1c26', '#343a55', '#5a6590', '#8f9abb', '#c3c8d8', '#f1efe9'] : (tonos ?? orden).map((x) => MUESTRA[x]);
  return h('span', { className: 'franjas', 'aria-hidden': 'true' }, colores.map((c) => { const i = h('i'); i.style.background = c; return i; }));
}
function panelColores({ receta, cuantos, cambiar }) {
  const orden = receta.orden ?? RECETAS[receta.id] ?? RECETAS.degradado, propio = receta.id === 'propio', hay = orden.filter((x) => cuantos[x]), nombres = nombresReceta();
  const mover = (x, a) => { if (a < 0 || a >= hay.length) return; const resto = hay.filter((y) => y !== x); cambiar({ id: 'propio', orden: [...resto.toSpliced(a, 0, x), ...orden.filter((y) => !cuantos[y])] }, true); };
  return h('div', { className: 'tintas' },
    h('div', { className: 'recetas', role: 'group', 'aria-label': di('Orden de los colores', 'Color order') }, Object.keys(RECETAS).map((id) =>
      h('button', { type: 'button', 'aria-pressed': String(id === receta.id), 'data-foco': `receta-${id}`, title: nombres[id][1], onclick: () => id !== receta.id && cambiar({ id, orden: receta.orden ?? (id === 'propio' ? orden : null) }) },
        franjas(id, id === 'propio' ? receta.orden ?? orden : RECETAS[id]), h('b', {}, nombres[id][0])))),
    h('p', { className: 'nota' }, propio ? di('Arrastra los colores o usa las flechas. El primero va en la repisa de arriba.', 'Drag the colors or use the arrows. The first one goes on the top shelf.') : `${nombres[receta.id][1]}.`),
    propio && h('ol', { className: 'mis-colores' }, hay.map((x, i) => {
      const nombre = t(`tono_${x}`), muestra = h('i', { 'aria-hidden': 'true' });
      muestra.style.background = MUESTRA[x];
      const fila = h('li', { draggable: true, ondragstart: (e) => { e.dataTransfer.setData('text/x-tono', x); e.dataTransfer.effectAllowed = 'move'; fila.classList.add('va'); }, ondragend: () => fila.classList.remove('va'),
        ondragover: (e) => { if (!e.dataTransfer.types.includes('text/x-tono')) return; e.preventDefault(); fila.classList.add('aqui'); }, ondragleave: (e) => { if (!fila.contains(e.relatedTarget)) fila.classList.remove('aqui'); },
        ondrop: (e) => { const otro = e.dataTransfer.getData('text/x-tono'); if (!hay.includes(otro)) return; e.preventDefault(); if (otro !== x) mover(otro, i); else fila.classList.remove('aqui'); } },
      muestra, h('b', {}, nombre), h('span', {}, t('libros', cuantos[x])),
      ...[[-1, '↑', di(`Subir ${nombre}`, `Move ${nombre} up`), 'sube'], [1, '↓', di(`Bajar ${nombre}`, `Move ${nombre} down`), 'baja']].map(([d, flecha, dice, foco]) =>
        h('button', { type: 'button', 'data-foco': `${foco}-${x}`, 'aria-label': dice, title: dice, 'aria-disabled': String(!hay[i + d]), onclick: () => mover(x, i + d) }, flecha)));
      return fila;
    })),
    propio && h('button', { type: 'button', className: 'texto', 'data-foco': 'invertir', onclick: () => cambiar({ id: 'propio', orden: orden.toReversed() }, true) }, di('Invertir el orden', 'Reverse the order')));
}

export function panelOrganizar({ colores, ideas, idea, propuesta, notas, elegir, aplicar, recorrer, cerrar }) {
  const observaciones = [
    ...notas.dispersos.slice(0, 5).map((d) => t('notaDisperso', d.autor, d.repisas)),
    notas.dispersos.length > 5 && t('notaDispersos', notas.dispersos.length - 5),
    notas.llena && t('notaLlena', ...notas.llena.flatMap((r) => [r.nombre, r.libros])),
    ...notas.repetidos.slice(0, 5).map((e) => t('notaRepetido', e[0].titulo, e.length, [...new Set(e.map((l) => l.estante).filter(Boolean))])),
    notas.sinRepisa > 0 && t('notaSinRepisa', notas.sinRepisa),
  ].filter(Boolean);
  return h('article', { className: 'ficha organizar' },
    h('div', { className: 'panel-barra' }, equis(t('cerrar'), cerrar, 'derecha')),
    h('h2', {}, t('organizarTitulo')),
    h('p', { className: 'nota' }, t(ideas.length ? 'organizarTexto' : 'organizarVacio')),
    ideas.length > 0 && h('div', { className: 'ideas' }, h('button', { className: 'orden-real', 'aria-pressed': String(!propuesta), 'data-foco': 'idea-actual', onclick: () => propuesta && elegir(null) },
      h('b', {}, t('ordenActual')), h('span', { className: 'sello' }, t('ordenReal')), h('span', {}, t('ordenActual_texto')))),
    ideas.length > 0 && h('h3', { className: 'simula' }, t('simulaciones')), ideas.length > 0 && h('p', { className: 'nota' }, t('simulaciones_texto')),
    ideas.length > 0 && h('div', { className: 'ideas', role: 'group', 'aria-label': t('simulaciones') }, ideas.flatMap(({ id, movidos }) =>
      [h('button', { 'aria-pressed': String(id === idea), 'data-foco': `idea-${id}`, onclick: () => elegir(id === idea ? null : id) },
        h('b', {}, t(`idea_${id}`)), h('span', { className: 'cuantos' }, t('cambian', movidos)), h('span', {}, t(`idea_${id}_texto`))), id === 'color' && idea === 'color' && panelColores(colores)])),
    propuesta && h('div', { className: 'es-simulacion' }, h('p', {}, h('b', {}, t('viendoSimulacion', nombreIdea(idea, colores.receta))), ' ', t('nadaCambio')), h('div', { className: 'pie' }, h('button', { className: 'primario', 'data-foco': 'recorrer', onclick: recorrer }, di('Recorrer', 'Walk through')), h('button', { 'data-foco': 'dejar-igual', onclick: () => elegir(null) }, t('dejarIgual')))),
    propuesta && h('div', { className: 'seccion' }, h('h3', {}, t('quedaria')),
      h('div', { className: 'quedaria' }, propuesta.repisas.map((r) => h('div', {},
        h('p', {}, h('b', {}, r.nombre), ' ', h('span', {}, t('libros', r.libros.length))),
        r.temas.length > 0 && h('p', { className: 'temas' }, resumen(idea, r.temas)),
        r.llegan.length > 0 && h('details', {}, h('summary', {}, t('llegan', r.llegan.length)),
          h('ul', {}, r.llegan.map(({ libro, desde }) => h('li', {}, libro.titulo, h('span', {}, t('desde', desde))))))))),
      h('div', { className: 'pie' },
        h('button', { className: 'primario', 'data-foco': 'pasos', onclick: () => descargarPasos(nombreIdea(idea, colores.receta), propuesta) }, t('descargarPasos')),
        h('button', { 'data-foco': 'aplicar', onclick: aplicar }, t('aplicarOrden')))),
    observaciones.length > 0 && h('div', { className: 'seccion' }, h('h3', {}, t('loQueNoto')), h('ul', { className: 'notas' }, observaciones.map((x) => h('li', {}, x)))));
}

/** Lista para tener a mano frente al librero: qué llevar a cada repisa y cómo queda de izquierda a derecha. */
function descargarPasos(nombre, { repisas }) {
  const texto = [`${t('organizarTitulo')}: ${nombre}`, '', ...repisas.flatMap((r) => [
    `== ${r.nombre} (${t('libros', r.libros.length)}) ==`,
    ...(r.llegan.length ? [`${t('llegan', r.llegan.length)}:`, ...r.llegan.map(({ libro, desde }) => `[ ] ${linea(libro)} (${t('desde', desde)})`), ''] : []),
    `${t('ordenFinal')}:`, ...r.libros.map((l, i) => `${i + 1}. ${linea(l)}${l.posicion ? ` (${t(`posicion_${l.posicion}`)})` : ''}`), ''])].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', texto], { type: 'text/plain;charset=utf-8' }));
  h('a', { href: url, download: `${t('organizarTitulo')}.txt` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
