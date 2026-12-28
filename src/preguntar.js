import { h, urlTapa } from './dom.js';
import { di } from './textos.js';

/** El libro de pie sobre la repisa: su portada, o el lomo con su color si no tiene. */
const tomo = (l) => h('span', { className: 'p-tomo', style: { background: l.color, color: l.tinta } }, l.portada ? h('img', { src: urlTapa(l.portada, 220), alt: '' }) : l.titulo);

let abierta = false;
/** Pregunta de la app, en vez del aviso del sistema. Devuelve true solo si se eligió `si`; Escape o tocar fuera es que no. */
export function preguntar({ titulo, texto, si, no, libros = [], despues = [], paso = null, clase = '', pierde = false }) {
  if (abierta) return Promise.resolve(false);
  abierta = true;
  return new Promise((listo) => {
    let respuesta = false;
    const responder = (r) => { respuesta = r; d.close(); };
    const acepta = h('button', { type: 'button', className: pierde ? 'p-pierde' : 'primario', 'data-foco': 'si', onclick: () => responder(true) }, si);
    const niega = h('button', { type: 'button', className: pierde ? 'primario' : '', 'data-foco': 'no', onclick: () => responder(false) }, no);
    const d = h('dialog', { className: `pregunta ${clase}`, role: 'alertdialog', 'aria-labelledby': 'p-titulo', 'aria-describedby': 'p-texto' },
      h('div', { className: 'p-escena' }, h('div', { className: 'p-tomos', 'aria-hidden': 'true' }, libros.map(tomo), despues.length > 0 && h('i', { className: 'p-flecha' }), despues.map(tomo)), h('div', { className: 'p-dicho' }, paso && h('p', { className: 'p-paso' }, di(`Pregunta ${paso[0]} de ${paso[1]}`, `Question ${paso[0]} of ${paso[1]}`)), h('h2', { id: 'p-titulo' }, titulo), h('p', { id: 'p-texto' }, texto))),
      h('div', { className: 'p-pie' }, pierde ? [acepta, niega] : [niega, acepta]));
    d.addEventListener('pointerdown', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { d.remove(); abierta = false; listo(respuesta); });
    document.body.append(d);
    d.showModal();
    (pierde ? niega : acepta).focus();
  });
}
