import { AUTORES, perfilDe } from './autores.js';
import { buscadoresPara, leerISBN } from './catalogos.js';
import { leerCodigo } from './codigo.js';
import { espera, h } from './dom.js';
import { claveEditorial, editorialConocida, unir } from './ediciones.js';
import { esMismoLibro, normalizar } from './inventario.js';
import { aLienzo } from './portada.js';
import { di, t } from './textos.js';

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
  return AUTORES.flatMap((a) => a.obras.map((o) => ({ titulo: o.titulo, autor: a.nombre, buscado: ` ${normalizar(`${o.titulo} ${a.nombre}`)}` }))).filter((x) => ps.every((p) => x.buscado.includes(` ${p}`))).slice(0, 6);
}

/** Busca una edición por título, autor, editorial o ISBN, o leyendo su código de barras. */
export function buscadorDeLibros({ api, libros, elegir, aMano, avisar }) {
  const lista = h('div', { className: 'b-lista' }), estado = h('div', { className: 'nota', role: 'status' }), camara = h('div', { className: 'b-camara' }), filtro = h('div', { className: 'b-filtro' }), pie = h('div', { className: 'b-mas' });
  const campo = h('input', { type: 'search', placeholder: di('Título, autor, editorial o ISBN', 'Title, author, publisher or ISBN'), 'aria-label': di('Buscar el libro por título, autor, editorial o ISBN', 'Search by title, author, publisher or ISBN'), autocomplete: 'off' });
  const propias = [...new Set(libros.map((l) => l.editorial).filter(Boolean))], mias = new Set(propias.map(claveEditorial));
  let turno = 0, cinta = null, cuadro = 0, pedido = 0;
  /** Si ya está en la biblioteca: esta misma edición, u otra. */
  function tengo(x) {
    const mismos = libros.filter((l) => esMismoLibro(l, x)), clave = claveEditorial(x.editorial);
    if (libros.some((l) => l.isbn && l.isbn === x.isbn) || (clave && mismos.some((l) => claveEditorial(l.editorial) === clave && (!l.isbn || !x.isbn)))) return di('Ya la tienes', 'You already have it');
    if (!mismos.length) return '';
    const e = mismos.map((l) => l.editorial).find(Boolean);
    return e ? di(`Tienes la de ${e}`, `You have the ${e} one`) : di('Ya tienes este libro', 'You already have this book');
  }
  const fila = (y) => {
    const x = { ...y, editorial: editorialConocida(y.editorial, propias) }, ya = tengo(x), sinTapa = () => h('i', {}, x.titulo.slice(0, 1));
    return h('button', { type: 'button', className: 'b-libro', onclick: () => elegir({ ...x, ...completar(x) }) },
      x.tapa ? h('img', { src: `/tapa/${x.tapa}`, alt: '', loading: 'lazy', onerror: (e) => e.target.replaceWith(sinTapa()) }) : sinTapa(),
      h('span', {}, h('b', {}, x.titulo), h('span', {}, x.autor || di('Sin autor', 'No author')), x.editorial && h('strong', {}, x.editorial), h('small', {}, [x.nota, x.formato, x.anio].filter(Boolean).join(', ')), ya && h('em', {}, ya)));
  };
  const enTiendas = (q) => h('details', { className: 'b-tiendas' }, h('summary', {}, di('Buscarlo en librerías y catálogos', 'Look it up in bookstores and catalogues')), h('div', { className: 'd-chips' }, buscadoresPara(window.biblioteca.region).map((b) =>
    h('button', { type: 'button', className: 'd-chip', onclick: async () => { const r = await api.abrirEnlace(b.url(q)); if (r?.error) avisar(di('No se pudo abrir la página.', 'The page could not be opened.')); } }, b.nombre))));
  const limpiar = () => { lista.replaceChildren(); filtro.replaceChildren(); pie.replaceChildren(); };
  /** Las editoriales de esta búsqueda; primero las que ya están en la biblioteca. */
  function pintarFiltro(q, r) {
    const nombre = (e) => editorialConocida(e.nombre, propias), es = [...r.editoriales].sort((a, b) => mias.has(claveEditorial(b.nombre)) - mias.has(claveEditorial(a.nombre)) || b.n - a.n);
    if (es.length < 2) return;
    const grupo = (titulo, xs) => xs.length > 0 && h('optgroup', { label: titulo }, xs.map((e) => h('option', { value: String(es.indexOf(e)) }, `${nombre(e)} (${e.n})`)));
    const mia = (e) => mias.has(claveEditorial(e.nombre));
    filtro.replaceChildren(h('label', { className: 'campo' }, di('Editorial', 'Publisher'), h('select', { 'data-foco': 'filtro-editorial', onchange: (e) => traer(q, { editoriales: es[e.target.value]?.valores ?? [] }) },
      h('option', { value: '' }, di('Todas', 'All')), grupo(di('Las que ya tienes', 'Ones you own'), es.filter(mia)), grupo(di('Otras', 'Others'), es.filter((e) => !mia(e))))));
  }
  function buscar(q) {
    q = q.trim();
    if (q.length < 2) { campo.focus(); return null; }
    campo.value = q;
    limpiar();
    return traer(q, { nueva: true });
  }
  async function traer(q, { nueva = false, editoriales = [], desde = 0, antes = [] } = {}) {
    const yo = ++turno, isbn = leerISBN(q);
    pie.replaceChildren();
    if (!desde) lista.replaceChildren();
    estado.replaceChildren(espera(di('Buscando ediciones…', 'Looking for editions…'), true));
    const r = await api.buscarLibros(q, { desde, editoriales });
    if (yo !== turno) return;
    const deRed = Array.isArray(r?.libros) ? r.libros : [], sinRed = !!(r?.error || r?.sinRed);
    if (sinRed && desde) { estado.textContent = di('No se pudieron traer más. Revisa tu conexión.', 'Could not load more. Check your connection.'); pie.replaceChildren(h('button', { type: 'button', onclick: () => traer(q, { editoriales, desde, antes }) }, di('Reintentar', 'Try again'))); return; }
    // Con pocos resultados se suman las obras que la app ya conoce, que no traen edición.
    const vistos = new Set(deRed.map((x) => normalizar(x.titulo))), propios = isbn || desde || editoriales.length || deRed.length > 5 ? [] : enCasa(q).filter((x) => !vistos.has(normalizar(x.titulo))), todos = unir(antes, deRed, propios);
    estado.textContent = todos.length ? (sinRed ? di('Sin conexión: esto es lo que encontraste antes y lo que trae la app.', 'Offline: these are your earlier finds and what comes with the app.') : di('Elige tu edición por la portada y la editorial.', 'Pick your edition by its cover and publisher.'))
      : sinRed ? di('No se pudo buscar. Revisa tu conexión o escribe los datos a mano.', 'The search failed. Check your connection or type the details yourself.')
        : isbn ? di('Ese ISBN no está en los catálogos. Prueba con el título y la editorial, o escribe los datos a mano.', 'That ISBN is not in the catalogues. Try the title and publisher, or type the details yourself.')
          : di('Sin resultados. Prueba con menos palabras o escribe los datos a mano.', 'No results. Try fewer words or type the details yourself.');
    if (nueva && !sinRed) pintarFiltro(q, { editoriales: r.editoriales ?? [] });
    lista.replaceChildren(...todos.map(fila));
    pie.replaceChildren(...[r?.sigue && h('button', { type: 'button', 'data-foco': 'mas', onclick: () => traer(q, { editoriales, desde: r.sigue, antes: todos }) }, di('Ver más ediciones', 'See more editions')), enTiendas(q)].filter(Boolean));
  }

  /* ---------- Código de barras ---------- */
  let nativo;
  /** Usa el lector del sistema si existe; si no, el de la app. */
  async function leer(fuente, topes) {
    nativo ??= await (async () => { try { return 'BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('ean_13') ? new BarcodeDetector({ formats: ['ean_13'] }) : false; } catch { return false; } })();
    if (nativo) { const isbn = (await nativo.detect(fuente)).map((c) => leerISBN(c.rawValue)).find(Boolean); if (isbn) return isbn; }
    for (const tope of topes) { const c = await aLienzo(fuente, tope), isbn = leerCodigo(c.getContext('2d').getImageData(0, 0, c.width, c.height)); if (isbn) return isbn; }
    return '';
  }
  const usarCodigo = (isbn) => { if (!isbn) return false; apagar(); buscar(isbn); return true; };
  function apagar() { pedido = 0; cancelAnimationFrame(cuadro); cinta?.getTracks().forEach((p) => p.stop()); cinta = null; camara.replaceChildren(); }
  async function encender() {
    if (cinta) { apagar(); return; }
    if (pedido) return; // ya se está encendiendo
    const yo = pedido = Date.now();
    try { await prender(yo); } finally { if (pedido === yo) pedido = 0; }
  }
  async function prender(yo) {
    const permiso = await api.permitirCamara();
    if (permiso?.error || !permiso?.si) { estado.textContent = di('La cámara está bloqueada. Actívala en Ajustes del Sistema, Privacidad, Cámara, o usa una foto.', 'The camera is blocked. Turn it on in System Settings, Privacy, Camera, or use a photo.'); return; }
    let nueva;
    try { nueva = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, facingMode: 'environment' }, audio: false }); } catch { estado.textContent = di('No se encontró una cámara. Puedes usar una foto del código.', 'No camera found. You can use a photo of the barcode.'); return; }
    if (!campo.isConnected || pedido !== yo) { nueva.getTracks().forEach((p) => p.stop()); return; }
    cinta = nueva;
    const video = h('video', { muted: true, playsinline: true });
    video.srcObject = cinta;
    camara.replaceChildren(video, h('i'), h('button', { type: 'button', onclick: apagar }, di('Apagar cámara', 'Turn camera off')));
    estado.textContent = di('Acerca el código de la contratapa. La imagen no sale de este computador.', 'Hold up the barcode on the back cover. The image never leaves this computer.');
    try { await video.play(); } catch { return; } // se apagó antes de empezar
    let antes = 0;
    const mirar = async (ahora) => {
      if (!cinta) return;
      if (!campo.isConnected) { apagar(); return; } // se cerró el formulario
      if (ahora - antes > 220) { antes = ahora; try { if (usarCodigo(await leer(await createImageBitmap(video), [900]))) return; } catch { /* cuadro sin imagen */ } }
      if (cinta) cuadro = requestAnimationFrame(mirar);
    };
    cuadro = requestAnimationFrame(mirar);
  }
  const foto = h('input', { type: 'file', accept: 'image/*', hidden: true, 'data-foco': 'foto-codigo', onchange: async () => {
    const f = foto.files[0];
    foto.value = '';
    if (!f) return;
    limpiar();
    try { if (!usarCodigo(await leer(await createImageBitmap(f), [1000, 1800, 600]))) throw new Error(); } catch { estado.textContent = di('No encontré un ISBN en esa foto. Prueba más cerca y con buena luz.', 'No ISBN found in that photo. Try closer and with good light.'); }
  } });

  const nodo = h('section', { className: 'b-zona' }, h('h2', {}, t('nuevo')),
    h('form', { onsubmit: (e) => { e.preventDefault(); buscar(campo.value); } }, campo, h('button', { className: 'primario', type: 'submit' }, di('Buscar', 'Search'))),
    h('div', { className: 'pie' }, h('button', { type: 'button', 'data-foco': 'escanear', onclick: encender }, di('Leer código con la cámara', 'Scan barcode with camera')), h('button', { type: 'button', onclick: () => foto.click() }, di('Foto del código', 'Photo of the barcode'))),
    h('p', { className: 'nota' }, di('También puedes pegar o arrastrar aquí la imagen de la portada.', 'You can also paste or drag the cover image here.')),
    foto, camara, filtro, estado, lista, pie, h('button', { type: 'button', className: 'b-mano', 'data-foco': 'a-mano', onclick: () => { apagar(); aMano(); } }, di('Escribir los datos a mano', 'Type the details yourself')));
  return { nodo, empezar: () => campo.focus(), apagar, buscar };
}
