// El baúl abierto, a pantalla completa: los libros que no están en el librero caen adentro.
import { h, urlTapa } from './dom.js';
import { di } from './textos.js';

const MANO = '<svg viewBox="0 0 64 72" aria-hidden="true"><rect x="16" y="9" width="10" height="34" rx="5"/><rect x="26" y="4" width="10" height="38" rx="5"/><rect x="36" y="7" width="10" height="36" rx="5"/><rect x="46" y="14" width="9" height="30" rx="4.5"/><path d="M16 35 L16 41 L11.5 34.5 C9 31 4 33.5 5.6 37.6 L13.5 55 C16.5 62 22 65 30 65 L38 65 C48 65 55 58.5 55 49 L55 35 Z"/></svg>';

/** Ancho de cada libro para que todos quepan en la caja, entre un mínimo legible y un máximo. Con más, el baúl se recorre. */
export function anchoLibro(n, ancho, alto) {
  for (let w = 340; w > 92; w -= 6) {
    const porFila = Math.max(1, Math.floor((ancho + w * .07) / (w * 1.07))), filas = Math.ceil(n / porFila);
    if (filas * w * 1.74 <= alto) return w;
  }
  return 92;
}

/**
 * `grupos`: [{ clave, nombre, libros }]. `origen`: punto de la pantalla donde está el baúl del librero.
 * Con `caen` en falso aparece ya lleno, como al volver de una ficha.
 */
export function abrirCofre({ grupos, origen, caen = true, alElegir, alAbrir, alCerrar }) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, total = grupos.reduce((s, g) => s + g.libros.length, 0);
  let filtro = null, cerrando = false;
  const items = grupos.flatMap((g) => g.libros.map((l) => ({ g, l, el: h('li', {}, h('button', { type: 'button', className: 'co-libro', title: [l.titulo, l.autor].filter(Boolean).join(', '), 'aria-label': [l.titulo, l.autor, g.nombre].filter(Boolean).join(', '), style: { '--giro': `${(Math.random() * 5 - 2.5).toFixed(1)}deg` }, onclick: () => { d.close('libro'); alElegir(l.id); } },
    l.portada ? h('img', { src: urlTapa(l.portada, 420), alt: '', draggable: 'false' }) : h('span', { style: { background: l.color, color: l.tinta } }, l.titulo))) })));
  const lista = h('ul', { className: 'co-libros' }, items.map((i) => i.el));
  const fondo = h('div', { className: 'co-fondo' }, total ? lista : h('div', { className: 'co-libros' }, h('p', { className: 'co-vacio' }, di('El baúl está vacío. Arrastra hasta él un libro del librero, o cambia su repisa desde la ficha.', 'The trunk is empty. Drag a book onto it from the bookcase, or change its shelf on the book page.'))));
  const manito = h('button', { type: 'button', className: 'manito', title: di('Cerrar el baúl', 'Close the trunk'), 'aria-label': di('Cerrar el baúl', 'Close the trunk') });
  manito.innerHTML = MANO;
  const etiquetas = grupos.length > 1 ? grupos.map((g) => h('button', { type: 'button', className: 'co-etiqueta', 'aria-pressed': 'false', onclick: () => { filtro = filtro === g ? null : g; filtrar(); } }, `${g.nombre} ${g.libros.length}`)) : [];
  const nombre = grupos.length === 1 ? `${grupos[0].nombre}: ` : `${di('Fuera del librero', 'Off the shelf')}: `;
  const titulo = h('h2', { id: 'co-titulo' }, total ? nombre + di(`${total} ${total === 1 ? 'libro' : 'libros'}`, `${total} ${total === 1 ? 'book' : 'books'}`) : di('Fuera del librero', 'Off the shelf'));
  const d = h('dialog', { className: 'cofre', 'aria-labelledby': 'co-titulo' },
    h('div', { className: 'co-lados' }), h('div', { className: 'co-tapa' }), fondo,
    h('div', { className: 'co-frente' }, titulo, etiquetas, h('button', { type: 'button', className: 'relieve co-salir', onclick: () => cerrar() }, di('Salir', 'Leave'))),
    h('div', { className: 'co-exterior' }), manito);

  const aLaVista = () => items.filter((i) => !filtro || i.g === filtro);
  const medir = () => { const e = getComputedStyle(fondo); lista.style.setProperty('--w', `${anchoLibro(aLaVista().length, fondo.clientWidth - 2 * parseFloat(e.paddingLeft), fondo.clientHeight - 40)}px`); };
  function filtrar() {
    for (const i of items) i.el.hidden = !!filtro && i.g !== filtro;
    etiquetas.forEach((b, n) => b.setAttribute('aria-pressed', String(grupos[n] === filtro)));
    medir(); fondo.scrollTop = 0; caer(0);
  }
  /** Cada libro cae desde la tapa, rebota y se acomoda. Los de abajo llegan primero. */
  function caer(espera) {
    if (quieto) return;
    const vivos = aLaVista().toReversed(), paso = Math.min(85, 1500 / vivos.length), alto = innerHeight;
    vivos.forEach(({ el }, i) => {
      const giro = (Math.random() - .5) * 70, lado = (Math.random() - .5) * 120;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate([
        { transform: `translate(${lado}px, ${-alto}px) rotate(${giro}deg)`, easing: 'cubic-bezier(.45, 0, .9, .6)' },
        { transform: 'translate(0, 0) rotate(0deg)', offset: .58, easing: 'cubic-bezier(.2, .6, .4, 1)' },
        { transform: `translate(0, -26px) rotate(${giro / 14}deg)`, offset: .74, easing: 'cubic-bezier(.6, 0, .8, .4)' },
        { transform: 'translate(0, 0) rotate(0deg)', offset: .88, easing: 'ease-out' },
        { transform: 'translate(0, -5px)', offset: .94 }, { transform: 'none' },
      ], { duration: 950, delay: espera + Math.max(0, i + (Math.random() - .5) * 9) * paso, fill: 'backwards' });
    });
  }
  /** Lleva la tapa hasta `a` (0 abierta, 1 cerrada). */
  const bajar = async (a, ms, easing) => {
    const de = +getComputedStyle(d).getPropertyValue('--cae') || 0;
    d.style.setProperty('--cae', a);
    if (!quieto) await d.animate([{ '--cae': de }, { '--cae': a }], { duration: ms, easing }).finished.catch(() => {});
  };
  async function cerrar() {
    if (cerrando) return;
    cerrando = true; manito.dataset.toma = '1';
    await bajar(1, 520, 'cubic-bezier(.5, 0, .75, .9)');
    d.close(); // detrás vuelve a verse el librero mientras el baúl se achica
  }
  d.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });
  d.addEventListener('close', async () => {
    removeEventListener('resize', medir);
    if (d.returnValue === 'libro') { d.remove(); return; }
    alCerrar();
    if (quieto) { d.remove(); return; }
    // Una copia de la tapa se encoge hasta el baúl del librero.
    const tapa = h('div', { className: 'cofre-sale' }); document.body.append(tapa); d.remove();
    await tapa.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.16)', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.4, 0, .2, 1)' }).finished.catch(() => {});
    tapa.remove();
  });
  // La manito: con un clic baja la tapa; arrastrándola, la tapa la sigue y se suelta donde quieras.
  let y0 = null, movida = false;
  const tirar = (e) => Math.min(1, Math.max(0, (e.clientY - 40) / innerHeight));
  manito.addEventListener('pointerdown', (e) => { if (e.button || cerrando) return; y0 = e.clientY; movida = false; manito.dataset.toma = '1'; manito.setPointerCapture(e.pointerId); });
  manito.addEventListener('pointermove', (e) => { if (y0 === null || cerrando) return; if (Math.abs(e.clientY - y0) > 5) movida = true; if (movida) d.style.setProperty('--cae', tirar(e)); });
  const suelta = (e) => { if (y0 === null) return; y0 = null; if (!movida) { delete manito.dataset.toma; return; } if (tirar(e) > .38) cerrar(); else { delete manito.dataset.toma; bajar(0, 320, 'cubic-bezier(.3, 1.4, .5, 1)'); } };
  manito.addEventListener('pointerup', suelta); manito.addEventListener('pointercancel', suelta);
  manito.addEventListener('click', () => { if (!movida) cerrar(); movida = false; });

  document.body.append(d);
  d.style.setProperty('--cae', caen && !quieto ? 1 : 0);
  if (origen) document.documentElement.style.setProperty('--baul', `${origen.x}px ${origen.y}px`);
  d.showModal(); medir(); addEventListener('resize', medir);
  manito.focus({ preventScroll: true });
  if (caen && !quieto) {
    d.animate([{ transform: 'scale(.16)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2, .7, .3, 1)' });
    caer(620);
    setTimeout(() => { alAbrir(); if (!cerrando) bajar(0, 620, 'cubic-bezier(.3, .9, .4, 1)'); }, 340);
  } else alAbrir();
}
