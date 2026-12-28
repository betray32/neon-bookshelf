import '@fontsource-variable/archivo/wdth.css';
import './estilos.css';
import { h, segmento } from './dom.js';
import { crearEscena, NEONES, NIVELES } from './escena.js';
import { formulario, ficha } from './ficha.js';
import { AGRUPACIONES, agrupar, buscar, cambiarRepisa, moverLibro, porAutor, semilla } from './inventario.js';
import { IDEAS, aplicarOrden, observar, proponer, resumir } from './organizar.js';
import { panelOrganizar } from './panel-organizar.js';
import logoUrl from './logo.svg';
import { buscadorDeLibros, completar } from './buscador.js';
import { abrirEstar } from './estar.js';
import { radio } from './radio.js';
import { abrirAjustes, abrirAutores, abrirClima, abrirDescubrir, abrirGastos, abrirJuegos, abrirLista, abrirNoticias } from './ventanas.js';
import { di, elegirIdioma, idiomaActual, idiomaInicial, t } from './textos.js';

const api = window.biblioteca;
const app = document.getElementById('app');
// Cada vista recuerda su agrupación. Las portadas no dependen del orden físico; los lomos lo siguen.
const VISTAS = { portadas: 'genero', lomos: 'estante' };
// Se guarda en este computador, no en la carpeta sincronizada: cada equipo usa el suyo.
const graficosElegidos = () => [localStorage.getItem('graficos')].find((n) => NIVELES.includes(n));
// Mientras no se conozca el equipo se usa lo más liviano.
const graficos = () => graficosElegidos() ?? 'fluida';
function usarGraficos(n) {
  localStorage.setItem('graficos', n);
  document.body.classList.toggle('fluida', n === 'fluida');
  escena?.graficos(n);
}
/** Mide este equipo y deja el nivel que le acomoda. */
async function detectarGraficos() {
  if (!escena) return;
  const r = await escena.detectar();
  usarGraficos(r.nivel);
  return t('graficosDetectados', t(`graficos_${r.nivel}`), r.equipo);
}
const agrupacionDe = (vista) => [localStorage.getItem(`agrupar-${vista}`), VISTAS[vista]].find((a) => AGRUPACIONES.includes(a));
const vistaInicial = localStorage.getItem('vista') === 'lomos' ? 'lomos' : 'portadas';
const estado = { libros: [], version: null, q: '', vista: vistaInicial, por: agrupacionDe(vistaInicial), abierto: null, editando: false, organizando: false, idea: null, propuesta: null };
let escena = null, guardando = false, listo = false, visibles = [];

elegirIdioma(idiomaInicial());
document.title = __NOMBRE__;

/* ---------- Datos ---------- */

function recibir(r) {
  if (r.error) return r.error;
  estado.libros = r.libros;
  estado.version = r.version;
  return null;
}

/** Aplica `cambio` sobre los libros actuales y guarda. Devuelve la clave del error, o null si resultó. */
async function guardar(cambio) {
  while (guardando) await guardando;
  let soltarTurno;
  guardando = new Promise((r) => { soltarTurno = r; });
  let error;
  try {
    error = recibir(await api.guardar(cambio(estado.libros), estado.version));
    if (error === 'conflicto') recibir(await api.leer());
  } catch (e) {
    console.error(e);
    error = 'archivo';
  } finally {
    guardando = false;
    soltarTurno();
  }
  refrescar();
  return error;
}

async function releer() {
  if (guardando || !listo) return;
  const antes = estado.version;
  const error = recibir(await api.leer());
  if (error) avisar(t(error));
  else if (antes !== estado.version) refrescar();
}

/* ---------- Avisos ---------- */

const avisos = h('div', { className: 'avisos', role: 'status', popover: 'manual' });
function avisar(mensaje, accion) {
  const el = h('div', { className: 'toast' }, h('span', {}, mensaje),
    accion && h('button', { onclick: () => { el.remove(); accion.hacer(); } }, accion.nombre));
  avisos.replaceChildren(el);
  // Como popover queda sobre las ventanas abiertas.
  if (avisos.matches(':popover-open')) avisos.hidePopover();
  avisos.showPopover();
  setTimeout(() => { el.remove(); if (!avisos.children.length && avisos.matches(':popover-open')) avisos.hidePopover(); }, accion ? 9000 : 4500);
}

/* ---------- Biblioteca ---------- */

const nombreGrupo = (clave, por) => {
  if (por === 'estado') return t(`estado_${clave}`);
  if (por === 'estrellas') return clave ? t('estrella', clave) : t('sinEstrellas');
  return clave || t(`sin_${por}`);
};

function ordenar(vuelo = null) {
  // Al organizar se muestra siempre el librero, con la idea elegida o como está hoy.
  const { vista, por, q, libros } = estado.organizando ? { vista: 'lomos', por: 'estante', q: '', libros: estado.propuesta?.libros ?? estado.libros } : estado;
  const colores = new Map(agrupar(estado.libros, por, idiomaActual()).map((g, i) => [g.clave, NEONES[i % NEONES.length]]));
  const buscando = !!q.trim(), hallados = buscar(libros, q);
  const comoEnCasa = vista === 'lomos' && por === 'estante' && !buscando;
  const repisas = agrupar(buscando || por === 'estante' ? hallados : porAutor(hallados, idiomaActual()), por, idiomaActual());
  // La fila de atrás se muestra como una repisa propia, justo debajo de la que la tapa.
  const grupos = !comoEnCasa ? repisas : repisas.flatMap((g) => [false, true].map((atras) => ({ ...g, atras, libros: g.libros.filter((l) => (l.posicion === 'atras') === atras) }))).filter((g) => g.libros.length);
  visibles = grupos.flatMap((g) => g.libros);
  escena?.ordenar(grupos.map((g) => ({ nombre: g.atras ? t('filaAtras', nombreGrupo(g.clave, por)) : nombreGrupo(g.clave, por), color: colores.get(g.clave), libros: g.libros })), {
    filaPropia: comoEnCasa && visibles.length / repisas.length >= 12, enfocar: buscando || visibles.length <= 40, conPilas: comoEnCasa, portadas: vista === 'portadas', fijo: estado.organizando, vuelo,
  });
  ayuda.textContent = t(comoEnCasa ? 'ayudaRepisa' : 'ayuda');
  contador.textContent = estado.q.trim() ? t('resultados', visibles.length) : t('libros', estado.libros.length);
  vacio.replaceChildren(...(visibles.length ? [] : estado.libros.length
    ? [h('p', {}, t('nada')), h('button', { onclick: limpiarBusqueda }, t('borrarBusqueda'))]
    : [h('h2', {}, t('vacioTitulo')), h('p', {}, t('vacioTexto')), h('button', { className: 'primario', onclick: () => agregar() }, t('agregar'))]));
}

function refrescar() {
  if (!listo) return;
  if (!estado.editando) escena?.sincronizar(estado.libros);
  if (estado.organizando) { pintarOrganizar(); return; }
  ordenar();
  if (estado.abierto && !estado.editando) {
    const l = estado.libros.find((x) => x.id === estado.abierto);
    if (l) pintarFicha(l); else cerrarPanel();
  }
}

/* ---------- Barra ---------- */

const contador = h('p', { className: 'contador', 'aria-live': 'polite' });
const vacio = h('section', { className: 'vacio' });
const panel = h('aside', { className: 'panel', hidden: true });
const etiqueta = h('div', { className: 'etiqueta', 'aria-hidden': 'true' });
const ayuda = h('p', { className: 'ayuda' });
const barra = h('header', { className: 'barra' });
const muelle = h('nav', { className: 'muelle' });
const controles = h('div', { className: 'controles' });
const buscador = h('input', { type: 'search', id: 'buscador', role: 'combobox', autocomplete: 'off', spellcheck: false, 'aria-controls': 'sugerencias', 'aria-expanded': 'false', 'aria-autocomplete': 'list' });
const sugerencias = h('ul', { id: 'sugerencias', role: 'listbox', hidden: true });
let marcada = -1, esperaBusqueda;

function pintarBarra() {
  buscador.placeholder = t('buscar');
  buscador.setAttribute('aria-label', t('buscar'));
  sugerencias.setAttribute('aria-label', t('buscar'));
  barra.replaceChildren(
    h('div', { className: 'marca' }, h('img', { src: logoUrl, alt: '' }), h('div', {}, h('h1', {}, __NOMBRE__), contador)),
    h('div', { className: 'busqueda' }, buscador, sugerencias),
    segmento('vista', t('vista'), [...Object.keys(VISTAS), 'organizar'].map((v) => [v, t(`vista_${v}`)]), estado.vista, cambiarVista),
    h('label', { className: 'orden' }, h('span', {}, t('agrupar')),
      h('select', { onchange: (e) => { estado.por = e.target.value; localStorage.setItem(`agrupar-${estado.vista}`, estado.por); ordenar(); } },
        AGRUPACIONES.map((a) => h('option', { value: a, selected: a === estado.por }, t(`grupo_${a}`))))),
    h('nav', {},
      h('button', { className: 'texto', onclick: () => abrirLista(() => visibles, abrir) }, t('lista')),
      h('button', { className: 'texto', onclick: () => abrirGastos(estado.libros) }, t('gastos')),
      h('button', { className: 'texto', onclick: ajustes }, t('ajustes')),
      h('button', { className: 'primario', onclick: () => agregar() }, t('agregar'))));
  muelle.setAttribute('aria-label', t('secciones'));
  muelle.replaceChildren(...['estar', 'descubrir', 'autores', 'noticias', 'clima', 'juegos'].map((s) => h('button', { 'data-foco': s, onclick: () => seccion(s) }, t(s))));
  controles.replaceChildren(sonando,
    h('button', { onclick: () => escena?.inicio() }, t('inicio')),
    h('button', { className: 'icono', 'aria-label': t('menos'), title: t('menos'), onclick: () => escena?.acercar(1.25) }, '−'),
    h('button', { className: 'icono', 'aria-label': t('mas'), title: t('mas'), onclick: () => escena?.acercar(.8) }, '+'));
}

// Si la radio sigue al salir de Estar, se puede pausar desde aquí.
const sonando = h('button', { className: 'sonando', hidden: true, onclick: () => radio.pausar() });
radio.addEventListener('cambio', () => {
  sonando.hidden = !radio.encendida;
  sonando.replaceChildren('❚❚ ', h('span', {}, radio.actual.nombre));
  sonando.title = di(`Pausar ${radio.actual.nombre}`, `Pause ${radio.actual.nombre}`); sonando.setAttribute('aria-label', sonando.title);
});

function cambiarVista(vista) {
  if (vista === 'organizar') { organizar(); return; }
  if (vista === estado.vista) return;
  Object.assign(estado, { vista, por: agrupacionDe(vista) });
  localStorage.setItem('vista', vista);
  pintarBarra();
  barra.querySelector(`[data-foco=vista-${vista}]`).focus({ preventScroll: true });
  escena?.inicio();
  ordenar();
  ayuda.classList.remove('vista');
  setTimeout(() => ayuda.classList.add('vista'), 7000);
}

/** Cambia algo de un libro desde una sección. Devuelve los libros al día, o null si no se pudo. */
async function cambiarLibro(id, parche) {
  const error = await guardar((ls) => ls.map((x) => (x.id === id ? { ...x, ...parche } : x)));
  if (error) avisar(t(error));
  return error ? null : estado.libros;
}
/** Mientras una sección está abierta, la estantería 3D descansa. */
function seccion(s, inicial) {
  const abrirAutor = (a) => seccion('autores', a);
  if (s === 'estar') { abrirEstar({ api, avisar, escena, obtener: () => estado.libros, cambiar: cambiarLibro, abrirLibro: abrir, abrirAutor, abrirClima: () => seccion('clima'), alCerrar: () => muelle.querySelector('[data-foco=estar]')?.focus() }); return; }
  ({ noticias: abrirNoticias, clima: abrirClima, juegos: abrirJuegos, autores: abrirAutores, descubrir: abrirDescubrir })[s]({ seccion: s, inicial, api, avisar, libros: estado.libros, abrir, cambiar: cambiarLibro, abrirAutor, agregar, alCerrar: () => escena?.pausar(false) });
  escena?.pausar(true);
}
function ajustes() {
  abrirAjustes({
    api, avisar, libros: () => estado.libros, niveles: NIVELES, graficos: graficos(), alCambiarGraficos: usarGraficos,
    alDetectarGraficos: async () => { avisar(t('midiendo')); avisar(await detectarGraficos().catch(() => null) ?? t('sinGPU')); },
    alCambiarIdioma: () => { pintarBarra(); refrescar(); },
    alCambiarCarpeta: async () => { const e = recibir(await api.leer()); if (e) avisar(t(e)); else { refrescar(); avisar(t('carpetaLista')); } },
  });
}

function sugerir() {
  const hallados = buscador.value.trim() ? buscar(estado.libros, buscador.value).slice(0, 7) : [];
  marcada = -1;
  sugerencias.replaceChildren(...hallados.map((l, i) => h('li', {
    role: 'option', id: `sug-${i}`, 'aria-selected': 'false',
    onpointerdown: (e) => { e.preventDefault(); elegirSugerencia(l); },
  }, h('i', { style: { background: l.color } }), h('b', {}, l.titulo), h('span', {}, l.autor))));
  sugerencias.hidden = !hallados.length;
  buscador.setAttribute('aria-expanded', String(!!hallados.length));
  buscador.removeAttribute('aria-activedescendant');
  sugerencias.libros = hallados;
}
function ocultarSugerencias() { sugerencias.hidden = true; buscador.setAttribute('aria-expanded', 'false'); }
function elegirSugerencia(l) { ocultarSugerencias(); buscador.blur(); abrir(l.id); }
function limpiarBusqueda() { buscador.value = estado.q = ''; ocultarSugerencias(); ordenar(); }
buscador.addEventListener('input', () => {
  sugerir();
  clearTimeout(esperaBusqueda);
  esperaBusqueda = setTimeout(() => { estado.q = buscador.value; ordenar(); }, 140);
});
buscador.addEventListener('focus', () => { if (buscador.value) sugerir(); });
buscador.addEventListener('blur', ocultarSugerencias);
buscador.addEventListener('keydown', (e) => {
  const n = sugerencias.children.length;
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n && !sugerencias.hidden) {
    e.preventDefault();
    marcada = (marcada + (e.key === 'ArrowDown' ? 1 : marcada < 0 ? 0 : -1) + n) % n;
    [...sugerencias.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === marcada)));
    buscador.setAttribute('aria-activedescendant', `sug-${marcada}`);
  } else if (e.key === 'Enter' && n) elegirSugerencia(sugerencias.libros[Math.max(0, marcada)]);
  else if (e.key === 'Escape') { e.stopPropagation(); limpiarBusqueda(); buscador.blur(); }
});

/* ---------- Ficha y formulario ---------- */

function mostrarPanel(contenido) {
  const foco = document.activeElement?.closest('.panel') ? document.activeElement.dataset.foco : null;
  const y = panel.hidden ? 0 : panel.scrollTop;
  panel.hidden = false;
  panel.replaceChildren(contenido);
  panel.scrollTop = y;
  document.body.classList.add('con-panel');
  escena?.panel(panel.offsetWidth);
  if (foco) panel.querySelector(`[data-foco="${foco}"]`)?.focus({ preventScroll: true });
}

/** Cambia el orden o las repisas y ofrece volver atrás. Devuelve si resultó. */
async function reordenar(cambio, mensaje) {
  const antes = estado.libros, error = await guardar(cambio);
  if (error) { avisar(t(error)); return false; }
  avisar(mensaje(), { nombre: t('deshacer'), hacer: async () => { const e = await guardar((ls) => aplicarOrden(ls, antes)); if (e) avisar(t(e)); } });
  return true;
}
async function reubicar(id, cambio) {
  const lugar = () => estado.libros.find((l) => l.id === id);
  const { titulo } = lugar();
  if (await reordenar(cambio, () => t('movido', titulo, lugar()?.estante)) && estado.abierto === id) escena?.elegir(lugar()); // la vista lo sigue
}

/* ---------- Organizar ---------- */

function organizar() {
  if (estado.editando && !dejarEdicion()) return;
  Object.assign(estado, { organizando: true, idea: null, abierto: null });
  pintarOrganizar();
  escena?.planoGeneral(true);
}
/** El orden propio se guarda antes de aplicar una idea, para poder volver a él aunque se prueben varias. */
const huella = (ls) => String(semilla(JSON.stringify(ls.map((l) => [l.id, l.estante, l.posicion]))));
const miOrden = () => { try { return JSON.parse(localStorage.getItem('mi-orden')); } catch { return null; } };
function guardarMiOrden(orden) {
  const previo = miOrden();
  const lugares = previo?.aplicado === huella(estado.libros) ? previo.lugares : estado.libros.map((l) => [l.id, l.estante, l.posicion]);
  return () => localStorage.setItem('mi-orden', JSON.stringify({ lugares, aplicado: huella(orden) }));
}
function pintarOrganizar(vuelo) {
  const mio = miOrden();
  const ideas = IDEAS.map((id) => ({ id, p: proponer(estado.libros, id, idiomaActual()) })).filter(({ id, p }) => p && !(id === 'reunir' && !p.movidos));
  if (mio) {
    const orden = aplicarOrden(estado.libros, mio.lugares.map(([id, estante, posicion]) => ({ id, estante, posicion })));
    if (huella(orden) !== huella(estado.libros)) ideas.unshift({ id: 'mio', p: resumir(estado.libros, orden, null, idiomaActual()) });
  }
  estado.propuesta = ideas.find((i) => i.id === estado.idea)?.p ?? null;
  mostrarPanel(panelOrganizar({
    ideas: ideas.map(({ id, p }) => ({ id, movidos: p.movidos })), idea: estado.idea, propuesta: estado.propuesta, notas: observar(estado.libros, idiomaActual()),
    elegir: (idea) => { estado.idea = idea; pintarOrganizar(true); },
    aplicar: async () => {
      // Probar ideas nunca guarda; solo se guarda al confirmar que el librero real ya cambió.
      if (estado.idea !== 'mio' && !confirm(t('confirmarOrden'))) return;
      const orden = estado.propuesta.libros, esMio = estado.idea === 'mio', recordar = guardarMiOrden(orden);
      estado.idea = null;
      if (await reordenar((ls) => aplicarOrden(ls, orden), () => t(esMio ? 'ordenRecuperado' : 'ordenAplicado'))) {
        if (esMio) localStorage.removeItem('mi-orden'); else recordar();
        pintarOrganizar();
      }
    },
    cerrar: cerrarPanel,
  }));
  ordenar(vuelo ? { figura: estado.idea, temaDe: estado.propuesta?.temaDe } : null);
  if (vuelo) escena?.planoGeneral(true);
}

function pintarFicha(l) {
  mostrarPanel(ficha(l, {
    cambiar: async (parche) => {
      const error = await guardar((ls) => ls.map((x) => (x.id === l.id ? { ...x, ...parche } : x)));
      if (error) avisar(t(error));
    },
    repisas: agrupar(estado.libros, 'estante', idiomaActual()).map((g) => g.clave).filter(Boolean),
    cambiarRepisa: (estante) => reubicar(l.id, (ls) => cambiarRepisa(ls, l.id, estante)),
    editar: () => editar(l), cerrar: cerrarPanel, mover: pasarLibro,
  }));
}

function abrir(id) {
  if (estado.editando && !dejarEdicion()) return;
  const l = estado.libros.find((x) => x.id === id);
  if (!l) return;
  estado.abierto = id;
  escena?.elegir(l);
  panel.scrollTop = 0;
  pintarFicha(l);
}

function pasarLibro(paso) {
  if (estado.editando || !estado.abierto) return;
  const orden = visibles.some((l) => l.id === estado.abierto) ? visibles : estado.libros;
  const i = orden.findIndex((l) => l.id === estado.abierto);
  abrir(orden[(i + paso + orden.length) % orden.length].id);
}

function cerrarPanel() {
  if (estado.editando && !dejarEdicion()) return;
  const organizaba = estado.organizando;
  Object.assign(estado, { abierto: null, organizando: false, propuesta: null, idea: null });
  panel.hidden = true;
  document.body.classList.remove('con-panel');
  escena?.cerrar();
  if (organizaba) { ordenar(); escena?.planoGeneral(false); }
}

let edicion = null;
function dejarEdicion() {
  if (edicion.cambio() && !confirm(t('salir'))) return false;
  estado.editando = false;
  edicion = null;
  escena?.sincronizar(estado.libros);
  return true;
}

function editar(l, esNuevo = false) {
  estado.editando = true;
  let espera;
  const buscador = esNuevo && buscadorDeLibros({ api, avisar, libros: estado.libros, elegir: (d) => edicion?.rellenar(d) });
  edicion = formulario(l, {
    buscador, esNuevo, libros: estado.libros, guardarPortada: api.guardarPortada,
    previsualizar: (borrador) => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        if (!estado.editando || !escena) return;
        const otros = estado.libros.filter((x) => x.id !== l.id);
        escena.sincronizar([...otros, borrador]);
        escena.elegir(borrador);
      }, 160);
    },
    guardar: async (libro) => {
      clearTimeout(espera);
      estado.editando = false;
      const error = await guardar((ls) => (ls.some((x) => x.id === libro.id) ? ls.map((x) => (x.id === libro.id ? libro : x)) : [...ls, libro]));
      if (error) { estado.editando = true; return error; }
      edicion = null;
      avisar(t('guardado', libro.titulo));
      if (esNuevo) { limpiarBusqueda(); cerrarPanel(); } else abrir(libro.id);
      return null;
    },
    cancelar: () => { if (!dejarEdicion()) return; if (esNuevo) cerrarPanel(); else abrir(l.id); },
    eliminar: async () => {
      clearTimeout(espera);
      const pos = estado.libros.findIndex((x) => x.id === l.id);
      estado.editando = false;
      const error = await guardar((ls) => ls.filter((x) => x.id !== l.id));
      if (error) { estado.editando = true; return error; }
      edicion = null;
      cerrarPanel();
      avisar(t('eliminado', l.titulo), {
        nombre: t('deshacer'),
        hacer: async () => { const e = await guardar((ls) => ls.toSpliced(Math.min(pos, ls.length), 0, l)); if (e) avisar(t(e)); },
      });
      return null;
    },
  });
  mostrarPanel(edicion.nodo);
  panel.scrollTop = 0;
  if (esNuevo) edicion.empezar();
}

function agregar(datos = {}) {
  if (estado.editando && !dejarEdicion()) return;
  estado.abierto = null;
  editar({ id: crypto.randomUUID(), titulo: '', ...datos, ...(datos.titulo ? completar(datos) : {}) }, true);
}

/* ---------- Teclado ---------- */

addEventListener('keydown', (e) => {
  if (!listo) { escena?.saltar(); return; }
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape' && e.target.closest?.('select')) return; // Escape cierra primero la lista, no lo que hay detrás
  if (e.key === 'Escape' && escena?.soltar()) return;
  if (e.key === 'Escape' && !panel.hidden) { if (estado.editando) edicion.cancelar(); else cerrarPanel(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); buscador.focus(); buscador.select(); return; }
  if (e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const flechas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (flechas && estado.abierto) { if (!e.target.closest('[role=radiogroup]')) pasarLibro(flechas[0] || -flechas[1]); } else if (flechas) escena?.desplazar(flechas[0] * 1.6, flechas[1] * 1.6);
  else if (e.key === '+' || e.key === '=') escena?.acercar(.8);
  else if (e.key === '-') escena?.acercar(1.25);
  else if (e.key === '0') escena?.inicio();
  else if (e.key === '/') { e.preventDefault(); buscador.focus(); }
});
// La rueda sobre la ficha la desplaza; no debe agrandar la página.
addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

/* ---------- Inicio ---------- */

async function iniciar() {
  document.body.classList.toggle('fluida', graficos() === 'fluida');
  const texto = h('p', { role: 'status' });
  const linea = h('i');
  const portada = h('div', { className: 'portada' }, h('h1', {}, __NOMBRE__), h('div', { className: 'avance' }, linea), texto);
  app.append(portada);
  document.body.append(avisos);
  const [error] = await Promise.all([
    api.leer().then(recibir, () => 'archivo'),
    document.fonts.load("700 40px 'Archivo Variable'"), document.fonts.load("450 40px 'Archivo Variable'"),
  ]);
  try {
    escena = crearEscena(document.getElementById('escena'), {
      graficos: graficos(),
      alElegir: (id, paso) => { if (paso) pasarLibro(paso); else if (!estado.editando && !estado.organizando) abrir(id); },
      alCerrar: () => { if (!estado.organizando) cerrarPanel(); },
      alSoltar: (id, destino) => reubicar(id, (ls) => moverLibro(ls, id, destino)),
      alMover: () => { ayuda.classList.add('vista'); },
      alPasar: (id, x, y) => {
        const l = id && estado.libros.find((b) => b.id === id);
        etiqueta.classList.toggle('visible', !!l);
        if (!l) return;
        etiqueta.replaceChildren(...[h('b', {}, l.titulo), l.autor && h('span', {}, l.autor), estado.propuesta && h('span', {}, t('ahoraEn', l.estante))].filter(Boolean));
        etiqueta.style.transform = `translate(${Math.min(x + 18, innerWidth - 330)}px, ${Math.min(y + 20, innerHeight - 90)}px)`;
      },
    });
    window.__escena = escena;
    await escena.cargar(estado.libros, (n, total) => { texto.textContent = t('cargando', n, total); linea.style.transform = `scaleX(${n / total})`; });
  } catch (e) {
    console.error(e);
    escena = null;
  }
  let detectado;
  if (escena && !graficosElegidos()) {
    texto.textContent = t('midiendo');
    ordenar(); // arma el librero para medir con él
    try { detectado = await detectarGraficos(); } catch (e) { console.error(e); }
  }
  listo = true;
  pintarBarra();
  app.append(barra, vacio, panel, muelle, controles, ayuda, etiqueta);
  document.body.classList.add('lista');
  ordenar();
  escena?.entrar();
  setTimeout(() => ayuda.classList.add('vista'), 9000);
  portada.classList.add('salida');
  setTimeout(() => portada.remove(), 700);
  if (error) avisar(t(error)); else if (detectado) avisar(detectado);
  if (!escena) { avisar(t('sinGPU')); abrirLista(() => visibles, abrir); }
  api.alCambiar(releer);
  addEventListener('focus', releer);
}
iniciar();
