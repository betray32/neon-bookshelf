import { equis, h } from './dom.js';
import { di, t } from './textos.js';

const temaTexto = (idea, x) => (idea === 'mio' ? x || t('sin_genero') : idea === 'epoca' ? t(`epoca_${x}`) : idea === 'color' ? t(`tono_${x}`) : idea === 'lectura' ? t(`estado_${x}`) : idea === 'autor' ? x || t('sin_autor') : x || t('sin_genero'));
/** "A, B, C": con autores basta la primera y la última letra. */
const resumen = (idea, temas) => (idea === 'autor' && temas.length > 1 ? t('entre', temaTexto(idea, temas[0]), temaTexto(idea, temas.at(-1)))
  : temas.slice(0, 4).map((x) => temaTexto(idea, x)).join(', ') + (temas.length > 4 ? t('yMas', temas.length - 4) : ''));
const linea = (l) => `${l.titulo}${l.autor ? `, ${l.autor}` : ''}`;

export function panelOrganizar({ ideas, idea, propuesta, notas, elegir, aplicar, recorrer, cerrar }) {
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
    ideas.length > 0 && h('div', { className: 'ideas', role: 'group', 'aria-label': t('simulaciones') }, ideas.map(({ id, movidos }) =>
      h('button', { 'aria-pressed': String(id === idea), 'data-foco': `idea-${id}`, onclick: () => elegir(id === idea ? null : id) },
        h('b', {}, t(`idea_${id}`)), h('span', { className: 'cuantos' }, t('cambian', movidos)), h('span', {}, t(`idea_${id}_texto`))))),
    propuesta && h('div', { className: 'es-simulacion' }, h('p', {}, h('b', {}, t('viendoSimulacion', t(`idea_${idea}`))), ' ', t('nadaCambio')), h('div', { className: 'pie' }, h('button', { className: 'primario', 'data-foco': 'recorrer', onclick: recorrer }, di('Recorrer', 'Walk through')), h('button', { 'data-foco': 'dejar-igual', onclick: () => elegir(null) }, t('dejarIgual')))),
    propuesta && h('div', { className: 'seccion' }, h('h3', {}, t('quedaria')),
      h('div', { className: 'quedaria' }, propuesta.repisas.map((r) => h('div', {},
        h('p', {}, h('b', {}, r.nombre), ' ', h('span', {}, t('libros', r.libros.length))),
        r.temas.length > 0 && h('p', { className: 'temas' }, resumen(idea, r.temas)),
        r.llegan.length > 0 && h('details', {}, h('summary', {}, t('llegan', r.llegan.length)),
          h('ul', {}, r.llegan.map(({ libro, desde }) => h('li', {}, libro.titulo, h('span', {}, t('desde', desde))))))))),
      h('div', { className: 'pie' },
        h('button', { className: 'primario', 'data-foco': 'pasos', onclick: () => descargarPasos(idea, propuesta) }, t('descargarPasos')),
        h('button', { 'data-foco': 'aplicar', onclick: aplicar }, t('aplicarOrden')))),
    observaciones.length > 0 && h('div', { className: 'seccion' }, h('h3', {}, t('loQueNoto')), h('ul', { className: 'notas' }, observaciones.map((x) => h('li', {}, x)))));
}

/** Lista para tener a mano frente al librero: qué llevar a cada repisa y cómo queda de izquierda a derecha. */
function descargarPasos(idea, { repisas }) {
  const texto = [`${t('organizarTitulo')}: ${t(`idea_${idea}`)}`, '', ...repisas.flatMap((r) => [
    `== ${r.nombre} (${t('libros', r.libros.length)}) ==`,
    ...(r.llegan.length ? [`${t('llegan', r.llegan.length)}:`, ...r.llegan.map(({ libro, desde }) => `[ ] ${linea(libro)} (${t('desde', desde)})`), ''] : []),
    `${t('ordenFinal')}:`, ...r.libros.map((l, i) => `${i + 1}. ${linea(l)}${l.posicion ? ` (${t(`posicion_${l.posicion}`)})` : ''}`), ''])].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', texto], { type: 'text/plain;charset=utf-8' }));
  h('a', { href: url, download: `${t('organizarTitulo')}.txt` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
