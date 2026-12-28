import { icono } from './iconos.js';
import { normalizar } from './inventario.js';

/** Crea elementos usando siempre texto plano: ningún dato del inventario se interpreta como HTML. */
export function h(etiqueta, props = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k === 'className' ? 'class' : k, v === true ? '' : v);
  }
  el.append(...hijos.flat().filter((x) => x != null && x !== false));
  return el;
}

/** Botón redondo con una equis. */
export const equis = (texto, onclick, clase = '') => h('button', { type: 'button', className: `icono equis ${clase}`, 'data-foco': 'cerrar', 'aria-label': texto, title: texto, onclick }, icono('cerrar'));

/** Los avisos viven en la ventana de más arriba: fuera de ella no se pueden tocar. */
const avisosEn = (d) => { const a = document.querySelector('.avisos'); if (!a || a.parentElement === d) return; d.append(a); if (a.children.length) a.showPopover(); };
export const ventanaDeArriba = (menos) => [...document.querySelectorAll('dialog:modal')].filter((d) => d !== menos).at(-1) ?? document.body;
globalThis.addEventListener?.('beforetoggle', (e) => { if (e.target.matches?.('dialog') && e.newState === 'closed') avisosEn(ventanaDeArriba(e.target)); }, true);
globalThis.addEventListener?.('toggle', (e) => { if (e.target.matches?.('dialog') && e.newState === 'open') avisosEn(ventanaDeArriba()); }, true);

/** Espera animada: un libro que pasa sus hojas. `chica` va en línea, dentro de una zona que ya se anuncia. */
export function espera(texto, chica = false) {
  return h('div', { className: `espera${chica ? ' chica' : ''}`, role: chica ? null : 'status' }, h('span', { className: 'hojas', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', {}, texto));
}

/** Botones excluyentes. Si `soltable`, tocar el elegido lo quita. */
export function segmento(nombre, etiqueta, opciones, actual, elegir, soltable = false) {
  return h('div', { className: 'segmento', role: 'group', 'aria-label': etiqueta }, opciones.map(([id, texto]) =>
    h('button', { type: 'button', 'aria-pressed': String(id === actual), 'data-foco': `${nombre}-${id}`, onclick: () => elegir(soltable && id === actual ? '' : id) }, texto)));
}

const MONEDAS = { CL: 'CLP', MX: 'MXN', AR: 'ARS', CO: 'COP', PE: 'PEN', US: 'USD', GB: 'GBP', ES: 'EUR', BR: 'BRL', UY: 'UYU' };
export const LISTA_MONEDAS = [...Object.values(MONEDAS)].sort();
export const moneda = () => localStorage.getItem('moneda') ?? MONEDAS[window.biblioteca.region] ?? 'USD';
export function formatoMoneda(idioma, corto = false) {
  return new Intl.NumberFormat(`${idioma}-${window.biblioteca.region || 'US'}`, { style: 'currency', currency: moneda(), ...(corto ? { notation: 'compact', maximumFractionDigits: 1 } : {}) });
}
export const usaDecimales = () => new Intl.NumberFormat('en', { style: 'currency', currency: moneda() }).resolvedOptions().maximumFractionDigits > 0 && !['COP'].includes(moneda());

let combos = 0;
/** Campo de texto libre con sugerencias que se filtran al escribir. Se elige con el mouse o con las flechas y Enter. */
export function conSugerencias(campo, opciones) {
  const id = `opciones-${++combos}`, lista = h('ul', { id, className: 'opciones', role: 'listbox', hidden: true });
  let marcada = -1, filas = [];
  const cerrar = () => { lista.hidden = true; marcada = -1; campo.setAttribute('aria-expanded', 'false'); campo.removeAttribute('aria-activedescendant'); };
  const marcar = (i) => { marcada = i; filas.forEach((f, k) => f.setAttribute('aria-selected', String(k === i))); if (i < 0) return; filas[i].scrollIntoView({ block: 'nearest' }); campo.setAttribute('aria-activedescendant', filas[i].id); };
  const elegir = (v) => { campo.value = v; cerrar(); campo.dispatchEvent(new Event('input', { bubbles: true })); cerrar(); };
  const abrir = (todas) => {
    const q = todas ? '' : normalizar(campo.value.trim()), pasan = opciones.filter((v) => normalizar(v).includes(q)), primero = (v) => (normalizar(v).startsWith(q) ? 0 : 1);
    if (q) pasan.sort((a, b) => primero(a) - primero(b));
    filas = pasan.map((v, i) => h('li', { role: 'option', id: `${id}-${i}`, 'aria-selected': 'false', onpointerdown: (e) => { e.preventDefault(); }, onclick: () => elegir(v) }, v));
    if (!filas.length || (filas.length === 1 && pasan[0] === campo.value)) { cerrar(); return; }
    lista.replaceChildren(...filas); lista.hidden = false; marcada = -1; campo.setAttribute('aria-expanded', 'true'); campo.removeAttribute('aria-activedescendant'); lista.scrollTop = 0; lista.scrollIntoView({ block: 'nearest' });
    if (todas) { const i = pasan.indexOf(campo.value); if (i >= 0) marcar(i); }
  };
  for (const [k, v] of Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id })) campo.setAttribute(k, v);
  lista.addEventListener('pointerdown', (e) => e.preventDefault()); // la barra de desplazamiento no debe quitar el foco
  campo.addEventListener('input', (e) => { if (e.isTrusted) abrir(false); });
  campo.addEventListener('click', () => { if (lista.hidden) abrir(true); else cerrar(); });
  campo.addEventListener('blur', cerrar);
  campo.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (lista.hidden) abrir(!campo.value); else marcar((marcada + (e.key === 'ArrowDown' ? 1 : marcada < 0 ? 0 : -1) + filas.length) % filas.length); }
    else if (e.key === 'Enter' && !lista.hidden && marcada >= 0) { e.preventDefault(); elegir(filas[marcada].textContent); }
    else if (e.key === 'Escape' && !lista.hidden) { e.preventDefault(); e.stopPropagation(); cerrar(); }
  });
  return h('div', { className: 'combo' }, campo, lista);
}

/** Muchas secciones se dibujan de nuevo al tocarlas. Devuelve el foco al mismo control, para seguir con el teclado. */
export function conservarFoco(raiz) {
  const nombre = (e) => e.dataset.foco || e.getAttribute('aria-label') || (e.matches('button, summary') ? e.textContent : e.name || e.type);
  const pares = (tipo, n) => [...raiz.querySelectorAll(tipo)].filter((x) => nombre(x) === n);
  const cuidar = (ev) => {
    const e = ev.target.closest('button, select, input, summary');
    if (!e) return;
    const n = nombre(e), i = pares(e.tagName, n).indexOf(e);
    requestAnimationFrame(() => {
      if (e.isConnected || !raiz.isConnected || raiz.contains(document.activeElement)) return;
      const q = pares(e.tagName, n);
      (q[i] ?? q[0] ?? raiz).focus({ preventScroll: true });
    });
  };
  raiz.addEventListener('click', cuidar, true);
  raiz.addEventListener('change', cuidar, true);
}

/** Dirección de una portada. Con `ancho` (220 o 420) llega ya achicada, para listas y tarjetas. */
export const urlTapa = (portada, ancho) => `/portadas/${portada}${ancho ? `?ancho=${ancho}` : ''}`;
