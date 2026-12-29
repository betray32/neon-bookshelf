import '@fontsource-variable/archivo/wdth.css';
import './estilos.css';
import './clasico.css';
import { vestirApp } from './apariencia.js';
import { SECCIONES, accionDe, conTecla } from './atajos.js';
import { abrirMenu } from './menu.js';
import { anotar, comoEstaban, conMovimientos, leerMovimientos, recordarMovimientos } from './acomodo.js';
import { preguntar } from './preguntar.js';
import { h, segmento, ventanaDeArriba } from './dom.js';
import { crearEscena, NEONES, NIVELES } from './escena.js';
import { formulario, ficha } from './ficha.js';
import { icono } from './iconos.js';
import { ESTADOS, FUERA, motivoDe, AGRUPACIONES, agrupar, buscar, cambiarRepisa, fusionar, moverLibro, porAutor, semilla } from './inventario.js';
import { IDEAS, RECETAS, aplicarOrden, limpiarReceta, observar, proponer, resumir, tonoDe } from './organizar.js';
import { nombreIdea, nombreReceta, panelOrganizar } from './panel-organizar.js';
import logoUrl from './logo.svg';
import { buscadorDeLibros, completar } from './buscador.js';
import { abrirEstar } from './estar.js';
import { radio } from './radio.js';
import { radioFlotante } from './reproductor.js';
import { enlazar, abrirAjustes, abrirAtajos, abrirAutores, abrirClima, abrirDescubrir, abrirGastos, abrirJuegos, abrirLista, abrirMovidos, abrirNoticias } from './ventanas.js';
import { abrirCofre } from './cofre.js';
import { flechaArriba, volverArriba } from './arriba.js';
import { di, elegirIdioma, idiomaActual, idiomaInicial, lugarDe, t } from './textos.js';

const api = window.biblioteca;
const app = document.getElementById('app');
// Cada vista recuerda su agrupación. Las portadas no dependen del orden físico; los lomos lo siguen.
const VISTAS = { portadas: 'genero', lomos: 'estante' };
// Se guarda en este computador, no en la carpeta sincronizada: cada equipo usa el suyo.
const graficosElegidos = () => [localStorage.getItem('graficos')].find((n) => NIVELES.includes(n));
// Mientras no se conozca el equipo se usa lo más liviano.
const graficos = () => graficosElegidos() ?? 'fluida';
const mueble = () => (localStorage.getItem('mueble') === 'claro' ? 'claro' : 'neon');
function usarMueble(m) { localStorage.setItem('mueble', m); document.body.classList.toggle('con-claro', m === 'claro'); escena?.mueble(m); ordenar(); }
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
const estado = { libros: [], version: null, q: '', vista: vistaInicial, por: agrupacionDe(vistaInicial), abierto: null, editando: false, organizando: false, idea: null, propuesta: null, recorriendo: false, viendoReal: false };
// `estado.libros` es el librero físico. Lo que se mueve en la app va en `movimientos` y se dibuja encima.
let movimientos = leerMovimientos(), verReal = localStorage.getItem('ver-real') === 'si', escena = null, guardando = false, listo = false, visibles = [];

elegirIdioma(idiomaInicial());
document.title = __NOMBRE__;

/* ---------- Datos ---------- */

const enPantalla = () => (verReal || !movimientos.length ? estado.libros : conMovimientos(estado.libros, movimientos));
const visto = (id) => enPantalla().find((l) => l.id === id);
const fisico = (id) => estado.libros.find((l) => l.id === id);
function ponerMovimientos(ms) { movimientos = ms; recordarMovimientos(ms); }
function elegirReal(si) { verReal = si; localStorage.setItem('ver-real', si ? 'si' : 'no'); }

function recibir(r) {
  if (r.error) return r.error;
  estado.libros = r.libros;
  estado.version = r.version;
  if (movimientos.some((m) => !fisico(m.id))) ponerMovimientos(movimientos.filter((m) => fisico(m.id)));
  return null;
}

/** Aplica `cambio` sobre los libros actuales y guarda. Devuelve la clave del error, o null si resultó. */
async function guardar(cambio, callado = false) {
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
  if (!callado || error) refrescar();
  return error;
}

async function releer() {
  if (guardando || !listo) return;
  const antes = estado.version;
  const r = await api.leer();
  if (guardando || estado.version !== antes) return; // se guardó algo entretanto: esta lectura ya es vieja
  const error = recibir(r);
  if (error) avisar(t(error));
  else if (antes !== estado.version) refrescar();
}

/* ---------- Avisos ---------- */

const avisos = h('div', { className: 'avisos', role: 'status', popover: 'manual' });
function avisar(mensaje, accion) {
  const el = h('div', { className: 'toast' }, h('span', {}, mensaje),
    accion && h('button', { onclick: () => { el.remove(); accion.hacer(); } }, accion.nombre));
  if (avisos.matches(':popover-open')) avisos.hidePopover();
  avisos.replaceChildren(el);
  // Como popover queda sobre las ventanas; dentro de la de más arriba, además se puede tocar.
  const donde = ventanaDeArriba();
  if (avisos.parentElement !== donde) donde.append(avisos);
  avisos.showPopover();
  setTimeout(() => { el.remove(); if (!avisos.children.length && avisos.matches(':popover-open')) avisos.hidePopover(); }, accion ? 9000 : 4500);
}

/* ---------- Biblioteca ---------- */

const nombreGrupo = (clave, por) => {
  if (por === 'estado') return t(`estado_${clave}`);
  if (por === 'estrellas') return clave ? t('estrella', clave) : t('sinEstrellas');
  const motivo = motivoDe(clave);
  return motivo ? t(`fuera_${motivo}`) : clave || t(`sin_${por}`);
};

let enElBaul = []; // [{ clave, libros }], por motivo
const nombreEnBaul = (clave) => (motivoDe(clave) ? nombreGrupo(clave, 'estante') : di('Por decidir', 'Undecided'));
const detras = new Set(); // repisas que muestran su fila de atrás
function ordenar(vuelo = null, quedar = false) {
  // Al organizar se muestra siempre el librero, con la idea elegida o como está hoy.
  const { vista, por, q, libros } = estado.organizando ? { vista: 'lomos', por: 'estante', q: '', libros: (!estado.viendoReal && estado.propuesta?.libros) || estado.libros } : { ...estado, libros: enPantalla() };
  const colores = new Map(agrupar(estado.libros, por, idiomaActual()).map((g, i) => [g.clave, NEONES[i % NEONES.length]]));
  const buscando = !!q.trim(), hallados = buscar(libros, q);
  const comoEnCasa = vista === 'lomos' && por === 'estante' && !buscando;
  // Lo que no está en el librero va aparte, en un baúl. Sin repisas anotadas, o al buscar, no hay nada que separar.
  const conRepisas = !buscando && libros.some((l) => l.estante), sueltos = libros.filter((l) => !l.estante && !l.fuera).length <= 40;
  const enBaul = (l) => conRepisas && !l.estante && (!!l.fuera || sueltos), dentro = hallados.filter((l) => !enBaul(l));
  const aparte = agrupar(hallados.filter(enBaul), 'estante', idiomaActual());
  const repisas = agrupar(buscando || por === 'estante' ? dentro : porAutor(dentro, idiomaActual()), por, idiomaActual());
  const abierto = libros.find((l) => l.id === estado.abierto);
  if (abierto) detras[abierto.posicion === 'atras' ? 'add' : 'delete'](abierto.estante); // el libro abierto siempre está a la vista
  // Se ve una fila por repisa, como en casa; la pestaña trae la otra. Al organizar se ven las dos, la de atrás debajo.
  const grupos = !comoEnCasa ? repisas : !estado.organizando ? repisas.map((g) => {
    const [delante, atras] = [false, true].map((si) => g.libros.filter((l) => (l.posicion === 'atras') === si)), verAtras = !delante.length || (atras.length > 0 && detras.has(g.clave));
    return { ...g, atras: verAtras, libros: verAtras ? atras : delante, ocultos: verAtras ? delante : atras };
  }) : repisas.flatMap((g) => [false, true].map((atras) => ({ ...g, atras, libros: g.libros.filter((l) => (l.posicion === 'atras') === atras) }))).filter((g) => g.libros.length);
  visibles = grupos.flatMap((g) => (g.ocultos?.length && g.atras ? [...g.ocultos, ...g.libros] : [...g.libros, ...(g.ocultos ?? [])]));
  const enLibrero = visibles.length;
  enElBaul = aparte;
  visibles.push(...aparte.flatMap((g) => g.libros));
  escena?.ordenar(grupos.map((g) => ({ nombre: g.atras ? t('filaAtras', nombreGrupo(g.clave, por)) : nombreGrupo(g.clave, por), color: colores.get(g.clave), libros: g.libros, ocultos: g.ocultos, pestana: g.ocultos?.length ? { clave: g.clave, atras: g.atras, texto: g.atras ? di('Volver adelante', 'Back to front') : di(`${g.ocultos.length} detrás`, `${g.ocultos.length} behind`) } : null })), {
    // En casa el baúl está siempre, aunque vacío, para poder echarle libros.
    aparte: conRepisas && (aparte.length || comoEnCasa) ? { nombre: di('Fuera del librero', 'Off the shelf'), libros: aparte.flatMap((g) => g.libros) } : null,
    filaPropia: comoEnCasa && enLibrero / repisas.length >= 12, enfocar: buscando || visibles.length <= 40, conPilas: comoEnCasa, portadas: vista === 'portadas', fijo: estado.organizando, vuelo, quedar, marcados: estado.recorriendo ? new Set(mudanzas().keys()) : null,
  });
  pintarMovidos(comoEnCasa && !estado.organizando);
  ayuda.textContent = t(comoEnCasa && !estado.organizando ? 'ayudaRepisa' : 'ayuda');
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
    const l = visto(estado.abierto);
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
const arriba = h('button', { className: 'relieve arriba', hidden: true, onclick: () => { escena?.arriba(); barra.querySelector('[data-foco=vista-portadas]')?.focus({ preventScroll: true }); } });
const abreBaul = h('button', { type: 'button', className: 'relieve abre-baul', hidden: true, onclick: () => mirarBaul() });
const movidos = h('div', { className: 'movidos', role: 'status', hidden: true });
const recorrido = h('div', { className: 'recorrido', role: 'group', hidden: true });
const irAlBaul = (id, fuera) => reubicar(id, (ls) => cambiarRepisa(ls, id, '', fuera));
/** Abre el baúl a pantalla completa. Al elegir un libro se esconde y vuelve al cerrar la ficha. */
let volverAlBaul = false;
async function mirarBaul(caen = true) {
  if (document.querySelector('dialog[open]')) return;
  const origen = escena?.baul(true);
  etiqueta.classList.remove('visible');
  if (caen && !matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise((r) => setTimeout(r, 420)); // la tapa alcanza a levantarse
  abrirCofre({ grupos: enElBaul.map((g) => ({ clave: g.clave, nombre: nombreEnBaul(g.clave), libros: g.libros })), origen, caen,
    alElegir: (id) => { volverAlBaul = true; escena?.pausar(false); escena?.baul(false); abrir(id); },
    alAbrir: () => escena?.pausar(true), alCerrar: () => { escena?.pausar(false); escena?.baul(false); abreBaul.focus({ preventScroll: true }); } });
}
vestirApp();
const muelle = h('nav', { className: 'muelle' });
const controles = h('div', { className: 'controles' });
const buscador = h('input', { type: 'search', id: 'buscador', role: 'combobox', autocomplete: 'off', spellcheck: false, 'aria-controls': 'sugerencias', 'aria-expanded': 'false', 'aria-autocomplete': 'list' });
const sugerencias = h('ul', { id: 'sugerencias', role: 'listbox', hidden: true });
let marcada = -1, esperaBusqueda;

function pintarBarra() {
  arriba.replaceChildren(...flechaArriba());
  abreBaul.textContent = di('Abrir el baúl', 'Open the trunk');
  buscador.placeholder = t('buscar');
  buscador.setAttribute('aria-label', t('buscar'));
  sugerencias.setAttribute('aria-label', t('buscar'));
  barra.replaceChildren(
    h('div', { className: 'marca' }, h('img', { src: logoUrl, alt: '' }), h('div', {}, h('h1', {}, __NOMBRE__), contador)),
    h('div', { className: 'busqueda' }, icono('buscar'), buscador, sugerencias),
    segmento('vista', t('vista'), [...Object.keys(VISTAS), 'organizar'].map((v) => [v, [icono(v), t(`vista_${v}`)]]), estado.vista, cambiarVista),
    h('label', { className: 'orden' }, h('span', {}, t('agrupar')),
      h('select', { onchange: (e) => { estado.por = e.target.value; localStorage.setItem(`agrupar-${estado.vista}`, estado.por); ordenar(); } },
        AGRUPACIONES.map((a) => h('option', { value: a, selected: a === estado.por }, t(`grupo_${a}`))))),
    h('nav', {},
      h('div', { className: 'grupo' }, [['lista', () => abrirLista(enLista, abrir)], ['gastos', () => abrirGastos(estado.libros)], ['ajustes', ajustes]].map(([k, onclick]) =>
        h('button', { 'data-foco': k, 'aria-label': t(k), title: conTecla(k, t(k)), onclick: () => onclick() }, icono(k), h('span', {}, t(k))))),
      h('button', { className: 'primario', 'aria-label': t('agregar'), title: conTecla('agregar', t('agregar')), onclick: () => agregar() }, icono('agregar'), h('span', {}, t('agregar')))));
  muelle.setAttribute('aria-label', t('secciones'));
  muelle.replaceChildren(...SECCIONES.slice(0, -1).map((s) => h('button', { 'data-foco': s, title: conTecla(s, t(s)), onclick: () => seccion(s) }, icono(s), t(s))),
    h('button', { 'data-foco': 'radio', title: conTecla('radio', t('radio')), className: radio.encendida ? 'al-aire' : '', onclick: () => radioApp.abrir() }, icono('radio'), t('radio')));
  controles.replaceChildren(
    h('button', { title: conTecla('inicio', t('inicio')), onclick: () => escena?.inicio() }, t('inicio')),
    h('button', { className: 'icono', 'aria-label': t('menos'), title: t('menos'), onclick: () => escena?.acercar(1.25) }, icono('menos')),
    h('button', { className: 'icono', 'aria-label': t('mas'), title: t('mas'), onclick: () => escena?.acercar(.8) }, icono('agregar')));
}

// La radio sigue al salir de Estar: su control acompaña al librero y a las secciones.
const radioApp = radioFlotante((q) => api.buscarRadios(q));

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

/** La lista muestra las repisas del librero físico. */
const enLista = () => visibles.map((l) => fisico(l.id) ?? l);
/** Cambia algo de un libro desde una sección. Devuelve los libros al día, o null si no se pudo. */
async function cambiarLibro(id, parche) {
  const error = await guardar((ls) => ls.map((x) => (x.id === id ? { ...x, ...parche } : x)));
  if (error) avisar(t(error));
  return error ? null : estado.libros;
}
/** Mientras una sección está abierta, la estantería 3D descansa. */
function seccion(s, inicial) {
  const abrirAutor = (a) => seccion('autores', a);
  if (s === 'estar') { abrirEstar({ api, avisar, escena, obtener: () => estado.libros, cambiar: cambiarLibro, abrirLibro: abrir, abrirAutor, abrirClima: () => seccion('clima'), alCerrar: () => { radioApp.ubicar(); muelle.querySelector('[data-foco=estar]')?.focus(); } }); radioApp.ubicar(); return; }
  ({ noticias: abrirNoticias, clima: abrirClima, juegos: abrirJuegos, autores: abrirAutores, descubrir: abrirDescubrir })[s]({ seccion: s, inicial, api, avisar, libros: estado.libros, abrir, cambiar: cambiarLibro, abrirAutor, agregar, alCerrar: () => { if (!document.querySelector('dialog.descubrir[open]')) escena?.pausar(false); } });
  escena?.pausar(true);
}
function ajustes() {
  abrirAjustes({
    api, avisar, libros: () => estado.libros, niveles: NIVELES, graficos: graficos(), alCambiarGraficos: usarGraficos, mueble: mueble(), alCambiarMueble: usarMueble,
    alDetectarGraficos: async () => { avisar(t('midiendo')); avisar(await detectarGraficos().catch(() => null) ?? t('sinGPU')); },
    alCambiarIdioma: () => { pintarBarra(); radioApp.idioma(); refrescar(); },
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
function limpiarBusqueda() { clearTimeout(esperaBusqueda); buscador.value = estado.q = ''; sugerir(); ordenar(); }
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
  } else if (e.key === 'Enter' && n && !sugerencias.hidden) elegirSugerencia(sugerencias.libros[Math.max(0, marcada)]);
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

/** Cambia el orden físico y ofrece volver atrás. Solo después de que la persona dijo que ya movió los libros. Devuelve si resultó. */
async function reordenar(cambio, mensaje, alVolver) {
  const antes = estado.libros, error = await guardar(cambio);
  if (error) { avisar(t(error)); return false; }
  avisar(mensaje(), { nombre: t('deshacer'), hacer: async () => { const e = await guardar((ls) => comoEstaban(ls, antes)); if (e) { avisar(t(e)); return; } alVolver?.(); } });
  return true;
}
/** Mueve un libro solo en la app: el librero físico sigue igual hasta que se confirme. */
function reubicar(id, cambio) {
  const antes = movimientos, base = conMovimientos(estado.libros, movimientos), nuevos = cambio(base), { titulo } = fisico(id);
  if (nuevos === base) return;
  const seguir = () => { refrescar(); if (estado.abierto === id) escena?.elegir(visto(id)); }; // la vista lo sigue
  elegirReal(false);
  ponerMovimientos(anotar(estado.libros, movimientos, nuevos, id));
  seguir();
  const l = visto(id), dice = !movimientos.some((m) => m.id === id) ? di(`«${titulo}» volvió a su lugar real`, `“${titulo}” is back in its real place`)
    : l.estante && l.estante === fisico(id).estante ? di(`«${titulo}» cambió de lugar en ${l.estante}, solo en la app`, `“${titulo}” has a new spot on ${l.estante}, in the app only`)
    : l.estante ? di(`«${titulo}» va en ${l.estante}, solo en la app`, `“${titulo}” is on ${l.estante}, in the app only`) : di(`«${titulo}» va fuera del librero, solo en la app`, `“${titulo}” is off the shelf, in the app only`);
  avisar(dice, { nombre: t('deshacer'), hacer: () => { ponerMovimientos(antes); seguir(); } });
}
/** La persona dice que ya movió estos libros en su casa: recién ahí cambia el librero físico. */
async function yaMovidos(ids) {
  const suyos = movimientos.filter((m) => ids.includes(m.id)), quedan = movimientos.filter((m) => !ids.includes(m.id)), previos = movimientos, antes = estado.libros;
  if (!suyos.length) return;
  const error = await guardar((ls) => conMovimientos(ls, suyos), true);
  if (error) { avisar(t(error)); return; }
  ponerMovimientos(quedan); refrescar();
  avisar(suyos.length === 1 ? di(`Tu librero real ya tiene «${fisico(ids[0])?.titulo ?? ''}» en su nuevo lugar`, `Your real bookcase now has “${fisico(ids[0])?.titulo ?? ''}” in its new place`) : di(`Tu librero real ya tiene los ${suyos.length} cambios`, `Your real bookcase now has all ${suyos.length} changes`),
    { nombre: t('deshacer'), hacer: async () => { const e = await guardar((ls) => comoEstaban(ls, antes), true); if (e) { avisar(t(e)); return; } ponerMovimientos(previos); refrescar(); } });
}
function devolver(ids) {
  const antes = movimientos;
  ponerMovimientos(movimientos.filter((m) => !ids.includes(m.id))); refrescar();
  avisar(ids.length === 1 ? di(`«${fisico(ids[0])?.titulo ?? ''}» volvió a su lugar real`, `“${fisico(ids[0])?.titulo ?? ''}” is back in its real place`) : di('La app volvió a tu librero real', 'The app is back to your real bookcase'), { nombre: t('deshacer'), hacer: () => { ponerMovimientos(antes); refrescar(); } });
}
/** Dónde está un libro en casa, si en la app se ve en otra parte. */
const lugarReal = (id) => { const m = !verReal && movimientos.some((x) => x.id === id) && fisico(id); return m ? (m.posicion === 'atras' && m.estante ? t('filaAtras', m.estante) : lugarDe(m)) : null; };
function pintarMovidos(enCasa) {
  const n = movimientos.length;
  movidos.hidden = !n || !enCasa;
  if (movidos.hidden) return;
  const foco = movidos.contains(document.activeElement) && document.activeElement.dataset.foco;
  movidos.replaceChildren(h('p', {}, h('b', {}, di(`${n} ${n === 1 ? 'libro movido' : 'libros movidos'} solo en la app`, `${n} ${n === 1 ? 'book' : 'books'} moved in the app only`))),
    segmento('ver', di('Qué librero ver', 'Which bookcase to see'), [['real', di('Mi librero real', 'My real bookcase')], ['app', di('Con mis cambios', 'With my changes')]], verReal ? 'real' : 'app', (v) => { elegirReal(v === 'real'); ordenar(null, true); }),
    h('button', { 'data-foco': 'revisar', onclick: revisarMovidos }, di('Revisar', 'Review')));
  if (foco) movidos.querySelector(`[data-foco="${foco}"]`)?.focus({ preventScroll: true });
}
function revisarMovidos() {
  abrirMovidos(() => { const app = conMovimientos(estado.libros, movimientos); return movimientos.map((m) => ({ real: fisico(m.id), app: app.find((l) => l.id === m.id) })); }, {
    confirmar: yaMovidos, devolver,
    confirmarTodos: async () => {
      const n = movimientos.length;
      if (n > 1 && !await preguntar({ clase: 'p-fila', pierde: true, libros: movimientos.slice(0, 7).map((m) => fisico(m.id)), titulo: di(`¿Ya moviste los ${n} libros de verdad?`, `Have you really moved all ${n} books?`), texto: di('Tu librero real pasa a ser el que ves en la app.', 'Your real bookcase becomes the one you see in the app.'), si: di('Sí, ya los moví', 'Yes, I moved them'), no: di('Todavía no', 'Not yet') })) return;
      await yaMovidos(movimientos.map((m) => m.id));
    },
  });
}

/* ---------- Organizar ---------- */

async function organizar() {
  if (estado.editando && !await dejarEdicion()) return;
  Object.assign(estado, { organizando: true, idea: null, abierto: null });
  pintarOrganizar();
  escena?.planoGeneral(true);
}
/** Al abrir un libro o agregar uno, la vista previa del orden se cierra: el panel pasa a ser del libro. */
function dejarOrganizar() {
  if (!estado.organizando) return;
  terminarRecorrido();
  Object.assign(estado, { organizando: false, propuesta: null, idea: null });
  ordenar();
  escena?.planoGeneral(false);
}
/** El orden propio se guarda antes de aplicar una idea, para poder volver a él aunque se prueben varias. */
const huella = (ls) => String(semilla(JSON.stringify(ls.map((l) => [l.id, l.estante, l.posicion]))));
const miOrden = () => { try { return JSON.parse(localStorage.getItem('mi-orden')); } catch { return null; } };
function guardarMiOrden(orden) {
  const previo = miOrden();
  const lugares = previo?.aplicado === huella(estado.libros) ? previo.lugares : estado.libros.map((l) => [l.id, l.estante, l.posicion]);
  return () => localStorage.setItem('mi-orden', JSON.stringify({ lugares, aplicado: huella(orden) }));
}
/** Dos preguntas antes de guardar: si el librero real ya cambió, y si se reemplaza el orden actual. En ambas, lo seguro es no tocar nada. */
async function confirmarOrden(propuesta, idea) {
  const fila = (ls) => ls.filter((l) => l.estante && !l.fuera && l.posicion !== 'atras').slice(0, 7).map((l) => ({ ...l, portada: '' })), nombre = nombreIdea(idea, receta), n = propuesta.movidos;
  if (!await preguntar({
    clase: 'p-fila', paso: [1, 2], libros: fila(propuesta.libros), titulo: di('¿Ya moviste los libros de verdad?', 'Have you moved the real books?'),
    texto: di(`«${nombre}» es una simulación. ${n ? `Para que sea cierta, ${n === 1 ? '1 libro tiene' : `${n} libros tienen`} que cambiar de repisa en tu librero.` : 'Cambia el orden dentro de cada repisa.'}`, `“${nombre}” is a simulation. ${n ? `To make it real, ${n === 1 ? '1 book has' : `${n} books have`} to change shelves in your bookcase.` : 'It changes the order within each shelf.'}`),
    si: di('Sí, ya los moví', 'Yes, I moved them'), no: di('No, sigue igual', 'No, it is the same'),
  })) return false;
  return preguntar({
    clase: 'p-fila p-cambio', paso: [2, 2], pierde: true, libros: fila(estado.libros), despues: fila(propuesta.libros), titulo: di('¿Seguro que tu librero quedó así?', 'Sure your bookcase looks like this now?'),
    texto: idea === 'mio' ? di('Tu orden anterior vuelve a ser el de tu librero.', 'Your previous order becomes your bookcase again.') : di(`«${nombre}» pasa a ser tu orden. El que tienes ahora queda guardado, por si quieres volver.`, `“${nombre}” becomes your order. The one you have now is kept in case you want it back.`),
    si: di('Sí, quedó así', 'Yes, it looks like this'), no: di('Mejor dejarlo como estaba', 'Leave it as it was'),
  });
}
/* Recorrer: la simulación a tamaño normal, para mirarla repisa por repisa. El orden real no cambia. */
/** Libros que cambian de repisa en la simulación elegida: id → a cuál van. */
const mudanzas = () => new Map((estado.propuesta?.libros ?? []).filter((l) => l.estante !== fisico(l.id)?.estante).map((l) => [l.id, l.estante]));
function recorrer() {
  if (!estado.propuesta) return;
  Object.assign(estado, { recorriendo: true, viendoReal: false });
  panel.hidden = true;
  document.body.classList.remove('con-panel');
  document.body.classList.add('recorriendo');
  escena?.panel(0);
  ordenar();
  escena?.planoGeneral(false);
  pintarRecorrido();
  recorrido.querySelector('[data-foco=ver-simulacion]').focus({ preventScroll: true });
}
function terminarRecorrido() {
  Object.assign(estado, { recorriendo: false, viendoReal: false });
  document.body.classList.remove('recorriendo');
  recorrido.hidden = true;
}
/** Vuelve al panel de Organizar con la misma simulación elegida. */
function volverAOrganizar() {
  if (estado.abierto) { estado.abierto = null; escena?.cerrar(); }
  terminarRecorrido();
  pintarOrganizar();
  escena?.planoGeneral(true);
  const boton = panel.querySelector(`[data-foco="idea-${estado.idea}"]`);
  boton?.focus({ preventScroll: true });
  (panel.querySelector('.tintas') ?? boton)?.scrollIntoView({ block: 'nearest' });
}
function pintarRecorrido() {
  const foco = recorrido.contains(document.activeElement) && document.activeElement.dataset.foco, n = estado.propuesta.movidos;
  recorrido.hidden = false;
  recorrido.setAttribute('aria-label', di('Recorrer la simulación', 'Walk through the simulation'));
  recorrido.replaceChildren(
    h('button', { 'data-foco': 'volver-organizar', title: 'Esc', onclick: volverAOrganizar }, icono('volver'), t('vista_organizar')),
    h('select', { 'data-foco': 'otra-idea', 'aria-label': t('simulaciones'), onchange: (e) => { Object.assign(estado, { idea: e.target.value, viendoReal: false }); pintarOrganizar(); } },
      ideasDeHoy().map(({ id }) => h('option', { value: id, selected: id === estado.idea }, t(`idea_${id}`)))),
    estado.idea === 'color' && h('select', { 'data-foco': 'otra-receta', 'aria-label': di('Orden de los colores', 'Color order'), onchange: (e) => cambiarReceta({ ...receta, id: e.target.value }) },
      Object.keys(RECETAS).map((id) => h('option', { value: id, selected: id === receta.id }, nombreReceta(id)))),
    segmento('ver', di('Qué librero ver', 'Which bookcase to see'), [['real', di('Mi librero real', 'My real bookcase')], ['simulacion', di('Simulación', 'Simulation')]], estado.viendoReal ? 'real' : 'simulacion', (v) => { estado.viendoReal = v === 'real'; ordenar(null, true); pintarRecorrido(); }),
    h('p', { role: 'status', className: n ? 'con-cinta' : '' }, t('cambian', n)),
    h('button', { className: 'icono', 'data-foco': 'salir-recorrido', 'aria-label': di('Salir de Organizar', 'Leave Organize'), title: di('Salir de Organizar', 'Leave Organize'), onclick: salirDeOrganizar }, icono('cerrar')));
  if (foco) recorrido.querySelector(`[data-foco="${foco}"]`)?.focus({ preventScroll: true });
}
function salirDeOrganizar() {
  if (estado.abierto) { estado.abierto = null; panel.hidden = true; document.body.classList.remove('con-panel'); escena?.cerrar(); }
  dejarOrganizar();
}
/** Dónde queda un libro en la simulación y dónde está en casa, en una frase. */
function lugarSimulado(id) {
  const va = mudanzas().get(id), casa = lugarDe(fisico(id));
  if (va === undefined) return di('No cambia de repisa', 'Stays on its shelf');
  return estado.viendoReal ? di(`En la simulación va en ${va}`, `In the simulation it goes on ${va}`) : t('ahoraEn', casa);
}
/** Orden de colores elegido; se recuerda en este computador. */
let receta = limpiarReceta((() => { try { return JSON.parse(localStorage.getItem('colores')); } catch { return null; } })());
function cambiarReceta(nueva, retoque = false) {
  receta = limpiarReceta(nueva);
  localStorage.setItem('colores', JSON.stringify(receta));
  estado.viendoReal = false;
  pintarOrganizar(!retoque && !estado.recorriendo); // al retocar el orden propio, los libros se deslizan sin volar
  if (retoque && !estado.recorriendo) escena?.planoGeneral(true);
}
function ideasDeHoy() {
  const mio = miOrden();
  const ideas = IDEAS.map((id) => ({ id, p: proponer(estado.libros, id, idiomaActual(), receta) })).filter(({ id, p }) => p && !(id === 'reunir' && !p.movidos));
  if (mio) {
    const orden = aplicarOrden(estado.libros, mio.lugares.map(([id, estante, posicion]) => ({ id, estante, posicion })));
    if (huella(orden) !== huella(estado.libros)) ideas.unshift({ id: 'mio', p: resumir(estado.libros, orden, null, idiomaActual()) });
  }
  return ideas;
}
function pintarOrganizar(vuelo) {
  const ideas = ideasDeHoy();
  estado.propuesta = ideas.find((i) => i.id === estado.idea)?.p ?? null;
  if (estado.recorriendo && estado.propuesta) {
    ordenar(null, true);
    pintarRecorrido();
    const l = estado.abierto && !estado.editando && fisico(estado.abierto);
    if (l) pintarFicha(l);
    return;
  }
  if (estado.recorriendo) { terminarRecorrido(); escena?.planoGeneral(true); } // la idea dejó de existir
  mostrarPanel(panelOrganizar({
    ideas: ideas.map(({ id, p }) => ({ id, movidos: p.movidos })), idea: estado.idea, propuesta: estado.propuesta, notas: observar(estado.libros, idiomaActual()),
    elegir: (idea) => { estado.idea = idea; pintarOrganizar(true); },
    aplicar: async () => {
      // Probar ideas nunca guarda; solo se guarda al confirmar que el librero real ya cambió.
      const { propuesta } = estado;
      if (!await confirmarOrden(propuesta, estado.idea)) return;
      if (estado.propuesta !== propuesta) return; // cambió mientras se preguntaba
      const orden = propuesta.libros, esMio = estado.idea === 'mio', recordar = guardarMiOrden(orden), previos = movimientos;
      estado.idea = null;
      if (await reordenar((ls) => aplicarOrden(ls, orden), () => t(esMio ? 'ordenRecuperado' : 'ordenAplicado'), () => { ponerMovimientos(previos); refrescar(); })) {
        if (previos.length) ponerMovimientos([]); // el orden recién confirmado reemplaza lo que estaba a prueba
        if (esMio) localStorage.removeItem('mi-orden'); else recordar();
        pintarOrganizar();
      }
    },
    colores: { receta, cambiar: cambiarReceta, cuantos: Object.fromEntries([...Map.groupBy(estado.libros.filter((l) => l.posicion !== 'atras' && !l.fuera), tonoDe)].map(([x, ls]) => [x, ls.length])) },
    recorrer, cerrar: cerrarPanel,
  }));
  ordenar(vuelo ? { figura: estado.idea, temaDe: estado.propuesta?.temaDe } : null);
  if (vuelo) { escena?.planoGeneral(true); (estado.idea === 'color' && panel.querySelector('.tintas') || panel.querySelector(`[data-foco="idea-${estado.idea}"]`))?.scrollIntoView({ block: 'nearest' }); }
}

function pintarFicha(l) {
  mostrarPanel(ficha(l, {
    libros: estado.libros, abrir, abrirAutor: (a) => seccion('autores', a), abrirEnlace: enlazar(api, avisar),
    simulado: estado.recorriendo && (mudanzas().has(l.id) ? di(`Ahí va en ${mudanzas().get(l.id)}; hoy está en ${lugarDe(l)}`, `It goes on ${mudanzas().get(l.id)} there; today it is on ${lugarDe(l)}`) : lugarSimulado(l.id)), lugarReal: !estado.recorriendo && lugarReal(l.id), yaLoMovi: () => yaMovidos([l.id]), devolver: () => devolver([l.id]),
    cambiarPosicion: (posicion) => reubicar(l.id, (ls) => ls.map((x) => (x.id === l.id ? { ...x, posicion } : x))),
    cambiar: async (parche, callado) => {
      const error = await guardar((ls) => ls.map((x) => (x.id === l.id ? { ...x, ...parche } : x)), callado);
      if (error) avisar(t(error));
    },
    repisas: agrupar(estado.libros.filter((x) => x.estante), 'estante', idiomaActual()).map((g) => g.clave),
    cambiarRepisa: (estante, fuera) => reubicar(l.id, (ls) => cambiarRepisa(ls, l.id, estante, fuera)),
    editar: () => editar(estado.libros.find((x) => x.id === l.id) ?? l), cerrar: cerrarPanel, mover: pasarLibro,
  }));
}

async function abrir(id) {
  if (estado.editando && !await dejarEdicion()) return;
  const l = estado.recorriendo ? fisico(id) : visto(id);
  if (!l) return;
  if (!estado.recorriendo) dejarOrganizar(); // recorriendo, la ficha se abre sin perder la simulación
  estado.abierto = id;
  if (!estado.recorriendo && detras.has(l.estante) !== (l.posicion === 'atras')) ordenar(null, true); // su repisa se abre sola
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

async function cerrarPanel() {
  if (estado.editando && !await dejarEdicion()) return;
  if (estado.recorriendo) { estado.abierto = null; panel.hidden = true; document.body.classList.remove('con-panel'); escena?.cerrar(); return; }
  const organizaba = estado.organizando;
  Object.assign(estado, { abierto: null, organizando: false, propuesta: null, idea: null });
  panel.hidden = true;
  document.body.classList.remove('con-panel');
  escena?.cerrar();
  if (organizaba) { ordenar(); escena?.planoGeneral(false); }
  else if (volverAlBaul && enElBaul.length) mirarBaul(false);
  volverAlBaul = false;
}

let edicion = null;
async function dejarEdicion() {
  const esta = edicion, cambios = esta.cambios();
  if (cambios.length) {
    const lista = new Intl.ListFormat(idiomaActual()).format(cambios.map((c) => c.toLocaleLowerCase(idiomaActual())));
    const sigue = !await preguntar({
      pierde: true, clase: 'p-cae', libros: [esta.libro()], titulo: t('salir'), si: di('Descartar cambios', 'Discard changes'), no: di('Seguir editando', 'Keep editing'),
      texto: esta.esNuevo ? di('Este libro todavía no está en tu biblioteca.', 'This book isn’t in your library yet.') : cambios.length > 4 ? di(`Cambiaste ${cambios.length} datos y se perderían.`, `You changed ${cambios.length} details and they would be lost.`) : di(`Se perdería lo que cambiaste en: ${lista}.`, `You would lose what you changed in: ${lista}.`),
    });
    if (sigue || edicion !== esta) return false;
  }
  estado.editando = false;
  edicion = null;
  escena?.sincronizar(estado.libros);
  return true;
}

function editar(l, esNuevo = false) {
  estado.editando = true;
  let espera;
  const buscador = esNuevo && buscadorDeLibros({ api, avisar, libros: estado.libros, elegir: (d) => edicion?.rellenar(d), aMano: () => edicion?.aMano() });
  edicion = formulario(l, {
    buscador, esNuevo, libros: estado.libros, api, guardarPortada: api.guardarPortada,
    previsualizar: (borrador) => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        if (!estado.editando || !escena) return;
        const otros = estado.libros.filter((x) => x.id !== l.id);
        escena.sincronizar([...otros, borrador]);
        escena.elegir(borrador);
      }, 160);
    },
    guardar: async (libro, otro) => {
      clearTimeout(espera);
      // Editar los datos no mueve el librero físico sin preguntar.
      const lugar = (x) => [x.estante ?? '', x.posicion ?? '', x.fuera ?? ''].join('\n'), cambia = !esNuevo && fisico(l.id) && lugar(libro) !== lugar(l);
      const { estante, posicion, fuera } = libro;
      const deVerdad = !cambia || await preguntar({ clase: 'p-cae', pierde: true, libros: [libro], titulo: di('¿Ya lo moviste de verdad?', 'Have you really moved it?'), texto: di(`Le cambiaste el lugar a «${libro.titulo}». Si todavía no lo mueves en tu librero, el cambio queda solo en la app.`, `You changed where “${libro.titulo}” goes. If you have not moved it in your bookcase yet, the change stays in the app only.`), si: di('Sí, ya lo moví', 'Yes, I moved it'), no: di('No, solo en la app', 'No, in the app only') });
      if (!deVerdad) libro = { ...libro, estante: l.estante, posicion: l.posicion, fuera: l.fuera };
      // Se sigue editando hasta que quede guardado: si falla, no se pierde lo escrito.
      const error = await guardar((ls) => (ls.some((x) => x.id === libro.id) ? ls.map((x) => (x.id === libro.id ? fusionar(x, l, libro) : x)) : [...ls, libro]));
      if (error) return error;
      estado.editando = false;
      edicion = null;
      if (cambia && deVerdad) ponerMovimientos(movimientos.filter((m) => m.id !== l.id));
      refrescar();
      avisar(t('guardado', libro.titulo));
      if (!deVerdad) reubicar(l.id, (ls) => (estante === l.estante ? ls : cambiarRepisa(ls, l.id, estante, fuera)).map((x) => (x.id === l.id ? { ...x, posicion, fuera } : x)));
      // Al agregar varios seguidos se recuerda dónde van.
      if (esNuevo) { limpiarBusqueda(); if (otro) agregar({ estante: libro.estante, posicion: libro.posicion, fuera: libro.fuera }); else cerrarPanel(); } else abrir(libro.id);
      return null;
    },
    cancelar: async () => { if (!await dejarEdicion()) return; if (esNuevo) cerrarPanel(); else abrir(l.id); },
    eliminar: async () => {
      clearTimeout(espera);
      let pos = 0, quitado = l;
      const error = await guardar((ls) => { pos = Math.max(0, ls.findIndex((x) => x.id === l.id)); quitado = ls[pos]?.id === l.id ? ls[pos] : l; return ls.filter((x) => x.id !== l.id); });
      if (error) return error;
      estado.editando = false;
      edicion = null;
      estado.abierto = null;
      refrescar();
      cerrarPanel();
      avisar(t('eliminado', l.titulo), {
        nombre: t('deshacer'),
        hacer: async () => { const e = await guardar((ls) => ls.toSpliced(Math.min(pos, ls.length), 0, quitado)); if (e) avisar(t(e)); },
      });
      return null;
    },
  });
  mostrarPanel(edicion.nodo);
  panel.scrollTop = 0;
  if (esNuevo) edicion.empezar();
}

async function agregar(datos = {}) {
  if (estado.editando && !await dejarEdicion()) return;
  dejarOrganizar();
  estado.abierto = null;
  editar({ id: crypto.randomUUID(), titulo: '', ...datos, ...(datos.titulo ? completar(datos) : {}) }, true);
}

/* ---------- Acciones: las comparten los atajos y el menú del botón derecho ---------- */

const irABuscar = () => { if (estado.recorriendo) salirDeOrganizar(); if (!panel.hidden) cerrarPanel(); buscador.focus(); buscador.select(); };
const ACCIONES = {
  agregar: () => agregar(), buscar: irABuscar, lista: () => abrirLista(enLista, abrir), gastos: () => abrirGastos(estado.libros), ajustes, atajos: () => abrirAtajos(),
  baul: () => mirarBaul(), musica: () => radio.alternar(), inicio: () => escena?.inicio(), acercar: () => escena?.acercar(.8), alejar: () => escena?.acercar(1.25),
  portadas: () => verComo('portadas'), lomos: () => verComo('lomos'), organizar: () => { if (estado.recorriendo) volverAOrganizar(); else if (!estado.organizando) organizar(); },
  editar: () => editar(estado.libros.find((l) => l.id === estado.abierto)), autor: () => verAutor(estado.libros.find((l) => l.id === estado.abierto)),
  radio: () => radioApp.abrir(), ...Object.fromEntries(SECCIONES.slice(0, -1).map((s) => [s, () => seccion(s)])),
};
const verAutor = (l) => { if (l?.autor) seccion('autores', l.autor); };
function verComo(vista) { if (estado.recorriendo) salirDeOrganizar(); if (estado.organizando) cerrarPanel(); cambiarVista(vista); }
function agruparPor(por) { estado.por = por; localStorage.setItem(`agrupar-${estado.vista}`, por); pintarBarra(); ordenar(); }
/** Cambia un dato desde el menú y ofrece volver atrás. */
async function marcar(l, parche, dice) {
  const antes = Object.fromEntries(Object.keys(parche).map((k) => [k, l[k]]));
  if (await cambiarLibro(l.id, parche)) avisar(`${l.titulo}: ${dice}`, { nombre: t('deshacer'), hacer: () => cambiarLibro(l.id, antes) });
}

/* ---------- Botón derecho ---------- */

function menuDeLibro(l) {
  const abierto = estado.abierto === l.id, repisas = agrupar(estado.libros.filter((x) => x.estante), 'estante', idiomaActual()).map((g) => g.clave);
  const ir = (estante, fuera) => () => reubicar(l.id, (ls) => cambiarRepisa(ls, l.id, estante, fuera));
  const real = lugarReal(l.id);
  return { titulo: l.titulo, detalle: [l.autor, real ? di(`en casa: ${real}`, `at home: ${real}`) : lugarDe(l)].filter(Boolean).join(', '), items: [
    real && { texto: di('Ya lo moví de verdad', 'I really moved it'), icono: 'mueble', hacer: () => yaMovidos([l.id]) },
    real && { texto: di('Devolver a su lugar real', 'Back to its real place'), icono: 'volver', hacer: () => devolver([l.id]) },
    real && '-',
    abierto ? { texto: di('Cerrar la ficha', 'Close details'), icono: 'cerrar', tecla: 'Esc', hacer: cerrarPanel } : { texto: di('Ver la ficha', 'See details'), icono: 'ficha', hacer: () => abrir(l.id) },
    { texto: di('Editar', 'Edit'), icono: 'editar', tecla: abierto && 'E', hacer: async () => { if (!abierto) await abrir(l.id); if (estado.abierto === l.id) editar(estado.libros.find((x) => x.id === l.id)); } },
    '-',
    { texto: t('estado'), icono: 'estado', sub: [...ESTADOS.slice(1), ''].map((e) => ({ texto: t(`estado_${e}`), elegido: (l.estado ?? '') === e, hacer: () => marcar(l, { estado: e }, t(`estado_${e}`)) })) },
    { texto: di('Estrellas', 'Stars'), icono: 'estrella', sub: [5, 4, 3, 2, 1, 0].map((n) => { const dice = n ? t('estrella', n) : t('sinEstrellas'); return { texto: dice, elegido: (l.estrellas || 0) === n, hacer: () => marcar(l, { estrellas: n }, dice) }; }) },
    repisas.length > 0 && { texto: di('Mover a', 'Move to'), icono: 'organizar', sub: repisas.map((r) => ({ texto: r, elegido: l.estante === r, hacer: l.estante === r ? null : ir(r) })) },
    { texto: di('Sacar del librero', 'Take off the shelf'), icono: 'baul', sub: FUERA.map((f) => ({ texto: f ? t(`fuera_${f}`) : di('Por decidir', 'Undecided'), elegido: !l.estante && (l.fuera ?? '') === f, hacer: !l.estante && (l.fuera ?? '') === f ? null : ir('', f) })) },
    '-',
    l.autor && { texto: di('Ver al autor', 'See the author'), icono: 'autores', tecla: abierto && 'A', hacer: () => verAutor(l) },
    l.autor && { texto: di('Todos sus libros', 'All their books'), icono: 'buscar', hacer: async () => { if (!panel.hidden) await cerrarPanel(); buscador.value = estado.q = l.autor; ordenar(); escena?.inicio(); } },
  ] };
}
function menuGeneral({ clave, baul }) {
  const deAtras = clave != null && detras.has(clave);
  return { nombre: di('Opciones del librero', 'Bookcase options'), items: [
    clave != null && { texto: deAtras ? di('Volver a la fila de adelante', 'Back to the front row') : di('Ver los de atrás', 'See the ones behind'), icono: 'lomos', hacer: () => { if (!detras.delete(clave)) detras.add(clave); ordenar(null, true); } },
    baul && { texto: di('Abrir el baúl', 'Open the trunk'), icono: 'baul', tecla: 'B', hacer: ACCIONES.baul },
    (clave != null || baul) && '-',
    { texto: t('agregar'), icono: 'agregar', tecla: 'N', hacer: ACCIONES.agregar },
    { texto: di('Buscar', 'Search'), icono: 'buscar', tecla: '/', hacer: ACCIONES.buscar },
    '-',
    { texto: di('Ver como', 'View as'), icono: estado.organizando ? 'organizar' : estado.vista, sub: [...Object.keys(VISTAS), 'organizar'].map((v, i) => ({ texto: t(`vista_${v}`), tecla: String(i + 1), elegido: estado.organizando ? v === 'organizar' : v === estado.vista, hacer: ACCIONES[v] })) },
    !estado.organizando && { texto: t('agrupar'), icono: 'portadas', sub: AGRUPACIONES.map((a) => ({ texto: t(`grupo_${a}`), elegido: a === estado.por, hacer: () => agruparPor(a) })) },
    { texto: di('Ir a', 'Go to'), icono: 'descubrir', sub: [...SECCIONES.map((s, i) => ({ texto: t(s), icono: s, tecla: `Alt ${i + 1}`, hacer: ACCIONES[s] })), '-', { texto: t('lista'), icono: 'lista', tecla: 'L', hacer: ACCIONES.lista }, { texto: t('gastos'), icono: 'gastos', tecla: 'G', hacer: ACCIONES.gastos }, !baul && { texto: di('El baúl', 'The trunk'), icono: 'baul', tecla: 'B', hacer: ACCIONES.baul }] },
    { texto: t('inicio'), icono: 'mueble', tecla: '0', hacer: ACCIONES.inicio },
    '-',
    { texto: radio.encendida ? di('Pausar la radio', 'Pause the radio') : di('Encender la radio', 'Play the radio'), icono: 'radio', tecla: 'P', hacer: ACCIONES.musica },
    { texto: t('ajustes'), icono: 'ajustes', tecla: ',', hacer: ACCIONES.ajustes },
    { texto: di('Atajos de teclado', 'Keyboard shortcuts'), icono: 'teclado', tecla: '?', hacer: ACCIONES.atajos },
  ] };
}
/** Sobre un campo de texto: cortar, copiar y pegar. */
function menuDeTexto(campo) {
  const hay = campo.selectionStart !== campo.selectionEnd, editar = (accion) => () => { campo.focus({ preventScroll: true }); api.editarTexto?.(accion); };
  return { nombre: di('Editar texto', 'Edit text'), items: [
    { texto: di('Cortar', 'Cut'), tecla: 'Ctrl X', inactivo: !hay || campo.readOnly, hacer: editar('cut') }, { texto: di('Copiar', 'Copy'), tecla: 'Ctrl C', inactivo: !hay, hacer: editar('copy') },
    { texto: di('Pegar', 'Paste'), tecla: 'Ctrl V', inactivo: campo.readOnly, hacer: editar('paste') }, '-', { texto: di('Seleccionar todo', 'Select all'), tecla: 'Ctrl A', inactivo: !campo.value, hacer: editar('selectAll') },
  ] };
}
addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (!listo) return;
  // Con la tecla Menú no hay puntero: el menú sale junto a lo que tiene el foco.
  const r = e.button === 2 ? null : e.target.getBoundingClientRect?.(), x = r ? r.left + Math.min(24, r.width / 2) : e.clientX, y = r ? r.top + Math.min(24, r.height / 2) : e.clientY;
  etiqueta.classList.remove('visible');
  const campo = e.target.closest?.('textarea, input:not([type=color], [type=range], [type=checkbox], [type=date], [type=number])');
  if (campo) { campo.focus({ preventScroll: true }); ocultarSugerencias(); abrirMenu(x, y, menuDeTexto(campo)); return; }
  if (document.querySelector('dialog[open]') || escena?.soltar()) return;
  if (estado.editando) { abrirMenu(x, y, { nombre: di('Opciones del formulario', 'Form options'), items: [{ texto: di('Cerrar sin guardar', 'Close without saving'), icono: 'cerrar', tecla: 'Esc', hacer: () => edicion?.cancelar() }] }); return; }
  const enEscena = !!e.target.closest?.('#escena'), que = enEscena && escena ? escena.que(x, y) : {};
  const l = !estado.organizando && enPantalla().find((b) => b.id === (estado.abierto && (enEscena || e.target.closest?.('.panel')) ? estado.abierto : que.id));
  const mirado = estado.recorriendo && fisico(estado.abierto ?? que.id);
  if (mirado) { abrirMenu(x, y, { titulo: mirado.titulo, detalle: [mirado.autor, lugarSimulado(mirado.id)].filter(Boolean).join(', '), items: [estado.abierto ? { texto: di('Cerrar la ficha', 'Close details'), icono: 'cerrar', tecla: 'Esc', hacer: cerrarPanel } : { texto: di('Ver la ficha', 'See details'), icono: 'ficha', hacer: () => abrir(mirado.id) }] }); return; }
  abrirMenu(x, y, l ? menuDeLibro(l) : menuGeneral(que));
});

/* ---------- Teclado ---------- */

addEventListener('keydown', (e) => {
  if (!listo) { escena?.saltar(); return; }
  if (document.querySelector('dialog[open], .m-lista:popover-open, .menu-capa')) return;
  if (e.key === 'Escape' && e.target.closest?.('select')) return; // Escape cierra primero la lista, no lo que hay detrás
  if (e.key === 'Escape' && escena?.soltar()) return;
  if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); if (estado.editando) edicion.cancelar(); else cerrarPanel(); return; }
  if (e.key === 'Escape' && estado.recorriendo) { e.preventDefault(); volverAOrganizar(); return; }
  const enCampo = e.target.closest?.('input, textarea, select');
  const conCtrl = e.ctrlKey || e.metaKey, accion = !estado.editando && accionDe(e, !!estado.abierto);
  if (enCampo ? !(conCtrl && accion) : conCtrl && !accion) return;
  if (accion && (!e.repeat || ['acercar', 'alejar'].includes(accion))) { e.preventDefault(); ACCIONES[accion](); return; }
  if (e.altKey) return;
  const flechas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (flechas && estado.abierto) { if (!e.target.closest('[role=radiogroup]')) pasarLibro(flechas[0] || -flechas[1]); } else if (flechas) escena?.desplazar(flechas[0] * 1.6, flechas[1] * 1.6);
});
// La rueda sobre la ficha la desplaza; no debe agrandar la página.
addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

/* ---------- Inicio ---------- */

async function iniciar() {
  document.body.classList.toggle('fluida', graficos() === 'fluida');
  document.body.classList.toggle('con-claro', mueble() === 'claro');
  volverArriba();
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
      graficos: graficos(), mueble: mueble(), alBajar: (si) => { arriba.hidden = !si; }, alAbrirBaul: () => { if (!estado.editando && !estado.organizando) mirarBaul(); },
      alBaul: (si) => { abreBaul.hidden = !si; ayuda.classList.toggle('con-baul', si); },
      alSobreBaul: (si, x, y) => { etiqueta.classList.toggle('visible', !!si); if (!si) return; etiqueta.replaceChildren(h('b', {}, di('Fuera del librero', 'Off the shelf')), ...(enElBaul.length ? enElBaul.map((g) => h('span', {}, `${nombreEnBaul(g.clave)}: ${g.libros.length}`)) : [h('span', {}, di('Está vacío. Arrastra un libro hasta aquí.', 'It is empty. Drag a book here.'))])); etiqueta.style.transform = `translate(${Math.min(x + 18, innerWidth - 330)}px, ${Math.min(y + 20, innerHeight - 60 - 24 * (enElBaul.length + 2))}px)`; },
      alElegir: (id, paso) => { if (paso) pasarLibro(paso); else if (!estado.editando && (!estado.organizando || estado.recorriendo)) abrir(id); },
      alCerrar: cerrarPanel, ocupado: () => !panel.hidden,
      alSoltar: (id, destino) => destino.baul ? irAlBaul(id) : reubicar(id, (ls) => moverLibro(ls, id, destino)),
      alVoltear: (clave) => { if (!detras.delete(clave)) detras.add(clave); ordenar(null, true); },
      alMover: () => { ayuda.classList.add('vista'); },
      alPasar: (id, x, y) => {
        const l = id && estado.libros.find((b) => b.id === id);
        etiqueta.classList.toggle('visible', !!l);
        if (!l) return;
        etiqueta.replaceChildren(...[h('b', {}, l.titulo), l.autor && h('span', {}, l.autor), (estado.propuesta || lugarReal(id)) && h('span', {}, estado.recorriendo ? lugarSimulado(id) : estado.propuesta ? t('ahoraEn', lugarDe(l)) : di(`En casa: ${lugarReal(id)}`, `At home: ${lugarReal(id)}`))].filter(Boolean));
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
  app.append(barra, vacio, panel, muelle, controles, movidos, recorrido, arriba, abreBaul, ayuda, etiqueta);
  document.body.classList.add('lista');
  ordenar();
  escena?.entrar();
  setTimeout(() => ayuda.classList.add('vista'), 9000);
  portada.classList.add('salida');
  setTimeout(() => portada.remove(), 700);
  if (error) avisar(t(error)); else if (detectado) avisar(detectado);
  if (!escena) { avisar(t('sinGPU')); abrirLista(enLista, abrir); }
  api.alCambiar(releer);
  api.alCerrarVentana(async (preguntando) => {
    if (estado.editando && edicion.cambios().length) { preguntando(); if (!await dejarEdicion()) return false; }
    document.activeElement?.blur(); // guarda lo que se estaba escribiendo en la ficha
    while (guardando) await guardando;
    return true;
  });
  addEventListener('focus', releer);
}
iniciar();
