import { h } from './dom.js';

/** El libro de pie sobre la repisa: su portada, o el lomo con su color si no tiene. */
const tomo = (l) => h('span', { className: 'p-tomo', style: { background: l.color, color: l.tinta } }, l.portada ? h('img', { src: `/portadas/${l.portada}`, alt: '' }) : l.titulo);

let abierta = false;
/** Pregunta de la app, en vez del aviso del sistema. Devuelve true solo si se eligió `si`; Escape o tocar fuera es que no. */
export function preguntar({ titulo, texto, si, no, libros = [], clase = '', pierde = false }) {
  if (abierta) return Promise.resolve(false);
  abierta = true;
  return new Promise((listo) => {
    let respuesta = false;
    const responder = (r) => { respuesta = r; d.close(); };
    const acepta = h('button', { type: 'button', className: pierde ? 'p-pierde' : 'primario', 'data-foco': 'si', onclick: () => responder(true) }, si);
    const niega = h('button', { type: 'button', className: pierde ? 'primario' : '', 'data-foco': 'no', onclick: () => responder(false) }, no);
    const d = h('dialog', { className: `pregunta ${clase}`, role: 'alertdialog', 'aria-labelledby': 'p-titulo', 'aria-describedby': 'p-texto' },
      h('div', { className: 'p-escena' }, h('div', { className: 'p-tomos', 'aria-hidden': 'true' }, libros.map(tomo)), h('div', { className: 'p-dicho' }, h('h2', { id: 'p-titulo' }, titulo), h('p', { id: 'p-texto' }, texto))),
      h('div', { className: 'p-pie' }, pierde ? [acepta, niega] : [niega, acepta]));
    d.addEventListener('pointerdown', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { d.remove(); abierta = false; listo(respuesta); });
    document.body.append(d);
    d.showModal();
    (pierde ? niega : acepta).focus();
  });
}
