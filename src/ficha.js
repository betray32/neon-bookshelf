import { h, formatoMoneda, moneda, segmento, usaDecimales } from './dom.js';
import { COLORES, ESTADOS, buscarRepetido, leerPrecio, limpiarLibro, tintaPara } from './inventario.js';
import { idiomaActual, t } from './textos.js';

const estrella = () => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', 'M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z');
  s.append(p);
  return s;
};

/** Ficha de lectura: lo personal se cambia aquí mismo y se guarda al instante. */
export function ficha(l, { cambiar, editar, cerrar, mover }) {
  const precioTexto = l.precio === null ? '' : usaDecimales() ? String(l.precio) : formatoMoneda(idiomaActual()).format(l.precio);
  const fallo = h('p', { className: 'fallo', role: 'alert' });
  const seccion = (titulo, ...hijos) => h('div', { className: 'seccion' }, h('h3', {}, titulo), ...hijos);
  return h('article', { className: 'ficha' },
    h('div', { className: 'panel-barra' },
      h('button', { className: 'icono', 'aria-label': t('anterior'), title: t('anterior'), 'data-foco': 'ant', onclick: () => mover(-1) }, '‹'),
      h('button', { className: 'icono', 'aria-label': t('siguiente'), title: t('siguiente'), 'data-foco': 'sig', onclick: () => mover(1) }, '›'),
      h('button', { className: 'derecha', 'data-foco': 'editar', onclick: editar }, t('editar')),
      h('button', { className: 'texto', 'data-foco': 'cerrar', onclick: cerrar }, t('cerrar'))),
    h('h2', {}, l.titulo),
    l.autor && h('p', { className: 'autor' }, l.autor),
    h('p', { className: 'datos' }, [l.genero, l.editorial, l.anio, l.estante].filter(Boolean).map((x) => h('span', {}, x))),
    l.descripcion && h('p', { className: 'descripcion' }, l.descripcion),
    seccion(t('estrellas'), h('div', { className: 'estrellas', role: 'group', 'aria-label': t('estrellas') }, [1, 2, 3, 4, 5].map((n) =>
      h('button', { className: n <= l.estrellas ? 'llena' : '', 'aria-label': t('estrella', n), 'aria-pressed': String(n === l.estrellas), 'data-foco': `e${n}`, onclick: () => cambiar({ estrellas: n === l.estrellas ? 0 : n }) }, estrella())))),
    seccion(t('gusto'), segmento('gusto', t('gusto'), [['si', t('si')], ['no', t('no')]], l.gusto, (gusto) => cambiar({ gusto }), true)),
    seccion(t('estado'), segmento('estado', t('estado'), ESTADOS.slice(1).map((e) => [e, t(`estado_${e}`)]), l.estado, (estado) => cambiar({ estado }), true)),
    h('div', { className: 'par' },
      h('label', { className: 'campo' }, t('fechaCompra'),
        h('input', { type: 'date', value: l.fechaCompra, 'data-foco': 'fecha', max: '9999-12-31', onchange: (e) => { if (!e.target.validity.badInput) cambiar({ fechaCompra: e.target.value }); } })),
      h('label', { className: 'campo' }, `${t('precio')} (${moneda()})`,
        h('input', { inputmode: 'decimal', value: precioTexto, 'data-foco': 'precio', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); }, onchange: (e) => {
          const precio = leerPrecio(e.target.value, usaDecimales());
          fallo.textContent = Number.isNaN(precio) ? t(usaDecimales() ? 'malPrecioDecimal' : 'malPrecio') : '';
          if (!Number.isNaN(precio)) cambiar({ precio });
        } }))),
    fallo,
    h('label', { className: 'campo' }, t('notas'), h('textarea', { rows: '3', maxlength: '3000', 'data-foco': 'notas', onchange: (e) => cambiar({ notas: e.target.value }) }, l.notas)));
}

export function formulario(l, { esNuevo, libros, previsualizar, guardar, cancelar, eliminar }) {
  const inicial = limpiarLibro({ color: COLORES[Math.floor(Math.random() * COLORES.length)], ...l, titulo: l.titulo || '-' });
  if (!l.titulo) inicial.titulo = '';
  const valores = (c) => [...new Set(libros.map((x) => x[c]).filter(Boolean))].sort((a, b) => a.localeCompare(b, idiomaActual(), { numeric: true }));
  const lista = (c, extra = []) => h('datalist', { id: `lista-${c}` }, [...new Set([...valores(c), ...extra])].map((v) => h('option', { value: v })));
  const campo = (c, props = {}) => h('label', { className: `campo campo-${c}` }, t(c),
    h('input', { name: c, value: inicial[c], maxlength: '300', autocomplete: 'off', list: ['autor', 'editorial', 'genero', 'estante'].includes(c) ? `lista-${c}` : null, ...props }));
  const fallo = h('p', { className: 'fallo', role: 'alert' });
  const color = h('input', { type: 'color', name: 'color', value: inicial.color, 'aria-label': t('color') });
  const leer = () => {
    const d = Object.fromEntries(new FormData(nodo));
    return { ...inicial, ...d, grosor: Number(d.grosor), tinta: d.color === inicial.color ? inicial.tinta : tintaPara(d.color) };
  };
  const ver = () => { fallo.textContent = ''; previsualizar(limpiarLibro({ ...leer(), titulo: leer().titulo.trim() || t('titulo') })); };
  let ocupado = false;
  const intentar = async (accion) => {
    if (ocupado) return;
    ocupado = true;
    const error = await accion();
    ocupado = false;
    if (error) fallo.textContent = t(error);
  };
  const nodo = h('form', {
    className: 'ficha', novalidate: true, oninput: (e) => { if (['titulo', 'autor', 'editorial', 'descripcion', 'color', 'grosor'].includes(e.target.name)) ver(); },
    onsubmit: (e) => {
      e.preventDefault();
      const libro = limpiarLibro(leer());
      if (!libro.titulo) { fallo.textContent = t('faltaTitulo'); nodo.elements.titulo.focus(); return; }
      const repetido = esNuevo && buscarRepetido(libro, libros);
      if (repetido && !confirm(t('repetido', repetido.titulo))) return;
      intentar(() => guardar(libro));
    },
  },
  h('h2', {}, t(esNuevo ? 'nuevo' : 'editarLibro')),
  campo('titulo', { required: true }), campo('autor'),
  h('div', { className: 'par' }, campo('genero'), campo('estante')),
  h('div', { className: 'par' }, campo('editorial'), campo('anio', { inputmode: 'numeric', maxlength: '20' })),
  h('label', { className: 'campo' }, t('descripcion'), h('textarea', { name: 'descripcion', rows: '4', maxlength: '3000' }, inicial.descripcion)),
  h('div', { className: 'campo' }, t('color'), h('div', { className: 'colores' }, color, COLORES.map((c) =>
    h('button', { type: 'button', 'aria-label': `${t('color')} ${c}`, style: { background: c }, onclick: () => { color.value = c; ver(); } })))),
  h('label', { className: 'campo' }, t('grosor'), h('input', { type: 'range', name: 'grosor', min: '1', max: '5', step: '1', value: String(Math.round(inicial.grosor)) })),
  lista('autor'), lista('editorial'), lista('genero', t('generos')), lista('estante'),
  fallo,
  h('div', { className: 'pie' },
    h('button', { className: 'primario' }, t('guardar')),
    h('button', { type: 'button', onclick: cancelar }, t('cancelar')),
    !esNuevo && h('button', { type: 'button', className: 'texto eliminar', onclick: () => intentar(eliminar) }, t('eliminar'))));
  const original = JSON.stringify(leer());
  return { nodo, cancelar, cambio: () => JSON.stringify(leer()) !== original, empezar: () => { nodo.elements.titulo.focus(); ver(); } };
}
