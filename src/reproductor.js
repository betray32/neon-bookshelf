// La radio a la vista en toda la app: el mismo control en el librero, dentro de las secciones y en el modo Estar.
import { equis, espera as enEspera, h, ventanaDeArriba } from './dom.js';
import { icono } from './iconos.js';
import { radio } from './radio.js';
import { di } from './textos.js';

const ESTADO = () => ({ apagada: di('En pausa', 'Paused'), conectando: di('Conectando…', 'Connecting…'), sonando: di('En vivo', 'Live'), error: di('No respondió. Prueba otra.', 'No answer. Try another.') });

/** Lista de emisoras y buscador, en un panel que se cierra al tocar fuera o con Escape. */
function listaEmisoras(buscarRadios, ancla) {
  const propias = h('div', { className: 'm-emisoras' }), hallazgos = h('div', { role: 'status' });
  const fila = (e, propia) => h('div', { className: `e-fila${e.url === radio.actual.url ? ' elegida' : ''}` },
    h('button', { className: 'texto', 'data-foco': e.url, 'aria-pressed': String(e.url === radio.actual.url), onclick: () => radio.tocar(e) }, h('b', {}, e.nombre), h('span', {}, di(e.es, e.en) ?? '')),
    propia && h('button', { className: 'icono texto', 'aria-label': di(`Quitar ${e.nombre}`, `Remove ${e.nombre}`), onclick: () => radio.quitar(e) }, '×'));
  const pintar = () => { const y = propias.scrollTop, foco = propias.contains(document.activeElement) ? document.activeElement.dataset.foco : null; propias.replaceChildren(...radio.propias.map((e) => fila(e, true)), ...radio.todas().slice(radio.propias.length).map((e) => fila(e))); propias.scrollTop = y; if (foco) propias.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true }); };
  const campo = h('input', { type: 'search', placeholder: di('Buscar otra radio', 'Find another station'), 'aria-label': di('Buscar otra radio', 'Find another station') });
  const el = h('div', { className: 'm-lista', popover: 'auto', role: 'dialog', 'aria-label': di('Radios', 'Stations') },
    h('div', { className: 'm-titulo' }, h('h3', {}, di('Radios de Chile', 'Stations from Chile')), equis(di('Cerrar', 'Close'), () => el.hidePopover())),
    h('form', { onsubmit: async (e) => {
      e.preventDefault();
      const q = campo.value.trim();
      if (q.length < 2) { hallazgos.replaceChildren(); return; }
      hallazgos.replaceChildren(enEspera(di('Buscando…', 'Searching…'), true));
      const r = await buscarRadios(q);
      hallazgos.replaceChildren(...(Array.isArray(r) && r.length ? r.map((x) => h('div', { className: 'e-fila' }, h('button', { className: 'texto', onclick: () => { const nueva = { nombre: x.nombre, es: x.detalle, en: x.detalle, url: x.url }; radio.guardar(nueva); hallazgos.replaceChildren(); campo.value = ''; radio.tocar(nueva); } }, h('b', {}, x.nombre), h('span', {}, x.detalle))))
        : [h('p', { className: 'nota' }, r?.error ? di('No se pudo buscar. Revisa tu conexión.', 'The search failed. Check your connection.') : di('Ninguna radio con ese nombre.', 'No station by that name.'))]));
    } }, campo, h('button', { type: 'submit' }, di('Buscar', 'Search'))), hallazgos, propias);
  // Se abre hacia donde haya más espacio, pegada a su control.
  el.addEventListener('beforetoggle', (e) => {
    if (e.newState !== 'open') return;
    const r = ancla().getBoundingClientRect(), arriba = r.top > innerHeight / 2, alto = Math.min(560, (arriba ? r.top : innerHeight - r.bottom) - 22);
    Object.assign(el.style, { left: `${Math.max(12, Math.min(r.left, innerWidth - 392))}px`, top: arriba ? 'auto' : `${r.bottom + 10}px`, bottom: arriba ? `${innerHeight - r.top + 10}px` : 'auto', maxHeight: `${alto}px` });
    pintar();
  });
  el.addEventListener('toggle', (e) => { ancla().querySelector('.e-suena')?.setAttribute('aria-expanded', String(e.newState === 'open')); if (e.newState === 'open') propias.querySelector('.elegida')?.scrollIntoView({ block: 'center' }); });
  return { el, pintar: () => { if (el.matches(':popover-open')) pintar(); } };
}

/** Pausar, ver qué suena, cambiar de emisora y ajustar el volumen. `ocultar` agrega la equis que apaga la radio. */
export function controlRadio({ buscarRadios, ocultar }) {
  const boton = h('button', { className: 'e-tocar', 'data-foco': 'radio-tocar', onclick: () => radio.alternar() });
  const nombre = h('button', { className: 'texto e-suena', 'data-foco': 'radio-lista', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', title: di('Cambiar de radio', 'Change station'), onclick: () => lista.el.togglePopover() });
  const volumen = h('input', { type: 'range', min: '0', max: '1', step: '.02', 'aria-label': di('Volumen', 'Volume'), title: di('Volumen', 'Volume'), oninput: (e) => radio.subir(Number(e.target.value)) });
  const salto = (paso, texto, signo) => h('button', { className: 'icono texto', 'aria-label': texto, title: texto, onclick: () => radio.saltar(paso) }, signo);
  const el = h('div', { className: 'e-radio', role: 'group', 'aria-label': di('Radio', 'Radio') }, boton, nombre, h('div', { className: 'e-saltos' }, salto(-1, di('Radio anterior', 'Previous station'), '‹'), salto(1, di('Radio siguiente', 'Next station'), '›')), volumen,
    ocultar && h('button', { className: 'icono texto m-apagar', 'data-foco': 'radio-apagar', 'aria-label': di('Apagar la radio', 'Turn the radio off'), title: di('Apagar la radio', 'Turn the radio off'), onclick: ocultar }, icono('apagar')));
  const lista = listaEmisoras(buscarRadios, () => el);
  el.append(lista.el);
  const pintar = () => {
    const dice = radio.encendida ? di('Pausar la radio', 'Pause the radio') : di('Encender la radio', 'Play the radio');
    boton.textContent = radio.encendida ? '❚❚' : '▶'; boton.setAttribute('aria-label', dice); boton.title = dice;
    nombre.replaceChildren(h('b', {}, radio.actual.nombre), h('span', {}, h('i', { className: 'm-ondas', 'aria-hidden': 'true' }), ESTADO()[radio.estado]));
    el.dataset.estado = radio.estado; volumen.value = String(radio.volumen);
    lista.pintar();
  };
  radio.addEventListener('cambio', pintar); pintar();
  return { el, lista: lista.el, soltar: () => radio.removeEventListener('cambio', pintar) };
}

/** El control que acompaña al librero. Entra en la barra de la sección abierta, porque fuera de ella no se podría tocar. */
export function radioFlotante(buscarRadios) {
  let vista = false, c = null;
  const ocultar = () => { vista = false; radio.pausar(); ubicar(); document.querySelector('[data-foco=radio]')?.focus({ preventScroll: true }); };
  const armar = () => { c?.soltar(); c?.el.remove(); c = controlRadio({ buscarRadios, ocultar }); c.el.classList.add('mini'); };
  const ubicar = () => {
    if (!c) { if (!vista) return; armar(); } // se arma al usarla, ya en el idioma elegido
    const d = ventanaDeArriba(), barra = d === document.body ? null : d.querySelector(':scope > .ventana-barra');
    if (d.matches('.pregunta')) return; // una pregunta corta no mueve nada
    const destino = barra ?? d;
    if (c.el.parentElement !== destino) { if (barra) barra.querySelector(':scope > .equis')?.before(c.el); else d.append(c.el); }
    c.el.classList.toggle('en-barra', !!barra);
    c.el.hidden = !vista || document.body.classList.contains('estando');
    document.body.classList.toggle('con-radio', !c.el.hidden && !barra);
  };
  radio.addEventListener('cambio', () => {
    if (radio.encendida) vista = true;
    ubicar();
    document.querySelector('[data-foco=radio]')?.classList.toggle('al-aire', radio.encendida);
  });
  // Al abrir o cerrar una ventana, el control se muda con ella; antes de cerrarse, vuelve al librero.
  addEventListener('beforetoggle', (e) => { if (e.target.matches?.('dialog') && e.newState === 'closed' && c && e.target.contains(c.el)) document.body.append(c.el); }, true);
  addEventListener('toggle', (e) => { if (e.target.matches?.('dialog')) ubicar(); }, true);
  addEventListener('close', (e) => { if (e.target.matches?.('dialog')) queueMicrotask(ubicar); }, true);
  return {
    /** Desde el menú de abajo: muestra el control y sus emisoras. */
    abrir() { vista = true; ubicar(); if (!c.lista.matches(':popover-open')) c.lista.showPopover(); },
    ubicar, idioma() { if (c) { armar(); ubicar(); } },
  };
}
