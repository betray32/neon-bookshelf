import { AUTORES, perfilDe } from './autores.js';
import { buscadoresPara, leerISBN } from './catalogos.js';
import { h } from './dom.js';
import { buscarRepetido, normalizar } from './inventario.js';
import { di } from './textos.js';

const enTexto = (a) => (a < 0 ? di(`${-a} a. C.`, `${-a} BC`) : String(a));
/** Lo que la app ya sabe del autor y de la obra, sin conexión. */
export function completar({ titulo, autor }) {
  const a = perfilDe(autor);
  if (!a) return {};
  const o = a.obras.find((x) => normalizar(x.titulo) === normalizar(titulo));
  return { biografia: a.vida, ...(o ? { escrito: enTexto(o.anio) } : {}) };
}
function enCasa(q) {
  const ps = normalizar(q).split(' ').filter((p) => p.length > 1);
  if (!ps.length) return [];
  return AUTORES.flatMap((a) => a.obras.map((o) => ({ titulo: o.titulo, autor: a.nombre, primera: o.anio, buscado: ` ${normalizar(`${o.titulo} ${a.nombre}`)}` }))).filter((x) => ps.every((p) => x.buscado.includes(` ${p}`))).slice(0, 6);
}

/** Busca por título, autor o ISBN, o leyendo el código de barras, y entrega los datos para corregirlos a mano. */
export function buscadorDeLibros({ api, libros, elegir, avisar }) {
  const lista = h('div', { className: 'b-lista' }), estado = h('p', { className: 'nota', role: 'status' }), camara = h('div', { className: 'b-camara' });
  const campo = h('input', { type: 'search', placeholder: di('Título, autor o ISBN', 'Title, author or ISBN'), 'aria-label': di('Buscar el libro por título, autor o ISBN', 'Search by title, author or ISBN'), autocomplete: 'off' });
  let turno = 0, cinta = null, cuadro = 0;
  const fila = (x) => {
    const ya = buscarRepetido(x, libros);
    return h('button', { type: 'button', className: 'b-libro', onclick: () => { lista.replaceChildren(); estado.textContent = di('Datos puestos. Revísalos y corrige lo que haga falta.', 'Details filled in. Check them and fix anything you need.'); elegir({ ...x, ...completar(x) }); } },
      x.tapa ? h('img', { src: `/tapa/${x.tapa}`, alt: '', loading: 'lazy', onerror: (e) => e.target.replaceWith(h('i', {}, x.titulo.slice(0, 1))) }) : h('i', {}, x.titulo.slice(0, 1)),
      h('span', {}, h('b', {}, x.titulo), h('span', {}, x.autor || di('Sin autor', 'No author')), h('small', {}, [x.editorial, x.anio, x.primera && (!x.anio || String(x.primera) !== x.anio) && di(`escrito en ${enTexto(x.primera)}`, `written in ${enTexto(x.primera)}`)].filter(Boolean).join(', ')), ya ? h('em', {}, di('Ya lo tienes', 'You already have it')) : ''));
  };
  const enTiendas = (q) => h('details', { className: 'b-tiendas' }, h('summary', {}, di('Buscarlo en librerías y catálogos', 'Look it up in bookstores and catalogues')), h('div', { className: 'd-chips' }, buscadoresPara(window.biblioteca.region).map((b) =>
    h('button', { type: 'button', className: 'd-chip', onclick: async () => { const r = await api.abrirEnlace(b.url(q)); if (r?.error) avisar(di('No se pudo abrir la página.', 'The page could not be opened.')); } }, b.nombre))));
  /** Primero el libro mismo; después lo que se escribió sobre él. */
  const mio = (x) => (perfilDe(x.autor)?.obras.some((o) => normalizar(x.titulo).startsWith(normalizar(o.titulo))) ? 2 : 0) + (x.tapa ? 1 : 0);
  async function buscar(q) {
    q = q.trim();
    if (q.length < 2) return;
    const yo = ++turno, isbn = leerISBN(q), propios = isbn ? [] : enCasa(q);
    estado.textContent = di('Buscando en Open Library…', 'Searching Open Library…');
    lista.replaceChildren(...propios.map(fila));
    const r = await api.buscarLibros(q);
    if (yo !== turno) return;
    const deRed = Array.isArray(r) ? r : [], vistos = new Set(deRed.map((x) => normalizar(x.titulo))), todos = [...deRed, ...propios.filter((x) => !vistos.has(normalizar(x.titulo)))].sort((a, b) => mio(b) - mio(a));
    estado.textContent = todos.length ? (r?.error ? di('Sin conexión: esto es lo que trae la app.', 'Offline: these come with the app.') : di('Elige el tuyo:', 'Pick yours:'))
      : r?.error ? di('No se pudo buscar. Revisa tu conexión o escribe los datos abajo.', 'The search failed. Check your connection or type the details below.')
        : isbn ? di('Ese ISBN no está en el catálogo abierto. Prueba con el título, o escribe los datos abajo.', 'That ISBN is not in the open catalogue. Try the title, or type the details below.')
          : di('Sin resultados. Prueba con menos palabras o escribe los datos abajo.', 'No results. Try fewer words or type the details below.');
    lista.replaceChildren(...todos.map(fila), enTiendas(q));
  }

  /* ---------- Código de barras ---------- */
  const lector = async () => { try { return 'BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('ean_13') ? new BarcodeDetector({ formats: ['ean_13'] }) : null; } catch { return null; } };
  const sinLector = () => di('Este equipo no puede leer códigos de barras. Escribe el número que sale debajo del código, o usa un lector USB en este campo.', 'This computer cannot read barcodes. Type the number under the barcode, or use a USB scanner in this field.');
  const usarCodigo = (codigos) => { const isbn = codigos.map((c) => leerISBN(c.rawValue)).find(Boolean); if (!isbn) return false; apagar(); campo.value = isbn; buscar(isbn); return true; };
  function apagar() { cancelAnimationFrame(cuadro); cinta?.getTracks().forEach((p) => p.stop()); cinta = null; camara.replaceChildren(); }
  async function encender() {
    if (cinta) { apagar(); return; }
    const d = await lector();
    if (!d) { estado.textContent = sinLector(); return; }
    const permiso = await api.permitirCamara();
    if (permiso?.error || !permiso?.si) { estado.textContent = di('La cámara está bloqueada. Actívala en Ajustes del Sistema, Privacidad, Cámara, o usa una foto.', 'The camera is blocked. Turn it on in System Settings, Privacy, Camera, or use a photo.'); return; }
    try { cinta = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, facingMode: 'environment' }, audio: false }); } catch { estado.textContent = di('No se encontró una cámara. Puedes usar una foto del código.', 'No camera found. You can use a photo of the barcode.'); return; }
    if (!campo.isConnected) { apagar(); return; }
    const video = h('video', { muted: true, playsinline: true });
    video.srcObject = cinta;
    camara.replaceChildren(video, h('i'), h('button', { type: 'button', onclick: apagar }, di('Apagar cámara', 'Turn camera off')));
    estado.textContent = di('Acerca el código de la contratapa. La imagen no sale de este computador.', 'Hold up the barcode on the back cover. The image never leaves this computer.');
    await video.play();
    let antes = 0;
    const mirar = async (ahora) => {
      if (!cinta) return;
      if (!campo.isConnected) { apagar(); return; } // se cerró el formulario
      if (ahora - antes > 220) { antes = ahora; try { if (usarCodigo(await d.detect(video))) return; } catch { /* cuadro sin imagen */ } }
      if (cinta) cuadro = requestAnimationFrame(mirar);
    };
    cuadro = requestAnimationFrame(mirar);
  }
  const foto = h('input', { type: 'file', accept: 'image/*', hidden: true, 'data-foco': 'foto-codigo', onchange: async () => {
    const f = foto.files[0], d = f && await lector();
    foto.value = '';
    if (!f) return;
    if (!d) { estado.textContent = sinLector(); return; }
    try { if (!usarCodigo(await d.detect(await createImageBitmap(f)))) throw new Error(); } catch { estado.textContent = di('No encontré un ISBN en esa foto. Prueba más cerca y con buena luz.', 'No ISBN found in that photo. Try closer and with good light.'); }
  } });

  const nodo = h('section', { className: 'b-zona' }, h('h2', {}, di('Buscar el libro', 'Find the book')),
    h('form', { onsubmit: (e) => { e.preventDefault(); buscar(campo.value); } }, campo, h('button', { className: 'primario', type: 'submit' }, di('Buscar', 'Search'))),
    h('div', { className: 'pie' }, h('button', { type: 'button', 'data-foco': 'escanear', onclick: encender }, di('Leer código con la cámara', 'Scan barcode with camera')), h('button', { type: 'button', onclick: () => foto.click() }, di('Usar una foto', 'Use a photo'))),
    foto, camara, estado, lista);
  return { nodo, empezar: () => campo.focus(), apagar, buscar };
}
