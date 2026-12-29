import { h, ventanaDeArriba } from './dom.js';
import { di } from './textos.js';

export const flechaArriba = () => [h('i', { 'aria-hidden': 'true' }), di('Volver arriba', 'Back to top')];

/** Un solo botón para todo lo que se desplaza: paneles, ventanas y secciones largas. Aparece al bajar casi una pantalla. */
export function volverArriba() {
  let caja = null;
  const boton = h('button', { type: 'button', className: 'relieve arriba en-caja', popover: 'manual', onclick: () => {
    const c = caja, foco = [...c.querySelectorAll('button, input, select, a, summary')].find((x) => x !== boton && x.checkVisibility());
    c.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    foco?.focus({ preventScroll: true });
  } });
  const ocultar = () => { caja = null; if (boton.matches(':popover-open')) boton.hidePopover(); boton.remove(); };
  const revisar = (c) => {
    const lejos = c.isConnected && c.checkVisibility() && c.scrollTop > Math.max(240, c.clientHeight * .7);
    if (!lejos) { if (c === caja) ocultar(); return; }
    const donde = ventanaDeArriba();
    if (donde !== document.body && !donde.contains(c)) return;
    if (caja !== c || !boton.isConnected) { ocultar(); caja = c; boton.replaceChildren(...flechaArriba()); donde.append(boton); boton.showPopover(); }
    const r = c.getBoundingClientRect(), pie = c.querySelector('.alta-pie, .es-simulacion');
    boton.style.right = `${Math.max(12, innerWidth - r.right + 24)}px`; boton.style.bottom = `${Math.max(12, innerHeight - r.bottom + 18 + (pie?.checkVisibility() && pie.getBoundingClientRect().bottom > r.bottom - 90 ? pie.offsetHeight : 0))}px`;
  };
  document.addEventListener('scroll', (e) => { const c = e.target; if (c instanceof Element && c.clientHeight > 300 && !c.matches('textarea')) revisar(c); }, { capture: true, passive: true });
  // Si la caja se cerró o cambió de contenido, el botón se va con ella.
  new MutationObserver(() => { if (caja) revisar(caja); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] });
}
