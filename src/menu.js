// Menú del botón derecho: aparece en el punto exacto del clic, con submenús. Se maneja también con el teclado.
import { h, ventanaDeArriba } from './dom.js';
import { icono } from './iconos.js';

const MARGEN = 8;
/** Dónde va una caja de `ancho` × `alto` para nacer en (x, y) sin salirse: si no cabe hacia un lado, crece hacia el otro. */
export function ubicar(x, y, ancho, alto, W, H, xAlterna = x) {
  const izq = x + ancho <= W - MARGEN ? x : xAlterna - ancho, arriba = y + alto <= H - MARGEN ? y : xAlterna === x ? y - alto : H - MARGEN - alto;
  return [Math.max(MARGEN, Math.min(izq, W - MARGEN - ancho)), Math.max(MARGEN, Math.min(arriba, H - MARGEN - alto))];
}

let cerrarActual = null;
export const cerrarMenu = () => cerrarActual?.();

/**
 * `items`: { texto, icono, tecla, hacer, elegido, sub, inactivo } o '-' para separar. `elegido` (true o false) lo vuelve una opción marcable.
 * `titulo` y `detalle` dicen sobre qué se está actuando.
 */
export function abrirMenu(x, y, { titulo, detalle, items, nombre }) {
  cerrarMenu();
  const antes = document.activeElement, W = innerWidth, H = innerHeight;
  // Una capa invisible recibe el clic de afuera, para que cerrar el menú no abra además lo que hay debajo.
  const capa = h('div', { className: 'menu-capa', popover: 'manual' });
  let abierto = true, espera;
  const cerrar = (hacer) => {
    if (!abierto) return;
    abierto = false; clearTimeout(espera); cerrarActual = null;
    capa.remove(); antes?.focus?.({ preventScroll: true });
    hacer?.();
  };
  cerrarActual = cerrar;

  const armar = (lista, etiqueta, cabeza, padre) => {
    let hijo = null, dueno = null;
    const el = h('div', { className: 'menu', role: 'menu', 'aria-label': etiqueta }, cabeza);
    const cerrarHijo = () => { hijo?.quitar(); hijo = null; dueno?.setAttribute('aria-expanded', 'false'); dueno = null; };
    const abrirHijo = (b, i, enfocar) => {
      clearTimeout(espera);
      if (dueno !== b) {
        cerrarHijo();
        dueno = b; b.setAttribute('aria-expanded', 'true');
        hijo = armar(i.sub, i.texto, null, b);
        const r = b.getBoundingClientRect();
        hijo.poner(r.right + 3, r.top - 7, r.left - 3);
      }
      if (enfocar) hijo.primero();
    };
    const botones = lista.filter(Boolean).map((i) => {
      if (i === '-') return h('hr', { role: 'separator' });
      const marcable = typeof i.elegido === 'boolean';
      const b = h('button', { type: 'button', role: marcable ? 'menuitemradio' : 'menuitem', tabindex: '-1', 'aria-checked': marcable ? String(i.elegido) : null, 'aria-haspopup': i.sub ? 'menu' : null, 'aria-expanded': i.sub ? 'false' : null, disabled: !!i.inactivo,
        onclick: () => (i.sub ? abrirHijo(b, i, true) : cerrar(i.hacer)),
        // Un respiro antes de abrir o cerrar un submenú: al cruzar en diagonal hacia él no se escapa.
        onpointerenter: () => { b.focus({ preventScroll: true }); clearTimeout(espera); if (dueno !== b) espera = setTimeout(() => (i.sub ? abrirHijo(b, i) : cerrarHijo()), dueno ? 220 : 90); } },
      h('span', { className: 'm-signo', 'aria-hidden': 'true' }, i.icono && icono(i.icono)), h('span', { className: 'm-texto' }, i.texto), i.tecla && h('kbd', {}, i.tecla), i.sub && h('span', { className: 'm-mas', 'aria-hidden': 'true' }));
      b.abrirSub = i.sub && (() => abrirHijo(b, i, true));
      return b;
    });
    el.append(...botones);
    const vivos = botones.filter((b) => b.tagName === 'BUTTON' && !b.disabled);
    el.addEventListener('pointerenter', () => { if (padre) clearTimeout(espera); });
    el.addEventListener('keydown', (e) => {
      const i = vivos.indexOf(document.activeElement), n = vivos.length;
      const a = { ArrowDown: () => vivos[(i + 1) % n], ArrowUp: () => vivos[(i < 0 ? n : i) - 1] ?? vivos[n - 1], Home: () => vivos[0], End: () => vivos[n - 1] }[e.key]?.();
      if (a) a.focus();
      else if (e.key === 'ArrowRight' && vivos[i]?.abrirSub) vivos[i].abrirSub();
      else if ((e.key === 'ArrowLeft' || e.key === 'Escape') && padre) { padre.focus(); padre.closest('.menu').cerrarHijo(); }
      else if (e.key === 'Escape' || e.key === 'Tab') cerrar();
      else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.altKey) { // la inicial salta a la opción
        const letra = (b) => b.querySelector('.m-texto').textContent.toLowerCase().startsWith(e.key.toLowerCase());
        [...vivos.slice(i + 1), ...vivos.slice(0, i + 1)].find(letra)?.focus();
        e.preventDefault();
      } else { e.stopPropagation(); return; }
      if (e.key.length > 1) e.preventDefault();
      e.stopPropagation();
    });
    el.cerrarHijo = cerrarHijo;
    capa.append(el);
    return {
      primero: () => (vivos.find((b) => b.getAttribute('aria-checked') === 'true') ?? vivos[0])?.focus({ preventScroll: true }),
      quitar: () => { cerrarHijo(); el.remove(); },
      poner: (px, py, alterna) => {
        const [l, a] = ubicar(px, py, el.offsetWidth, el.offsetHeight, W, H, alterna);
        Object.assign(el.style, { left: `${l}px`, top: `${a}px`, maxHeight: `${H - a - MARGEN}px`, transformOrigin: `${l < px - 1 ? 'right' : 'left'} ${a < py - 1 ? 'bottom' : 'top'}` });
      },
    };
  };

  capa.addEventListener('pointerdown', (e) => { if (e.target === capa && e.button !== 2) { e.preventDefault(); cerrar(); } });
  capa.addEventListener('wheel', (e) => { if (e.target === capa) cerrar(); }, { passive: true });
  capa.addEventListener('contextmenu', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (e.target !== capa) return;
    cerrar(); // otro clic derecho lleva el menú al punto nuevo
    document.elementFromPoint(e.clientX, e.clientY)?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, button: 2 }));
  });
  addEventListener('resize', () => cerrar(), { once: true });
  addEventListener('blur', () => cerrar(), { once: true });
  ventanaDeArriba().append(capa); // dentro de la ventana de más arriba: fuera de ella no se podría tocar
  capa.showPopover();
  const raiz = armar(items, nombre ?? titulo, titulo && h('div', { className: 'm-cabeza' }, h('b', {}, titulo), detalle && h('span', {}, detalle)));
  raiz.poner(x, y);
  capa.tabIndex = -1; capa.focus({ preventScroll: true });
  capa.addEventListener('keydown', (e) => { if (e.target !== capa) return; e.stopPropagation(); e.preventDefault(); if (['Escape', 'Tab'].includes(e.key)) cerrar(); else if (['ArrowDown', 'Enter', 'Home', ' '].includes(e.key)) raiz.primero(); });
  return raiz;
}
