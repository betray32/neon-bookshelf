import '@fontsource-variable/archivo/wdth.css';
import './estilos.css';
import { h } from './dom.js';
import { crearEscena, NEONES } from './escena.js';
import { formulario, ficha } from './ficha.js';
import { AGRUPACIONES, agrupar, buscar } from './inventario.js';
import logoUrl from './logo.svg';
import { abrirAjustes, abrirGastos, abrirLista } from './ventanas.js';
import { elegirIdioma, idiomaActual, idiomaInicial, t } from './textos.js';

const api = window.biblioteca;
const app = document.getElementById('app');
const estado = { libros: [], version: null, q: '', por: AGRUPACIONES.includes(localStorage.getItem('agrupar')) ? localStorage.getItem('agrupar') : 'estante', abierto: null, editando: false };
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

const nombreGrupo = (clave) => {
  if (estado.por === 'estado') return t(`estado_${clave}`);
  if (estado.por === 'estrellas') return clave ? t('estrella', clave) : t('sinEstrellas');
  return clave || t(`sin_${estado.por}`);
};

function ordenar() {
  const colores = new Map(agrupar(estado.libros, estado.por, idiomaActual()).map((g, i) => [g.clave, NEONES[i % NEONES.length]]));
  const grupos = agrupar(buscar(estado.libros, estado.q), estado.por, idiomaActual());
  visibles = grupos.flatMap((g) => g.libros);
  escena?.ordenar(grupos.map((g) => ({ nombre: nombreGrupo(g.clave), color: colores.get(g.clave), libros: g.libros })), estado.por === 'estante' && !estado.q.trim() && visibles.length / grupos.length >= 12, !!estado.q.trim() || visibles.length <= 40);
  contador.textContent = estado.q.trim() ? t('resultados', visibles.length) : t('libros', estado.libros.length);
  vacio.replaceChildren(...(visibles.length ? [] : estado.libros.length
    ? [h('p', {}, t('nada')), h('button', { onclick: limpiarBusqueda }, t('borrarBusqueda'))]
    : [h('h2', {}, t('vacioTitulo')), h('p', {}, t('vacioTexto')), h('button', { className: 'primario', onclick: () => agregar() }, t('agregar'))]));
}

function refrescar() {
  if (!listo) return;
  if (!estado.editando) escena?.sincronizar(estado.libros);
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
    h('label', { className: 'orden' }, h('span', {}, t('agrupar')),
      h('select', { onchange: (e) => { estado.por = e.target.value; localStorage.setItem('agrupar', estado.por); ordenar(); } },
        AGRUPACIONES.map((a) => h('option', { value: a, selected: a === estado.por }, t(`grupo_${a}`))))),
    h('nav', {},
      h('button', { className: 'texto', onclick: () => abrirLista(() => visibles, abrir) }, t('lista')),
      h('button', { className: 'texto', onclick: () => abrirGastos(estado.libros) }, t('gastos')),
      h('button', { className: 'texto', onclick: ajustes }, t('ajustes')),
      h('button', { className: 'primario', onclick: () => agregar() }, t('agregar'))));
  controles.replaceChildren(
    h('button', { onclick: () => escena?.inicio() }, t('inicio')),
    h('button', { className: 'icono', 'aria-label': t('menos'), title: t('menos'), onclick: () => escena?.acercar(1.25) }, '−'),
    h('button', { className: 'icono', 'aria-label': t('mas'), title: t('mas'), onclick: () => escena?.acercar(.8) }, '+'));
  ayuda.textContent = t('ayuda');
}

function ajustes() {
  abrirAjustes({
    api, avisar, libros: () => estado.libros,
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

function pintarFicha(l) {
  mostrarPanel(ficha(l, {
    cambiar: async (parche) => {
      const error = await guardar((ls) => ls.map((x) => (x.id === l.id ? { ...x, ...parche } : x)));
      if (error) avisar(t(error));
    },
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
  estado.abierto = null;
  panel.hidden = true;
  document.body.classList.remove('con-panel');
  escena?.cerrar();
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
  edicion = formulario(l, {
    esNuevo, libros: estado.libros,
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

function agregar() {
  if (estado.editando && !dejarEdicion()) return;
  estado.abierto = null;
  editar({ id: crypto.randomUUID(), titulo: '' }, true);
}

/* ---------- Teclado ---------- */

addEventListener('keydown', (e) => {
  if (!listo) { escena?.saltar(); return; }
  if (document.querySelector('dialog[open]')) return;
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
      alElegir: (id, paso) => { if (paso) pasarLibro(paso); else if (!estado.editando) abrir(id); },
      alCerrar: cerrarPanel,
      alMover: () => { ayuda.classList.add('vista'); },
      alPasar: (id, x, y) => {
        const l = id && estado.libros.find((b) => b.id === id);
        etiqueta.classList.toggle('visible', !!l);
        if (!l) return;
        etiqueta.replaceChildren(h('b', {}, l.titulo), l.autor && h('span', {}, l.autor));
        etiqueta.style.transform = `translate(${Math.min(x + 18, innerWidth - 330)}px, ${Math.min(y + 20, innerHeight - 90)}px)`;
      },
    });
    window.__escena = escena;
    await escena.cargar(estado.libros, (n, total) => { texto.textContent = t('cargando', n, total); linea.style.transform = `scaleX(${n / total})`; });
  } catch (e) {
    console.error(e);
    escena = null;
  }
  listo = true;
  pintarBarra();
  app.append(barra, vacio, panel, controles, ayuda, etiqueta);
  document.body.classList.add('lista');
  ordenar();
  escena?.entrar();
  setTimeout(() => ayuda.classList.add('vista'), 9000);
  portada.classList.add('salida');
  setTimeout(() => portada.remove(), 700);
  if (error) avisar(t(error));
  if (!escena) { avisar(t('sinGPU')); abrirLista(() => visibles, abrir); }
  api.alCambiar(releer);
  addEventListener('focus', releer);
}
iniciar();
