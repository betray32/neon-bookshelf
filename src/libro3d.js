import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { semilla, medidas } from './inventario.js';

export const FONDO = 1.65; // profundidad de un libro
const FAMILIAS = ["'Archivo Variable'", "Georgia, 'Times New Roman'", "'Palatino Linotype', Palatino, Georgia", "'Archivo Variable'"];

/** Medidas estables para cada libro, a partir de su id. */
export { medidas };

/** Caja con lomo curvo. Cada cara toma su dibujo de un rectángulo [u0, u1] de una sola textura. */
function geometria(grosor, alto, zonas) {
  const piezas = [];
  const pieza = (g, [u0, u1]) => {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
    piezas.push(g);
  };
  const plano = (w, h, seg = 1) => new THREE.PlaneGeometry(w, h, seg, 1);
  const curva = Math.min(.07, grosor * .16);
  const lomo = plano(grosor, alto, 10);
  const p = lomo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, FONDO / 2 - curva + curva * Math.sqrt(Math.max(0, 1 - (p.getX(i) / (grosor / 2)) ** 2)));
  lomo.computeVertexNormals();
  pieza(lomo, zonas.lomo);
  const largo = FONDO - curva, centro = -curva / 2;
  pieza(plano(largo, alto).rotateY(Math.PI / 2).translate(grosor / 2, 0, centro), zonas.tapa);
  pieza(plano(largo, alto).rotateY(-Math.PI / 2).translate(-grosor / 2, 0, centro), zonas.contratapa);
  // Las páginas quedan apenas hundidas respecto de las tapas.
  const borde = .02, canto = .035;
  pieza(new THREE.BoxGeometry(grosor - borde * 2, alto - canto * 2, largo - canto).translate(0, 0, centro + canto / 2), zonas.paginas);
  for (const x of [1, -1]) pieza(plano(largo, alto).rotateY(-x * Math.PI / 2).translate(x * (grosor / 2 - borde), 0, centro), zonas.tinte);
  for (const y of [1, -1]) for (const x of [1, -1]) pieza(plano(borde, largo).rotateX(-y * Math.PI / 2).translate(x * (grosor / 2 - borde / 2), y * alto / 2, centro), zonas.tinte);
  const g = mergeGeometries(piezas);
  piezas.forEach((x) => x.dispose());
  return g;
}

const fuente = (familia, tam, peso) => `${peso} ${tam}px ${familia}, sans-serif`;

/** Reparte el texto en líneas y achica la letra hasta que quepa. */
function componer(ctx, texto, familia, peso, ancho, alto, max, min, lineasMax) {
  for (let tam = max; ; tam -= 2) {
    ctx.font = fuente(familia, tam, peso);
    const lineas = [''];
    for (const palabra of texto.split(/\s+/)) {
      const prueba = `${lineas.at(-1)} ${palabra}`.trim();
      if (ctx.measureText(prueba).width <= ancho || !lineas.at(-1)) lineas[lineas.length - 1] = prueba;
      else lineas.push(palabra);
    }
    const cabe = lineas.length <= lineasMax && lineas.length * tam * 1.12 <= alto && lineas.every((x) => ctx.measureText(x).width <= ancho);
    if (cabe) return { lineas, tam };
    if (tam <= min) {
      const visibles = lineas.slice(0, Math.max(1, Math.min(lineasMax, Math.floor(alto / (tam * 1.12)))));
      if (visibles.length < lineas.length) visibles[visibles.length - 1] += '…';
      return { lineas: visibles, tam };
    }
  }
}

function dibujarLomo(ctx, l, s, x, w, h) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, 0, w, h); ctx.clip();
  ctx.fillStyle = l.color; ctx.fillRect(x, 0, w, h);
  ctx.fillStyle = l.tinta;
  const estilo = (s >>> 8) % 4, m = h * .035;
  ctx.globalAlpha = .75;
  if (estilo === 0) for (const y of [m, m + 9, h - m, h - m - 9]) ctx.fillRect(x, y, w, 3);
  if (estilo === 1) for (const y of [m, h - m - 12]) ctx.fillRect(x, y, w, 12);
  if (estilo === 2) { ctx.fillRect(x, h - m * 2.4, w, 4); ctx.beginPath(); ctx.arc(x + w / 2, h - m * 1.2, Math.min(13, w * .16), 0, 7); ctx.fill(); }
  if (estilo === 3) { ctx.lineWidth = 3; ctx.strokeStyle = l.tinta; ctx.strokeRect(x + w * .09, m, w * .82, h - m * 2); }
  ctx.globalAlpha = 1;
  const familia = FAMILIAS[(s >>> 12) % FAMILIAS.length];
  ctx.translate(x + w / 2, h / 2); ctx.rotate(Math.PI / 2);
  ctx.textBaseline = 'middle';
  const util = h - m * 2 - 74, autor = l.autor;
  const parteAutor = autor ? util * .32 : 0;
  const largoTit = util - parteAutor - 26;
  let tit = componer(ctx, l.titulo, familia, 700, largoTit, w * .66, Math.min(74, w * .5), 15, 2);
  // Una sola línea al centro se lee mejor que dos cerca del borde, que la curva del lomo esconde.
  if (tit.lineas.length > 1) {
    const una = componer(ctx, l.titulo, familia, 700, largoTit, w * .66, tit.tam, Math.max(15, tit.tam * .58), 1);
    if (ctx.measureText(una.lineas[0]).width <= largoTit && !una.lineas[0].endsWith('…')) tit = una;
  }
  ctx.font = fuente(familia, tit.tam, 700);
  ctx.textAlign = 'left';
  tit.lineas.forEach((linea, i) => ctx.fillText(linea, -util / 2, (i - (tit.lineas.length - 1) / 2) * tit.tam * 1.12));
  if (autor) {
    const a = componer(ctx, autor, familia, 450, parteAutor, w * .64, Math.min(38, w * .3), 13, 2);
    ctx.textAlign = 'right'; ctx.globalAlpha = .88;
    a.lineas.forEach((linea, i) => ctx.fillText(linea, util / 2, (i - (a.lineas.length - 1) / 2) * a.tam * 1.12));
  }
  ctx.restore();
}

function dibujarPaginas(ctx, x, w, h) {
  ctx.fillStyle = '#d9cfbd'; ctx.fillRect(x, 0, w, h);
  ctx.fillStyle = 'rgb(90 70 50 / .16)';
  for (let i = 0; i < w; i += 5) ctx.fillRect(x + i, 0, 2, h);
}

function textura(lienzo, anisotropia) {
  const t = new THREE.CanvasTexture(lienzo);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropia;
  return t;
}
const material = (map) => new THREE.MeshStandardMaterial({ map, color: '#d2d2d2', roughness: .5, metalness: .04 });

/** Libro de la biblioteca. Con `conTapa` lleva además la portada, para verlo de frente. */
export function crearLibro(l, anisotropia, conTapa = false, { grosor, alto, s } = medidas(l)) {
  const H = 768, w = Math.round(grosor / alto * H), franja = 24;
  const k = conTapa ? 440 / 1400 : 0, c = Math.round(FONDO / alto * 1400 * k);
  const lienzo = document.createElement('canvas');
  lienzo.width = w + franja * 2 + c; lienzo.height = H;
  const ctx = lienzo.getContext('2d');
  dibujarLomo(ctx, l, s, 0, w, H);
  ctx.fillStyle = l.color; ctx.fillRect(w, 0, franja, H);
  dibujarPaginas(ctx, w + franja, franja, H);
  const W = lienzo.width, liso = [(w + 10) / W, (w + 14) / W], mapa = textura(lienzo, anisotropia);
  if (conTapa) {
    // Se dibuja angosta y a todo el alto: la textura la vuelve a su proporción.
    ctx.save(); ctx.translate(W - c, 0); ctx.scale(c / Math.round(FONDO / alto * 1400), H / 1400);
    dibujarTapa(ctx, l, s, 0, Math.round(FONDO / alto * 1400), 1400);
    ctx.restore();
    cargarPortada(l, (img) => { ponerPortada(ctx, l, img, W - c, c, H, FONDO / alto); ajustarFondo(malla, img, FONDO / alto); mapa.needsUpdate = true; }, () => { malla.userData.sinFoto = false; });
  }
  const malla = new THREE.Mesh(
    geometria(grosor, alto, { lomo: [0, w / W], tapa: conTapa ? [(w + franja * 2) / W, 1] : liso, contratapa: liso, tinte: liso, paginas: [(w + franja + 8) / W, (w + franja + 18) / W] }),
    material(mapa));
  malla.castShadow = malla.receiveShadow = true;
  malla.userData.sinFoto = conTapa && !!l.portada; // hasta que su foto esté dibujada
  return malla;
}

/** Versión grande para la ficha, con tapa ilustrada y la descripción en la contratapa. */
export function crearDetalle(l, anisotropia) {
  const { grosor, alto, s } = medidas(l);
  const H = 1400, fino = 1800 / H, k = H / alto, w = Math.round(grosor * k), c = Math.round(FONDO * k), franja = 60;
  const lienzo = document.createElement('canvas');
  const W = w + c * 2 + franja * 2;
  lienzo.width = Math.round(W * fino); lienzo.height = H * fino;
  const ctx = lienzo.getContext('2d');
  ctx.scale(lienzo.width / W, fino); // se dibuja en medidas de 1400 y queda con más puntos
  dibujarLomo(ctx, l, s, 0, w, H);
  dibujarTapa(ctx, l, s, w, c, H);
  dibujarContratapa(ctx, l, s, w + c, c, H);
  ctx.fillStyle = l.color; ctx.fillRect(w + c * 2, 0, franja, H);
  dibujarPaginas(ctx, w + c * 2 + franja, franja, H);
  const mapa = textura(lienzo, anisotropia);
  cargarPortada(l, (img) => { ponerPortada(ctx, l, img, w, c, H, c / H); ajustarFondo(malla, img, c / H); mapa.needsUpdate = true; });
  const malla = new THREE.Mesh(
    geometria(grosor, alto, { lomo: [0, w / W], tapa: [w / W, (w + c) / W], contratapa: [(w + c) / W, (w + c * 2) / W], tinte: [(w + c * 2 + 20) / W, (w + c * 2 + 40) / W], paginas: [(w + c * 2 + franja + 6) / W, (W - 6) / W] }),
    material(mapa));
  // Algo de luz propia: de cerca, los blancos de la portada se ven blancos y no grises.
  Object.assign(malla.material, { emissiveMap: mapa, emissive: new THREE.Color('#fff'), emissiveIntensity: .3 });
  return malla;
}

function cargarPortada(l, lista, alTerminar) {
  if (!l.portada) return;
  const img = new Image();
  img.onload = () => { lista(img); alTerminar?.(); };
  img.onerror = () => alTerminar?.();
  img.src = `/portadas/${l.portada}`;
}

const ANGOSTO = .72;
/** Un libro angosto lo es de verdad: se le acorta la tapa hasta la proporción de su portada, sin mover el lomo. */
function ajustarFondo(malla, img, forma) {
  const e = Math.max(ANGOSTO, Math.min(1, (img.width / img.height) / forma));
  if (e < 1) malla.geometry.translate(0, 0, -FONDO / 2).scale(1, 1, e).translate(0, 0, FONDO / 2);
}

/** La portada real llena la tapa, de proporción `forma`; si es demasiado ancha o angosta, se muestra entera sobre el color del libro. */
function ponerPortada(ctx, l, img, x, w, h, forma) {
  const estira = (img.width / img.height) / forma;
  ctx.fillStyle = l.color; ctx.fillRect(x, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  if (estira > ANGOSTO && estira < 1.18) ctx.drawImage(img, x, 0, w, h);
  else {
    const a = w * Math.min(1, estira), b = h * Math.min(1, 1 / estira);
    ctx.drawImage(img, x + (w - a) / 2, (h - b) / 2, a, b);
  }
}

function dibujarTapa(ctx, l, s, x, w, h) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, 0, w, h); ctx.clip();
  ctx.translate(x, 0);
  ctx.fillStyle = l.color; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ctx.fillStyle = l.tinta;
  const cx = w * (.3 + (s >>> 3) % 40 / 100), cy = h * .66, r = w * .3;
  ctx.lineWidth = 5; ctx.globalAlpha = .8;
  const motivo = (s >>> 16) % 5;
  if (motivo === 0) for (let i = 1; i < 9; i++) { ctx.beginPath(); ctx.arc(cx, cy, r * i / 6, Math.PI * (i % 3) / 3, Math.PI * (1.2 + (i % 3) / 3)); ctx.stroke(); }
  if (motivo === 1) { ctx.beginPath(); ctx.arc(cx, cy, r * .9, 0, 7); ctx.fill(); ctx.fillStyle = l.color; ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(cx + r * .38, cy - r * .2, r * .8, 0, 7); ctx.fill(); }
  if (motivo === 2) for (let i = 0; i < 12; i++) { ctx.beginPath(); for (let j = 0; j <= 40; j++) { const px = w * j / 40; ctx.lineTo(px, h * (.52 + i * .026) + Math.sin(j / 5 + i * .5 + s % 7) * h * .016); } ctx.stroke(); }
  if (motivo === 3) for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * .34, cy + Math.sin(a) * r * .34); ctx.lineTo(cx + Math.cos(a) * r * (i % 2 ? 1.1 : .75), cy + Math.sin(a) * r * (i % 2 ? 1.1 : .75)); ctx.stroke(); }
  if (motivo === 4) for (let i = 0; i < 7; i++) { ctx.beginPath(); const a = r * (1.15 - i * .15); ctx.moveTo(w / 2, cy - a); ctx.lineTo(w / 2 + a, cy); ctx.lineTo(w / 2, cy + a); ctx.lineTo(w / 2 - a, cy); ctx.closePath(); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.fillStyle = l.tinta; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  const familia = FAMILIAS[(s >>> 12) % FAMILIAS.length], m = w * .09;
  const tit = componer(ctx, l.titulo, familia, 750, w - m * 2, h * .34, 138, 40, 6);
  ctx.font = fuente(familia, tit.tam, 750);
  tit.lineas.forEach((linea, i) => ctx.fillText(linea, m, h * .07 + i * tit.tam * 1.12));
  if (l.autor) {
    const a = componer(ctx, l.autor, familia, 500, w - m * 2, h * .08, 54, 26, 2);
    a.lineas.forEach((linea, i) => ctx.fillText(linea, m, h * .93 - (a.lineas.length - i) * a.tam * 1.12));
  }
  const luz = ctx.createLinearGradient(0, 0, 70, 0);
  luz.addColorStop(0, 'rgb(0 0 0 / .35)'); luz.addColorStop(.45, 'rgb(255 255 255 / .12)'); luz.addColorStop(.7, 'rgb(0 0 0 / .25)'); luz.addColorStop(1, 'rgb(0 0 0 / 0)');
  ctx.fillStyle = luz; ctx.fillRect(0, 0, 70, h);
  ctx.restore();
}

function dibujarContratapa(ctx, l, s, x, w, h) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.fillStyle = l.color; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = l.tinta; ctx.textBaseline = 'top';
  const familia = FAMILIAS[(s >>> 12) % FAMILIAS.length], m = w * .11;
  if (l.descripcion) {
    const d = componer(ctx, l.descripcion, familia, 480, w - m * 2, h * .66, 60, 24, 22);
    d.lineas.forEach((linea, i) => ctx.fillText(linea, m, h * .1 + i * d.tam * 1.12));
  }
  ctx.font = fuente(familia, 38, 650);
  ctx.fillText(l.editorial, m, h * .89, w - m * 2);
  ctx.restore();
}

export function soltar(malla) {
  malla.removeFromParent();
  malla.geometry.dispose();
  malla.material.map?.dispose();
  malla.material.dispose();
}
