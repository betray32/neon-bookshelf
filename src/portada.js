import { esTapa, enderezar, medidaPlana } from './enderezar.js';
import { h } from './dom.js';
import { di, t } from './textos.js';

/** La imagen en un lienzo, con fondo blanco y sin pasar de `tope` por lado. */
export async function aLienzo(imagen, tope = 3000) {
  const img = imagen instanceof Blob ? await createImageBitmap(imagen) : imagen, e = Math.min(1, tope / Math.max(img.width, img.height));
  const c = h('canvas', { width: Math.max(1, Math.round(img.width * e)), height: Math.max(1, Math.round(img.height * e)) }), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
/** JPG listo para guardar. */
export async function comoPortada(imagen) {
  const c = await aLienzo(imagen, 1800);
  return new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', .88))).arrayBuffer());
}
/** La imagen que viene al pegar o soltar. Si además hay texto, lo que se pega es el texto. */
export const imagenDe = (datos) => (datos?.getData('text/plain') && !datos.types.includes('text/html') ? null : [...(datos?.files ?? [])].find((f) => f.type.startsWith('image/')) ?? null);

const pixeles = (c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
function plana(foto, esquinas, tope) {
  const [w, alto] = medidaPlana(esquinas, tope), c = h('canvas', { width: w, height: alto });
  c.getContext('2d').putImageData(new ImageData(enderezar(foto, esquinas, w, alto), w, alto), 0, 0);
  return c;
}
/** Abre una ventana y entrega lo que se le pase a `cerrar`; Escape entrega null. */
function ventana(clase, titulo, armar) {
  return new Promise((listo) => {
    let sale = null;
    const d = h('dialog', { className: `tapa-ventana ${clase}`, 'aria-label': titulo }), cerrar = (x) => { sale = x; d.close(); };
    d.append(h('h2', {}, titulo), ...armar(cerrar, d));
    d.addEventListener('close', () => { d.remove(); listo(sale); });
    document.body.append(d);
    d.showModal();
  });
}

/** Se arrastran las cuatro esquinas hasta las de la tapa y sale derecha. */
export function ajustarEsquinas(lienzo) {
  const NOMBRES = [di('arriba a la izquierda', 'top left'), di('arriba a la derecha', 'top right'), di('abajo a la derecha', 'bottom right'), di('abajo a la izquierda', 'bottom left')];
  return ventana('', di('Ajustar la portada', 'Adjust the cover'), (cerrar) => {
    let foto = lienzo, chica, escala, esquinas, cuadro = 0;
    const zona = h('div', { className: 't-foto' }), muestra = h('div', { className: 't-muestra' }), aviso = h('p', { className: 'fallo', role: 'alert' });
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), forma = document.createElementNS(NS, 'path');
    svg.append(forma); svg.setAttribute('aria-hidden', 'true');
    const usar = h('button', { type: 'button', className: 'primario', 'data-foco': 'usar', onclick: () => cerrar(plana(pixeles(foto), esquinas)) }, di('Usar esta portada', 'Use this cover'));
    const puntos = NOMBRES.map((nombre, i) => h('button', {
      type: 'button', className: 't-esquina', 'aria-label': di(`Esquina de ${nombre}`, `Corner: ${nombre}`),
      onpointerdown: (e) => { e.target.setPointerCapture(e.pointerId); },
      onpointermove: (e) => { if (!e.target.hasPointerCapture(e.pointerId)) return; const r = zona.getBoundingClientRect(); mover(i, (e.clientX - r.left) / r.width * foto.width, (e.clientY - r.top) / r.height * foto.height); },
      onkeydown: (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const k = foto.width / 400 * (e.shiftKey ? 10 : 1); mover(i, esquinas[i][0] + d[0] * k, esquinas[i][1] + d[1] * k); },
    }));
    const mover = (i, x, y) => { esquinas[i] = [Math.min(foto.width, Math.max(0, x)), Math.min(foto.height, Math.max(0, y))]; pintar(); };
    function pintar() {
      puntos.forEach((p, i) => { p.style.left = `${esquinas[i][0] / foto.width * 100}%`; p.style.top = `${esquinas[i][1] / foto.height * 100}%`; });
      const w = foto.width, a = foto.height;
      svg.setAttribute('viewBox', `0 0 ${w} ${a}`);
      forma.setAttribute('d', `M0 0H${w}V${a}H0ZM${esquinas.map((p) => p.map(Math.round).join(' ')).join('L')}Z`);
      const vale = esTapa(esquinas);
      usar.disabled = !vale; aviso.textContent = vale ? '' : di('Las esquinas se cruzan. Pon cada una en su lado de la tapa.', 'The corners cross. Put each one on its side of the cover.');
      cancelAnimationFrame(cuadro);
      if (vale) cuadro = requestAnimationFrame(() => muestra.replaceChildren(plana(chica, esquinas.map((p) => p.map((v) => v * escala)), 300)));
    }
    async function poner(c) {
      foto = c; escala = Math.min(1, 700 / Math.max(c.width, c.height)); chica = pixeles(await aLienzo(c, 700));
      c.className = 't-imagen'; zona.replaceChildren(c, svg, ...puntos); entera();
    }
    const entera = () => { const w = foto.width, a = foto.height; esquinas = [[0, 0], [w, 0], [w, a], [0, a]]; pintar(); };
    const girar = () => { const c = h('canvas', { width: foto.height, height: foto.width }), x = c.getContext('2d', { willReadFrequently: true }); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(foto, 0, 0); poner(c); };
    aLienzo(lienzo, 1e5).then(poner); // una copia: la original queda para volver a ajustarla
    return [h('p', { className: 'nota' }, di('Arrastra cada punto hasta una esquina de la tapa. También se mueven con las flechas.', 'Drag each point to a corner of the cover. The arrow keys move them too.')),
      h('div', { className: 't-mesa' }, h('div', { className: 't-marco' }, zona), h('div', { className: 't-lado' }, h('h3', {}, di('Así queda', 'Result')), muestra)), aviso,
      h('div', { className: 'pie' }, usar, h('button', { type: 'button', onclick: girar }, di('Girar', 'Rotate')), h('button', { type: 'button', onclick: entera }, di('Imagen completa', 'Whole image')), h('button', { type: 'button', className: 'texto', onclick: () => cerrar(null) }, t('cancelar')))];
  });
}

/** Toma una foto con la cámara. La imagen no sale del computador. */
export function tomarFoto(api) {
  let cinta = null, viva = true;
  return ventana('', di('Tomar foto de la portada', 'Take a photo of the cover'), (cerrar) => {
    const video = h('video', { muted: true, playsinline: true }), estado = h('p', { className: 'nota', role: 'status' }, di('Encendiendo la cámara…', 'Starting the camera…'));
    const boton = h('button', { type: 'button', className: 'primario', disabled: true, onclick: async () => { const c = h('canvas', { width: video.videoWidth, height: video.videoHeight }); c.getContext('2d').drawImage(video, 0, 0); cerrar(c); } }, di('Tomar foto', 'Take photo'));
    (async () => {
      const permiso = await api.permitirCamara();
      if (permiso?.error || !permiso?.si) { estado.textContent = di('La cámara está bloqueada. Actívala en los ajustes del sistema, o elige una imagen.', 'The camera is blocked. Turn it on in system settings, or choose an image.'); return; }
      try { cinta = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, facingMode: 'environment' }, audio: false }); } catch { estado.textContent = di('No se encontró una cámara. Puedes elegir, pegar o arrastrar una imagen.', 'No camera found. You can choose, paste or drag an image.'); return; }
      if (!viva) { cinta.getTracks().forEach((p) => p.stop()); return; }
      video.srcObject = cinta;
      try { await video.play(); } catch { return; }
      estado.textContent = di('Pon la tapa de frente y con buena luz. Después marcas sus esquinas.', 'Hold the cover facing the camera in good light. You mark its corners next.');
      boton.disabled = false; boton.focus();
    })();
    return [video, estado, h('div', { className: 'pie' }, boton, h('button', { type: 'button', className: 'texto', onclick: () => cerrar(null) }, t('cancelar')))];
  }).finally(() => { viva = false; cinta?.getTracks().forEach((p) => p.stop()); });
}
