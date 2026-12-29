import { LISTA_MONEDAS, conservarFoco, equis, formatoMoneda, h, moneda, segmento, urlTapa } from './dom.js';
import { apariencia, vestirApp } from './apariencia.js';
import { mapaAtajos } from './atajos.js';
import { panelClima } from './clima.js';
import { icono } from './iconos.js';
import { aCSV, aniosDeCompra, gastos } from './inventario.js';
import { panelJuegos } from './juegos/vistas.js';
import { panelNoticias } from './noticias.js';
import { panelAutores } from './panel-autores.js';
import { panelParaTi } from './parati.js';
import { IDIOMAS, di, elegirIdioma, idiomaActual, lugarDe, t } from './textos.js';

function ventana(titulo, clase, contenido) {
  const d = h('dialog', { className: clase, 'aria-label': titulo, tabindex: '-1' });
  const cerrar = () => d.close();
  d.append(h('div', { className: 'ventana-barra' }, h('h2', {}, titulo), equis(t('cerrar'), cerrar)), contenido(cerrar));
  d.addEventListener('close', () => d.remove());
  d.addEventListener('pointerdown', (e) => { if (e.target === d) d.close(); });
  document.body.append(d);
  conservarFoco(d);
  d.showModal();
  return d;
}

/* ---------- Lista ---------- */

export function abrirLista(obtener, abrir) {
  const columnas = ['titulo', 'autor', 'genero', 'estante', 'estado', 'estrellas'].filter((c) => !['estado', 'estrellas'].includes(c) || obtener().some((l) => l[c]));
  let por = 'titulo', sentido = 1;
  ventana(t('lista'), 'ancha', (cerrar) => {
    const tabla = h('table');
    const pintar = () => {
      const valor = (l) => (por === 'estado' ? t(`estado_${l.estado}`) : por === 'estante' ? lugarDe(l) : l[por]);
      const filas = [...obtener()].sort((a, b) => sentido * (typeof valor(a) === 'number' ? valor(a) - valor(b) : valor(a).localeCompare(valor(b), idiomaActual(), { numeric: true })));
      tabla.replaceChildren(
        h('thead', {}, h('tr', {}, columnas.map((c) => h('th', { scope: 'col', 'aria-sort': c === por ? (sentido > 0 ? 'ascending' : 'descending') : 'none' },
          h('button', { className: 'texto', 'data-col': c, onclick: () => { sentido = c === por ? -sentido : 1; por = c; pintar(); tabla.querySelector(`[data-col=${c}]`).focus(); } }, t(c), c === por ? (sentido > 0 ? ' ↑' : ' ↓') : ''))))),
        h('tbody', {}, filas.map((l) => h('tr', {},
          h('td', {}, h('button', { className: 'texto titulo', onclick: () => { cerrar(); abrir(l.id); } }, l.portada ? h('img', { src: urlTapa(l.portada, 220), alt: '', loading: 'lazy' }) : h('i', { style: { background: l.color } }), l.titulo)),
          h('td', {}, l.autor), h('td', {}, l.genero), h('td', {}, lugarDe(l)), columnas.includes('estado') && h('td', {}, l.estado ? t(`estado_${l.estado}`) : ''), columnas.includes('estrellas') && h('td', {}, l.estrellas ? `${l.estrellas}/5` : '')))));
    };
    pintar();
    return h('div', { className: 'desliza' }, tabla);
  });
}

/* ---------- Gastos ---------- */

export function abrirGastos(libros) {
  const anios = aniosDeCompra(libros);
  ventana(t('gastos'), 'media', () => {
    if (!anios.length) return h('div', { className: 'sin-datos' }, icono('gastos'), h('h3', {}, t('sinCompras')), h('p', {}, t('sinComprasTexto')));
    const zona = h('div', { className: 'gastos' });
    const ver = (anio) => zona.replaceChildren(...panelGastos(libros, anios, anio, ver));
    ver(anios[0]);
    return zona;
  });
}

function panelGastos(libros, anios, anio, ver) {
  const g = gastos(libros, anio), dinero = formatoMoneda(idiomaActual()), corto = formatoMoneda(idiomaActual(), true);
  const meses = g.meses.map((m, i) => ({ ...m, nombre: new Intl.DateTimeFormat(idiomaActual(), { month: 'short' }).format(new Date(2026, i, 1)), largo: new Intl.DateTimeFormat(idiomaActual(), { month: 'long' }).format(new Date(2026, i, 1)) }));
  const tope = Math.max(...meses.map((m) => m.total), 1), mayor = meses.findIndex((m) => m.total === tope);
  const globo = h('div', { className: 'globo', role: 'status' });
  const barras = h('div', { className: 'barras' }, meses.map((m, i) => {
    const mostrar = () => { globo.textContent = `${m.largo}: ${dinero.format(m.total)}, ${t('libros', m.cantidad)}`; };
    return h('div', { className: 'mes', tabindex: '0', 'aria-label': `${m.largo}: ${dinero.format(m.total)}, ${t('libros', m.cantidad)}`, onpointerenter: mostrar, onfocus: mostrar, onpointerleave: () => { globo.textContent = ''; }, onblur: () => { globo.textContent = ''; } },
      h('span', { className: 'valor' }, i === mayor && m.total ? corto.format(m.total) : ''),
      h('i', { style: { height: `${m.total / tope * 150}px` } }), h('span', {}, m.nombre));
  }));
  const topeGenero = g.generos[0]?.[1] || 1;
  return [
    h('div', { className: 'cifras' },
      h('div', { className: 'principal' }, h('label', {}, `${t('gastoAnio')} `, h('select', { onchange: (e) => ver(e.target.value) }, anios.map((a) => h('option', { selected: a === anio }, a)))), h('strong', {}, dinero.format(g.total))),
      h('div', {}, h('span', {}, t('comprados')), h('strong', {}, String(g.comprados))),
      h('div', {}, h('span', {}, t('promedio')), h('strong', {}, dinero.format(g.promedio)))),
    g.sinPrecio ? h('p', { className: 'nota' }, t('faltanPrecios', g.sinPrecio)) : '',
    h('section', {}, h('div', { className: 'titulo-grafico' }, h('h3', {}, t('porMes')), globo), barras),
    g.generos.length ? h('section', {}, h('h3', {}, t('porCategoria')), h('div', { className: 'horizontales' }, g.generos.map(([nombre, total]) =>
      h('div', { className: 'fila' }, h('span', {}, nombre || t('sin_genero')), h('div', {}, h('i', { style: { width: `${total / topeGenero * 100}%` } })), h('span', { className: 'monto' }, dinero.format(total)))))) : '',
    h('details', {}, h('summary', {}, t('verTabla')), h('table', {}, h('thead', {}, h('tr', {}, [t('mes'), t('comprados'), t('gasto')].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, meses.map((m) => h('tr', {}, h('td', {}, m.largo), h('td', {}, String(m.cantidad)), h('td', {}, dinero.format(m.total))))))),
  ];
}

/* ---------- Secciones ---------- */

export const enlazar = (api, avisar) => async (url) => { const r = await api.abrirEnlace(url); if (r?.error) avisar(t('d_sinEnlace')); };

export function abrirDescubrir({ api, avisar, libros, cambiar, abrirAutor, agregar, alCerrar }) {
  ventana(t('descubrir'), 'descubrir', (cerrar) => h('div', { className: 'd-zona d-parati' }, panelParaTi({ libros, cambiar, abrirEnlace: enlazar(api, avisar), abrirAutor: (a) => { cerrar(); abrirAutor(a); }, agregar: (d) => { cerrar(); agregar(d); } }))).addEventListener('close', alCerrar);
}

export function abrirAutores({ inicial, api, avisar, libros, abrir, agregar, alCerrar }) {
  ventana(t('autores'), 'descubrir', (cerrar) => panelAutores({ libros, inicial, abrirEnlace: enlazar(api, avisar), abrirLibro: (id) => { cerrar(); abrir(id); }, agregar: (d) => { cerrar(); agregar(d); } })).addEventListener('close', alCerrar);
}
export function abrirNoticias({ api, avisar, libros, alCerrar }) {
  ventana(t('noticias'), 'descubrir', () => panelNoticias({ api, avisar, libros })).addEventListener('close', alCerrar);
}
export function abrirClima({ api, libros, abrir, alCerrar }) {
  ventana(t('clima'), 'descubrir', (cerrar) => panelClima({ api, libros, abrirLibro: (id) => { cerrar(); abrir(id); } })).addEventListener('close', alCerrar);
}
export function abrirJuegos({ libros, alCerrar }) {
  let juegos;
  ventana(t('juegos'), 'descubrir', () => (juegos = panelJuegos({ libros })).el).addEventListener('close', () => { juegos.limpiar(); alCerrar(); });
}

/* ---------- Libros movidos solo en la app ---------- */

/** `obtener` da [{ real, app }]: cada libro como está en casa y como se ve en la app. */
export function abrirMovidos(obtener, { confirmar, devolver, confirmarTodos }) {
  const lugar = (l) => [l.posicion === 'atras' && l.estante ? t('filaAtras', l.estante) : lugarDe(l), l.estante && !['', 'atras'].includes(l.posicion) && t(`posicion_${l.posicion}`).toLocaleLowerCase(idiomaActual())].filter(Boolean).join(', ');
  const d = ventana(di('Movidos solo en la app', 'Moved in the app only'), 'media', (cerrar) => {
    const zona = h('div', { className: 'mv-zona' });
    const tras = (fn) => async (...a) => { await fn(...a); if (obtener().length) { pintar(); d.querySelector('.mv-lista button')?.focus(); } else cerrar(); };
    const pintar = () => {
      const ls = obtener(), ids = ls.map((x) => x.real.id);
      zona.replaceChildren(...[h('p', { className: 'nota' }, di('Tu librero real sigue igual. Marca un libro cuando ya lo hayas movido en casa.', 'Your real bookcase is unchanged. Mark a book once you have moved it at home.')),
        h('ul', { className: 'mv-lista' }, ls.map(({ real, app }) => { const [de, a] = [lugar(real), lugar(app)]; return h('li', {},
          real.portada ? h('img', { src: urlTapa(real.portada, 220), alt: '', loading: 'lazy' }) : h('i', { style: { background: real.color } }),
          h('div', {}, h('b', {}, real.titulo), h('span', {}, de === a ? di(`Otro lugar en ${a}`, `Another spot on ${a}`) : di(`De ${de} a ${a}`, `From ${de} to ${a}`))),
          h('div', { className: 'mv-botones' }, h('button', { 'aria-label': di(`Devolver «${real.titulo}» a su lugar real`, `Put “${real.titulo}” back in its real place`), onclick: tras(() => devolver([real.id])) }, di('Devolver', 'Put back')), h('button', { 'aria-label': di(`Ya moví «${real.titulo}»`, `I moved “${real.titulo}”`), onclick: tras(() => confirmar([real.id])) }, di('Ya lo moví', 'I moved it')))); })),
        ls.length > 1 && h('div', { className: 'pie' }, h('button', { onclick: tras(() => devolver(ids)) }, di('Devolver todos', 'Put all back')), h('button', { className: 'primario', onclick: tras(confirmarTodos) }, di('Ya los moví todos', 'I moved them all')))].filter(Boolean));
    };
    pintar();
    return zona;
  });
}

/* ---------- Atajos ---------- */

export function abrirAtajos() {
  const teclas = (k) => k.flatMap((juntas, i) => [i > 0 && ' ', h('span', { className: 'at-juntas' }, juntas.map((x) => h('kbd', {}, x)))]);
  ventana(di('Atajos de teclado', 'Keyboard shortcuts'), 'atajos', () => h('div', { className: 'at-mapa' }, mapaAtajos().map(([titulo, filas]) =>
    h('section', {}, h('h3', {}, titulo), h('dl', {}, filas.map(([k, hace]) => h('div', {}, h('dt', {}, hace), h('dd', {}, teclas(k)))))))));
}

/* ---------- Ajustes ---------- */

export function abrirAjustes({ api, avisar, libros, niveles, graficos, alCambiarGraficos, alDetectarGraficos, mueble, alCambiarMueble, alCambiarIdioma, alCambiarCarpeta }) {
  const d = ventana(t('ajustes'), 'chica', () => {
    // Se ve al instante, así que la ventana queda abierta para comparar.
    const looks = h('div');
    const pintarLooks = () => looks.replaceChildren(segmento('apariencia', di('Apariencia', 'Look'), [['clasica', di('Clásica', 'Classic')], ['moderna', di('Moderna', 'Modern')]], apariencia(), (x) => { vestirApp(x); pintarLooks(); looks.querySelector('[aria-pressed=true]').focus(); }));
    pintarLooks();
    const ruta = h('code');
    api.carpeta().then((r) => { ruta.textContent = r.carpeta ?? ''; });
    return h('div', { className: 'ajustes' },
      h('div', { className: 'campo' }, t('idioma'), segmento('idioma', t('idioma'), IDIOMAS.map((i) => [i, { es: 'Español', en: 'English' }[i]]), idiomaActual(), (i) => { elegirIdioma(i); alCambiarIdioma(); d.close(); })),
      h('div', { className: 'campo' }, di('Apariencia', 'Look'), looks),
      h('div', { className: 'campo' }, di('Librero', 'Bookcase'), segmento('mueble', di('Librero', 'Bookcase'), [['neon', di('Neón', 'Neon')], ['claro', di('Blanco', 'White')]], mueble, (m) => { alCambiarMueble(m); d.close(); }), h('p', { className: 'nota' }, di('El blanco tiene dos puertas de vidrio; se ven abiertas en Lomos. Tus libros quedan en el mismo orden.', 'The white one has two glass doors, shown open in Spines. Your books keep their order.'))),
      h('div', { className: 'campo' }, t('graficos'), segmento('graficos', t('graficos'), niveles.map((n) => [n, t(`graficos_${n}`)]), graficos, (n) => { alCambiarGraficos(n); d.close(); }), h('p', { className: 'nota' }, t('graficosTexto')),
        h('div', { className: 'pie' }, h('button', { 'data-foco': 'detectar', onclick: () => { d.close(); alDetectarGraficos(); } }, t('detectar')))),
      h('div', { className: 'campo' }, di('Atajos de teclado', 'Keyboard shortcuts'), h('p', { className: 'nota' }, di('Casi todo se puede hacer sin el mouse. Con la tecla ? ves este mapa desde el librero.', 'Almost everything works without the mouse. Press ? in the bookcase to see this map.')),
        h('div', { className: 'pie' }, h('button', { 'data-foco': 'atajos', onclick: () => abrirAtajos() }, icono('teclado'), di('Ver el mapa de atajos', 'See the shortcut map')))),
      h('label', { className: 'campo' }, t('moneda'), h('select', { onchange: (e) => { localStorage.setItem('moneda', e.target.value); alCambiarIdioma(); } }, LISTA_MONEDAS.map((m) => h('option', { selected: m === moneda() }, m)))),
      h('div', { className: 'campo' }, t('carpeta'), ruta, h('p', { className: 'nota' }, t('carpetaTexto')),
        h('div', { className: 'pie' },
          h('button', { onclick: async () => { const r = await api.elegirCarpeta(); if (r.cancelado) return; if (r.error) { avisar(t(r.error)); return; } d.close(); alCambiarCarpeta(); } }, t('cambiarCarpeta')),
          h('button', { onclick: async () => { const r = await api.abrirCarpeta(); if (r.error) avisar(t(r.error)); } }, t('abrirCarpeta')))),
      h('div', { className: 'pie' }, h('button', { onclick: () => descargar(libros()) }, t('descargar'))));
  });
}

function descargar(libros) {
  const campos = ['titulo', 'autor', 'editorial', 'anio', 'genero', 'estante', 'estado', 'estrellas', 'gusto', 'fechaCompra', 'precio', 'escrito', 'descripcion', 'momento', 'biografia', 'notas'];
  const valor = (l, c) => (c === 'estado' ? (l.estado ? t(`estado_${l.estado}`) : '') : c === 'gusto' ? (l.gusto ? t(l.gusto) : '') : c === 'estrellas' ? l.estrellas || '' : c === 'estante' ? lugarDe(l) : l[c]);
  const url = URL.createObjectURL(new Blob([aCSV([campos.map((c) => t(c)), ...libros.map((l) => campos.map((c) => valor(l, c)))])], { type: 'text/csv;charset=utf-8' }));
  h('a', { href: url, download: `${__NOMBRE__}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
