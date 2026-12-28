import { conSugerencias, h, formatoMoneda, moneda, segmento, usaDecimales } from './dom.js';
import { COLORES, ESTADOS, POSICIONES, buscarRepetido, leerPrecio, limpiarLibro, tintaPara } from './inventario.js';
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
export function ficha(l, { repisas, cambiar, cambiarRepisa, editar, cerrar, mover }) {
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
    h('p', { className: 'datos' }, [l.genero, l.editorial, l.anio, l.posicion === 'atras' && l.estante ? t('filaAtras', l.estante) : l.estante].filter(Boolean).map((x) => h('span', {}, x))),
    l.descripcion && seccion(t('descripcion'), h('p', { className: 'lectura' }, l.descripcion)),
    seccion(t('estrellas'), h('div', { className: 'estrellas', role: 'group', 'aria-label': t('estrellas') }, [1, 2, 3, 4, 5].map((n) =>
      h('button', { className: n <= l.estrellas ? 'llena' : '', 'aria-label': t('estrella', n), 'aria-pressed': String(n === l.estrellas), 'data-foco': `e${n}`, onclick: () => cambiar({ estrellas: n === l.estrellas ? 0 : n }) }, estrella())))),
    seccion(t('gusto'), segmento('gusto', t('gusto'), [['si', t('si')], ['no', t('no')]], l.gusto, (gusto) => cambiar({ gusto }), true)),
    seccion(t('estado'), segmento('estado', t('estado'), ESTADOS.slice(1).map((e) => [e, t(`estado_${e}`)]), l.estado, (estado) => cambiar({ estado }), true),
      l.estado === 'leyendo' && h('label', { className: 'f-pagina' }, t('pagina'), h('input', { type: 'number', min: '1', max: '9999', value: l.pagina ?? '', 'data-foco': 'pagina', onchange: (e) => cambiar({ pagina: Number(e.target.value) || null }) }))),
    l.escrito && seccion(t('escrito'), h('p', { className: 'escrito' }, l.escrito)),
    l.momento && seccion(t('momento'), h('p', { className: 'lectura' }, l.momento)),
    l.biografia && seccion(t('biografia'), h('p', { className: 'lectura' }, l.biografia)),
    h('div', { className: 'par' },
      h('label', { className: 'campo' }, t('estante'),
        h('select', { 'data-foco': 'estante', onchange: (e) => cambiarRepisa(e.target.value) }, [...new Set([...repisas, l.estante, ''])].map((r) => h('option', { value: r, selected: r === l.estante }, r || t('sin_estante'))))),
      h('label', { className: 'campo' }, t('posicion'),
        h('select', { 'data-foco': 'posicion', onchange: (e) => cambiar({ posicion: e.target.value }) }, POSICIONES.map((p) => h('option', { value: p, selected: p === l.posicion }, t(`posicion_${p}`)))))),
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

/** Achica la imagen elegida y la convierte a JPG antes de guardarla. */
async function comoPortada(archivo) {
  const img = await createImageBitmap(archivo), e = Math.min(1, 1000 / Math.max(img.width, img.height));
  const c = h('canvas', { width: Math.round(img.width * e), height: Math.round(img.height * e) }), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', .88))).arrayBuffer());
}

export function formulario(l, { esNuevo, buscador, libros, guardarPortada, previsualizar, guardar, cancelar, eliminar }) {
  const inicial = limpiarLibro({ color: COLORES[Math.floor(Math.random() * COLORES.length)], ...l, titulo: l.titulo || '-' });
  if (!l.titulo) inicial.titulo = '';
  const valores = (c) => [...new Set(libros.map((x) => x[c]).filter(Boolean))].sort((a, b) => a.localeCompare(b, idiomaActual(), { numeric: true }));
  const campo = (c, props = {}) => {
    const entrada = h('input', { name: c, value: inicial[c], maxlength: '300', autocomplete: 'off', 'aria-label': t(c), ...props });
    const nodo = ['autor', 'editorial', 'genero', 'estante'].includes(c) ? conSugerencias(entrada, [...new Set([...valores(c), ...(c === 'genero' ? t('generos') : [])])]) : entrada;
    return h('div', { className: `campo campo-${c}` }, h('span', { onclick: () => entrada.focus() }, t(c)), nodo);
  };
  const fallo = h('p', { className: 'fallo', role: 'alert' });
  const color = h('input', { type: 'color', name: 'color', value: inicial.color, 'aria-label': t('color') });
  const marcarColor = () => nodo.querySelectorAll('.colores button').forEach((b, i) => b.setAttribute('aria-pressed', String(COLORES[i] === color.value)));
  color.addEventListener('input', marcarColor);
  const area = (c, rows) => h('label', { className: 'campo' }, t(c), h('textarea', { name: c, rows, maxlength: '3000' }, inicial[c]));
  let portada = inicial.portada, isbn = inicial.isbn;
  const archivo = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    if (!archivo.files[0]) return;
    const r = await comoPortada(archivo.files[0]).then(guardarPortada).catch(() => ({ error: 'malaPortada' }));
    archivo.value = '';
    if (r.error) { fallo.textContent = t(r.error); fallo.scrollIntoView({ block: 'center' }); } else { portada = r.nombre; pintarPortada(); ver(); }
  } });
  const zonaPortada = h('div', { className: 'zona-portada' });
  const pintarPortada = () => zonaPortada.replaceChildren(...[
    portada && h('img', { src: `/portadas/${portada}`, alt: t('portada') }),
    h('button', { type: 'button', onclick: () => archivo.click() }, t('elegirPortada')),
    portada && h('button', { type: 'button', className: 'texto', onclick: () => { portada = ''; pintarPortada(); ver(); } }, t('quitarPortada')),
  ].filter(Boolean));
  pintarPortada();
  const leer = () => {
    const d = Object.fromEntries(new FormData(nodo));
    return { ...inicial, ...d, portada, isbn, grosor: Number(d.grosor), tinta: d.color === inicial.color ? inicial.tinta : tintaPara(d.color) };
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
  h('label', { className: 'campo' }, t('posicion'), h('select', { name: 'posicion' }, POSICIONES.map((p) => h('option', { value: p, selected: p === inicial.posicion }, t(`posicion_${p}`))))),
  h('div', { className: 'par' }, campo('editorial'), campo('anio', { inputmode: 'numeric', maxlength: '20' })),
  h('div', { className: 'campo' }, t('portada'), zonaPortada, archivo),
  area('descripcion', '5'), campo('escrito'), area('momento', '3'), area('biografia', '3'),
  h('div', { className: 'campo' }, t('color'), h('div', { className: 'colores' }, color, COLORES.map((c) =>
    h('button', { type: 'button', 'aria-label': `${t('color')} ${c}`, style: { background: c }, 'aria-pressed': String(c === inicial.color), onclick: () => { color.value = c; marcarColor(); ver(); } })))),
  h('label', { className: 'campo' }, t('grosor'), h('input', { type: 'range', name: 'grosor', min: '1', max: '5', step: '1', value: String(Math.round(inicial.grosor)) })),
  fallo,
  h('div', { className: 'pie' },
    h('button', { className: 'primario' }, t('guardar')),
    h('button', { type: 'button', onclick: cancelar }, t('cancelar')),
    !esNuevo && h('button', { type: 'button', className: 'texto eliminar', onclick: () => intentar(eliminar) }, t('eliminar'))));
  const original = JSON.stringify(leer());
  /** Pone los datos de una búsqueda; quedan en el formulario para corregirlos. */
  async function rellenar(d) {
    for (const c of ['titulo', 'autor', 'editorial', 'anio', 'escrito', 'biografia']) if (d[c]) nodo.elements[c].value = d[c];
    const delAutor = libros.find((x) => x.autor === d.autor && x.genero);
    if (delAutor && !nodo.elements.genero.value) nodo.elements.genero.value = delAutor.genero;
    isbn = d.isbn || undefined;
    ver();
    nodo.scrollIntoView({ block: 'start', behavior: 'smooth' });
    if (!d.tapa) return;
    try {
      const r = await fetch(`/tapa/${d.tapa}`);
      if (!r.ok) return;
      const g = await guardarPortada(await comoPortada(await r.blob()));
      if (!g.error && nodo.isConnected && nodo.elements.titulo.value === d.titulo) { portada = g.nombre; pintarPortada(); ver(); }
    } catch { /* sin tapa: se puede elegir una imagen a mano */ }
  }
  return { nodo: buscador ? h('div', {}, buscador.nodo, nodo) : nodo, rellenar, cancelar, cambio: () => JSON.stringify(leer()) !== original, empezar: () => { if (buscador && !l.titulo) buscador.empezar(); else nodo.elements.titulo.focus(); ver(); } };
}
