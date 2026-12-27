import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import logo from './logo.svg?raw';
import { FONDO, crearDetalle, crearLibro, medidas, soltar } from './libro3d.js';

export const NEONES = ['#4fb4ff', '#ff6fa8', '#ffb347', '#5ff0c0', '#a98bff', '#ff7a5c'];
const RADIO = 24, ANCHO = 21, FILA = 3.35, FOV = 42;
const suave = (actual, meta, ritmo, dt) => actual + (meta - actual) * (1 - Math.exp(-ritmo * dt));
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

/** La pared se curva hacia quien mira: x recorre el arco y `fuera` acerca a la cámara. */
function enPared(x, y, fuera = 0) {
  const a = x / RADIO;
  return { x: (RADIO - fuera) * Math.sin(a), y, z: RADIO - (RADIO - fuera) * Math.cos(a), giro: -a };
}

/** Perfil rectangular que sigue la curva de la pared: tablas y tubos. */
function tira(x0, x1, dentro, fuera, y0, y1) {
  const n = Math.max(1, Math.ceil((x1 - x0) / .5)), pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n;
    for (const [f, y] of [[fuera, y0], [fuera, y1], [dentro, y1], [dentro, y0]]) { const p = enPared(x, y, f); pos.push(p.x, p.y, p.z); }
    if (i < n) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, a + 4, b, b, a + 4, b + 4); }
  }
  idx.push(0, 1, 2, 0, 2, 3); const u = n * 4; idx.push(u, u + 2, u + 1, u, u + 3, u + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const plana = g.toNonIndexed();
  plana.computeVertexNormals();
  g.dispose();
  return plana;
}

export function crearEscena(contenedor, { alElegir, alPasar, alMover, alCerrar }) {
  const calmado = matchMedia('(prefers-reduced-motion: reduce)');
  const render = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  render.shadowMap.enabled = true;
  render.shadowMap.type = THREE.PCFShadowMap;
  render.toneMapping = THREE.NeutralToneMapping;
  render.toneMappingExposure = 1;
  contenedor.append(render.domElement);
  const lienzo = render.domElement;
  const anisotropia = Math.min(8, render.capabilities.getMaxAnisotropy());

  const escena = new THREE.Scene();
  escena.background = new THREE.Color('#020617');
  escena.fog = new THREE.Fog('#020617', 1, 2);
  const pmrem = new THREE.PMREMGenerator(render);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  escena.environmentIntensity = .32;
  pmrem.dispose();
  const camara = new THREE.PerspectiveCamera(FOV, 1, .1, 90);
  escena.add(camara);

  escena.add(new THREE.HemisphereLight('#9fc2ff', '#1a1030', .75));
  const sol = new THREE.DirectionalLight('#eef3ff', 1.5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 9, bottom: -9, near: 1, far: 40 });
  sol.shadow.bias = -.0006; sol.shadow.normalBias = .02;
  escena.add(sol, sol.target);
  const focos = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#fff', 0, 7, 1.6); escena.add(l); return l; });
  const luzLibro = new THREE.PointLight('#cfe4ff', 0, 3.2, 1.5);
  escena.add(luzLibro);

  const compositor = new EffectComposer(render, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const brillo = new UnrealBloomPass(new THREE.Vector2(1, 1), .36, .5, 1.05);
  compositor.addPass(new RenderPass(escena, camara));
  compositor.addPass(brillo);
  compositor.addPass(new OutputPass());

  /* ---------- Polvo luminoso ---------- */
  const polvo = (() => {
    const g = new THREE.BufferGeometry(), n = 500, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 26; p[i * 3 + 1] = (Math.random() - .5) * 18; p[i * 3 + 2] = 1 + Math.random() * 11; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'transparent'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), color: '#8fc4ff', size: .05, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    escena.add(pts);
    return pts;
  })();

  /* ---------- Logo de la pantalla de carga ---------- */
  const emblema = new THREE.Group();
  for (const trazo of new SVGLoader().parse(logo).paths.slice(1)) {
    const color = new THREE.Color(trazo.userData.style.fill);
    const azul = color.b > color.r;
    const g = new THREE.ExtrudeGeometry(trazo.toShapes(), { depth: azul ? 46 : 74, bevelEnabled: true, bevelSize: 4, bevelThickness: 5, bevelSegments: 2, curveSegments: 14 });
    g.translate(-628, -648, azul ? -23 : -37);
    emblema.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, emissive: azul ? '#2f8fff' : '#ffe9cf', emissiveIntensity: azul ? .75 : .22, roughness: .3, metalness: .25, fog: false, side: THREE.DoubleSide })));
  }
  emblema.scale.set(.0031, -.0031, .0031);
  emblema.visible = false;
  escena.add(emblema);

  /* ---------- Estado ---------- */
  const libros = new Map(); // id -> { malla, meta, retardo, quieto, firma }
  const repisas = new THREE.Group();
  escena.add(repisas);
  const muro = new THREE.MeshStandardMaterial({ color: '#0b1734', roughness: .55, metalness: .35 });
  let tubos = [], marcoNeon = null, filas = 1, encendidoDesde = 0, limiteX = 0;
  let modo = 'inicio', carga = null, reloj = 0, sobre = null, elegido = null, detalle = null;
  let distBase = 15, primeraVista = true, enfocado = false, ultimoGesto = 0, omitidos = 0, anchoPanel = 0;
  const cam = { x: 0, y: 0, d: 15 }, meta = { x: 0, y: 0, d: 15 }, raton = { x: 0, y: 0 }, giroCam = { x: 0, y: 0 };
  const niebla = { cerca: 1, lejos: 2 };

  const altoVisible = (d) => 2 * d * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  function acotar() {
    meta.d = limitar(meta.d, 6, Math.max(26, distBase * 1.5));
    const v = altoVisible(meta.d), barra = 84 / innerHeight * v;
    const arriba = 2.95 + barra - v / 2, abajo = -(filas - 1) * FILA - .95 + v / 2;
    meta.y = abajo > arriba ? (arriba + abajo) / 2 : limitar(meta.y, abajo, arriba);
    limiteX = Math.max(0, ANCHO / 2 + .9 - altoVisible(meta.d - 2.3) * camara.aspect / 2);
    meta.x = limitar(meta.x, -limiteX, limiteX);
  }

  function medir() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2);
    render.setPixelRatio(dpr); render.setSize(w, h);
    compositor.setPixelRatio(dpr); compositor.setSize(w, h);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    const nueva = limitar((ANCHO / 2 + .9) / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camara.aspect) + 2.2, 11, 32);
    if (Math.abs(meta.d - distBase) < .01) meta.d = nueva;
    distBase = nueva;
    acotar();
  }
  addEventListener('resize', medir);

  /* ---------- Libros ---------- */
  const firma = (l) => JSON.stringify([l.titulo, l.autor, l.color, l.tinta, l.grosor]);
  function poner(l) {
    const viejo = libros.get(l.id), f = firma(l);
    if (viejo?.firma === f) return viejo;
    const malla = crearLibro(l, anisotropia);
    malla.userData.id = l.id;
    if (viejo) { malla.position.copy(viejo.malla.position); malla.rotation.copy(viejo.malla.rotation); malla.scale.copy(viejo.malla.scale); malla.visible = viejo.malla.visible; soltar(viejo.malla); }
    else { malla.scale.setScalar(.001); malla.position.set(meta.x, meta.y, meta.d * .6); }
    escena.add(malla);
    const o = { malla, meta: viejo?.meta ?? null, retardo: 0, firma: f, estante: 0 };
    libros.set(l.id, o);
    return o;
  }

  async function cargar(lista, alProgreso) {
    emblema.visible = true;
    modo = 'carga';
    carga = { total: lista.length, saltar: false, t0: reloj };
    const minimo = calmado.matches ? 0 : 2600, inicio = performance.now();
    for (let i = 0; i < lista.length; i++) {
      const o = poner(lista[i]);
      o.orden = i;
      alProgreso(i + 1, lista.length);
      // Reparte la carga para que el giro no se corte: unos 7 ms de trabajo por cuadro.
      const cuota = carga.saltar || calmado.matches ? 24 : Math.max(1, Math.ceil(lista.length / 130));
      if ((i + 1) % cuota === 0) await new Promise(requestAnimationFrame);
    }
    while (!carga.saltar && performance.now() - inicio < minimo) await new Promise(requestAnimationFrame);
  }

  function entrar() {
    modo = 'biblioteca';
    encendidoDesde = reloj + (calmado.matches ? -9 : .5);
    niebla.cerca = 26; niebla.lejos = 60;
    let i = 0;
    for (const o of libros.values()) { o.retardo = calmado.matches ? 0 : reloj + (i++ / libros.size) * .9; }
  }

  function sincronizar(lista) {
    const ids = new Set(lista.map((l) => l.id));
    for (const [id, o] of libros) if (!ids.has(id)) { soltar(o.malla); libros.delete(id); }
    lista.forEach(poner);
    if (elegido && !ids.has(elegido)) cerrar(true);
  }

  /* ---------- Repisas ---------- */
  function rotulo(texto, color) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), tam = 64;
    const letra = `650 ${tam}px 'Archivo Variable', sans-serif`;
    x.font = letra;
    const w = Math.ceil(x.measureText(texto).width) + 24;
    c.width = w; c.height = 92;
    x.font = letra; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.fillText(texto, 8, 48);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropia;
    const alto = .36, ancho = alto * w / 92;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map, transparent: true, color, depthWrite: false }));
    return { m, ancho };
  }

  function ordenar(grupos, filaPropia, enfocar = false) {
    for (const m of [...repisas.children]) { m.removeFromParent(); m.geometry.dispose(); if (m.material !== muro) { m.material.map?.dispose(); m.material.dispose(); } }
    tubos = [];
    const puestos = new Set(), tramos = [];
    let fila = 0, x = -ANCHO / 2;
    for (const { nombre, color, libros: ls } of grupos) {
      let r = rotulo(nombre, color);
      const total = ls.reduce((s, l) => s + medidas(l).grosor + .012, 0);
      if (x > -ANCHO / 2 && (filaPropia || x + Math.max(r.ancho, Math.min(total, 2.4)) > ANCHO / 2)) { fila++; x = -ANCHO / 2; }
      let desde = x;
      // El rótulo se repite cuando el grupo sigue en otra fila.
      const cortar = () => { r ??= rotulo(nombre, color); tramos.push({ fila, x0: desde, x1: Math.max(x, desde + r.ancho), color, r }); r = null; };
      for (const l of ls) {
        const { grosor, alto } = medidas(l), o = libros.get(l.id);
        if (x + grosor > ANCHO / 2) { cortar(); fila++; x = desde = -ANCHO / 2; }
        o.lugar = { x: x + grosor / 2, y: alto / 2, fila };
        puestos.add(l.id);
        x += grosor + .012;
      }
      cortar();
      x = Math.max(x, tramos.at(-1).x1) + .5;
    }
    filas = fila + 1;
    // Cada fila queda centrada frente a quien mira.
    const fines = [];
    for (const tr of tramos) fines[tr.fila] = Math.max(fines[tr.fila] ?? -ANCHO / 2, tr.x1);
    const corridos = fines.map((fin) => Math.max(0, (ANCHO / 2 - fin) / 2));
    for (const [id, o] of libros) {
      if (puestos.has(id)) {
        const p = enPared(o.lugar.x + corridos[o.lugar.fila], o.lugar.y - o.lugar.fila * FILA, -FONDO / 2);
        o.meta = { ...p, escala: 1 };
      } else if (o.meta) o.meta = { ...o.meta, escala: 0 };
      o.quieto = false;
    }
    const agregar = (g, m) => { const malla = new THREE.Mesh(g, m); malla.receiveShadow = true; repisas.add(malla); return malla; };
    for (let f = 0; f < filas; f++) {
      const y = -f * FILA;
      agregar(tira(-ANCHO / 2 - .4, ANCHO / 2 + .4, -FONDO - .25, .1, y - .12, y), muro);
    }
    const techo = 2.95, suelo = -(filas - 1) * FILA - .6;
    agregar(tira(-ANCHO / 2 - .4, ANCHO / 2 + .4, -FONDO - .3, -FONDO - .2, suelo, techo), muro);
    agregar(tira(-ANCHO / 2 - .4, ANCHO / 2 + .4, -FONDO - .25, .1, techo, techo + .12), muro);
    for (const s of [-1, 1]) { const a = s * (ANCHO / 2 + .46); agregar(tira(a - .08, a + .08, -FONDO - .25, .14, suelo, techo + .12), muro); }
    // Marco de neón alrededor de toda la biblioteca.
    const marco = { m: new THREE.MeshBasicMaterial(), base: new THREE.Color(NEONES[0]), fila: 0, x: 0, fase: .1, rotulo: null, fuerza: 1.5 };
    agregar(tira(-ANCHO / 2 - .55, ANCHO / 2 + .55, .12, .17, techo + .035, techo + .085), marco.m);
    for (const s of [-1, 1]) { const a = s * (ANCHO / 2 + .46); agregar(tira(a - .025, a + .025, .15, .2, suelo, techo + .085), marco.m); }
    marcoNeon = marco;
    for (const tr of tramos) {
      const y = -tr.fila * FILA, base = new THREE.Color(tr.color), corrido = corridos[tr.fila];
      const m = agregar(tira(tr.x0 + corrido, tr.x1 + corrido, .1, .145, y - .085, y - .04), new THREE.MeshBasicMaterial());
      const tubo = { m: m.material, base, fila: tr.fila, x: (tr.x0 + tr.x1) / 2 + corrido, fase: Math.random() * .5, rotulo: null };
      {
        const p = enPared(tr.x0 + corrido + tr.r.ancho / 2, y - .34, .16);
        tr.r.m.position.copy(p); tr.r.m.rotation.y = p.giro;
        repisas.add(tr.r.m);
        tubo.rotulo = tr.r.m.material;
      }
      tubos.push(tubo);
    }
    // Con una búsqueda, la cámara se acerca hasta que los resultados llenan la vista.
    const ancho = Math.max(0, ...fines.map((f) => f + ANCHO / 2));
    if (enfocar && tramos.length) { meta.d = limitar(Math.max((ancho / 2 + 1.5) / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camara.aspect) + 1, filas * FILA * 1.45 + 3.5), 8.5, distBase); meta.x = 0; enfocado = true; }
    else if (enfocado) { meta.d = distBase; meta.x = 0; enfocado = false; }
    if (primeraVista) { primeraVista = false; meta.y = 99; acotar(); Object.assign(cam, meta); } else { meta.y = 99; acotar(); }
  }

  /* ---------- Libro elegido ---------- */
  function elegir(l) {
    const o = libros.get(l.id);
    if (!o) return;
    const anterior = detalle;
    if (elegido && elegido !== l.id) libros.get(elegido).malla.visible = true;
    const malla = crearDetalle(l, anisotropia);
    camara.updateMatrixWorld();
    if (anterior && elegido === l.id) { // mismo libro editado: conserva la posición
      malla.position.copy(anterior.malla.position); malla.rotation.copy(anterior.malla.rotation);
      detalle = { ...anterior, malla, volver: false };
    } else {
      malla.position.copy(camara.worldToLocal(o.malla.position.clone()));
      malla.rotation.y = o.malla.rotation.y;
      detalle = { malla, giro: 0, inclinacion: 0, volver: false, desde: reloj };
    }
    if (anterior) soltar(anterior.malla);
    camara.add(malla);
    o.malla.visible = false;
    elegido = l.id;
    pasar(null);
    // Acerca la repisa del libro para que se entienda de dónde salió.
    if (o.meta) { meta.y = o.meta.y; meta.x = o.meta.x; acotar(); }
  }
  function cerrar(enseguida = false) {
    if (!detalle) return;
    if (enseguida || calmado.matches) terminar(); else detalle.volver = true;
  }
  function terminar() {
    soltar(detalle.malla);
    const o = libros.get(elegido);
    if (o) o.malla.visible = true;
    detalle = null; elegido = null;
  }

  /* ---------- Entrada ---------- */
  const rayo = new THREE.Raycaster(), punto = new THREE.Vector2();
  let arrastre = null, revisar = false;
  function pasar(id, x, y) {
    if (id !== sobre) { if (libros.has(sobre)) libros.get(sobre).quieto = false; if (libros.has(id)) libros.get(id).quieto = false; }
    sobre = id;
    lienzo.style.cursor = id ? 'pointer' : arrastre ? 'grabbing' : 'grab';
    alPasar(id, x, y);
  }
  function apuntar() {
    rayo.setFromCamera(punto, camara);
    const vivos = [];
    for (const o of libros.values()) if (o.malla.visible && o.meta?.escala) vivos.push(o.malla);
    return rayo.intersectObjects(vivos, false)[0]?.object.userData.id ?? null;
  }
  const enPantalla = (e) => punto.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  lienzo.addEventListener('pointerdown', (e) => {
    if (modo === 'carga') { carga.saltar = true; return; }
    if (e.button !== 0) return;
    arrastre = { x: e.clientX, y: e.clientY, mx: meta.x, my: meta.y, movido: false };
    lienzo.setPointerCapture(e.pointerId);
  });
  lienzo.addEventListener('pointermove', (e) => {
    raton.x = e.clientX / innerWidth * 2 - 1; raton.y = 1 - e.clientY / innerHeight * 2;
    enPantalla(e);
    if (modo !== 'biblioteca') return;
    if (arrastre) {
      const dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y;
      if (!arrastre.movido && Math.hypot(dx, dy) < 5) return;
      if (!arrastre.movido) { arrastre.movido = true; pasar(null); alMover(); }
      if (detalle) {
        detalle.giro += (e.movementX || 0) * .009; detalle.inclinacion = limitar(detalle.inclinacion + (e.movementY || 0) * .005, -.7, .7);
        detalle.tocado = true;
      } else {
        const k = altoVisible(meta.d) / innerHeight;
        meta.x = arrastre.mx - dx * k; meta.y = arrastre.my + dy * k; acotar();
      }
      return;
    }
    revisar = { x: e.clientX, y: e.clientY };
  });
  lienzo.addEventListener('pointerup', (e) => {
    const a = arrastre; arrastre = null;
    if (!a || a.movido || modo !== 'biblioteca') { if (modo === 'biblioteca') pasar(null); return; }
    enPantalla(e);
    if (detalle) { alCerrar(); return; }
    const id = apuntar();
    if (id) alElegir(id);
  });
  lienzo.addEventListener('pointercancel', () => { arrastre = null; });
  lienzo.addEventListener('pointerleave', () => { revisar = false; if (!arrastre) pasar(null); });
  let acumulado = 0;
  lienzo.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (modo !== 'biblioteca') return;
    const paso = e.deltaY * (e.deltaMode === 1 ? 32 : 1);
    if (detalle) { // con un libro abierto, la rueda pasa al siguiente
      if (e.ctrlKey || e.metaKey) return;
      acumulado += paso;
      if (Math.abs(acumulado) >= 90) { alElegir(null, Math.sign(acumulado)); acumulado = 0; }
      return;
    }
    alMover();
    if (e.ctrlKey || e.metaKey) acercar(Math.exp(limitar(paso, -120, 120) * .0022), punto);
    else { meta.y -= paso * .0135 * meta.d / 15; if (e.deltaX) meta.x += e.deltaX * .012; acotar(); }
  }, { passive: false });

  /** Cambia la distancia manteniendo fijo lo que está bajo el puntero. */
  function acercar(factor, donde = { x: 0, y: 0 }) {
    const antes = altoVisible(meta.d) / 2;
    meta.d *= factor; meta.d = limitar(meta.d, 6, Math.max(26, distBase * 1.5));
    const despues = altoVisible(meta.d) / 2;
    meta.x += donde.x * camara.aspect * (antes - despues); meta.y += donde.y * (antes - despues);
    acotar();
  }

  /* ---------- Cuadro a cuadro ---------- */
  const v = new THREE.Vector3(), temporal = new THREE.Color();
  function moverLibros(dt) {
    if (modo === 'carga') {
      const t = reloj - carga.t0, n = carga.total;
      for (const o of libros.values()) {
        const f = n > 1 ? o.orden / (n - 1) : .5, a = o.orden * (n > 40 ? .35 : Math.PI * 2 / n) + t * .85;
        const r = 3.9, m = o.malla, h = (f - .5) * 3.4;
        v.set(Math.sin(a) * r + cam.x, cam.y + .45 + h + Math.sign(h || 1) * 1.05 + Math.sin(t * 1.2 + o.orden) * .05, cam.d - 9.5 + Math.cos(a) * r);
        m.position.lerp(v, 1 - Math.exp(-7 * dt));
        m.rotation.set(0, a, Math.sin(a + t) * .12);
        m.scale.setScalar(suave(m.scale.x, .3, 6, dt));
      }
      return;
    }
    for (const [id, o] of libros) {
      if (o.quieto || !o.meta || reloj < o.retardo) continue;
      const m = o.malla, d = o.meta, activo = id === sobre;
      const fuera = activo ? .8 : 0;
      const x = d.x + Math.sin(d.giro) * fuera, z = d.z + Math.cos(d.giro) * fuera, k = calmado.matches ? 60 : activo ? 14 : 5.5;
      m.position.set(suave(m.position.x, x, k, dt), suave(m.position.y, d.y + (activo ? .14 : 0), k, dt), suave(m.position.z, z, k, dt));
      // Vuelve por el camino más corto después de girar en la carga.
      const vueltas = Math.PI * 2, giro = d.giro + Math.round((m.rotation.y - d.giro) / vueltas) * vueltas;
      m.rotation.y = suave(m.rotation.y, giro, k, dt); m.rotation.z = suave(m.rotation.z, 0, k, dt);
      m.rotation.x = suave(m.rotation.x, activo ? .07 : 0, k, dt);
      m.scale.setScalar(suave(m.scale.x, Math.max(d.escala, .001), k * 1.3, dt));
      if (id !== elegido) m.visible = d.escala > 0 || m.scale.x > .02;
      o.quieto = Math.abs(m.position.x - x) + Math.abs(m.position.y - d.y - (activo ? .14 : 0)) + Math.abs(m.position.z - z) + Math.abs(m.rotation.y - giro) + Math.abs(m.scale.x - d.escala) < .002;
    }
  }

  function moverDetalle(dt) {
    if (!detalle) return;
    const m = detalle.malla, k = calmado.matches ? 60 : 6;
    if (detalle.volver) {
      const o = libros.get(elegido);
      if (!o?.meta) { terminar(); return; }
      v.copy(o.malla.position); camara.worldToLocal(v);
      m.position.lerp(v, 1 - Math.exp(-9 * dt));
      m.rotation.set(suave(m.rotation.x, 0, 9, dt), suave(m.rotation.y, o.malla.rotation.y, 9, dt), 0);
      if (m.position.distanceTo(v) < .06) terminar();
      return;
    }
    const d = 5, medio = altoVisible(d) / 2 * camara.aspect;
    v.set(-medio * anchoPanel / innerWidth, -.03, -d);
    m.position.lerp(v, 1 - Math.exp(-k * dt));
    const vaiven = detalle.tocado || calmado.matches ? 0 : Math.sin((reloj - detalle.desde) * .7) * .16;
    m.rotation.set(suave(m.rotation.x, detalle.inclinacion + .05, k, dt), suave(m.rotation.y, -Math.PI / 2 + .52 + vaiven + detalle.giro, k, dt), 0);
  }

  function encender() {
    const t = reloj - encendidoDesde;
    for (const tubo of marcoNeon ? [marcoNeon, ...tubos] : tubos) {
      // Todos los colores brillan igual aunque el ojo vea más el verde que el rosado.
      tubo.fuerza ??= 1.25 / (.2126 * tubo.base.r + .7152 * tubo.base.g + .0722 * tubo.base.b);
      // Parpadeo de neón al prenderse, una sola vez.
      const x = t - tubo.fase;
      const f = x < 0 ? 0 : x > .55 || calmado.matches ? 1 : (Math.sin(x * 70) > -.2 ? .25 + x : .05);
      const n = f * (detalle && !detalle.volver ? .45 : 1);
      tubo.m.color.copy(tubo.base).multiplyScalar(tubo.fuerza * n);
      tubo.rotulo?.color.copy(tubo.base).lerp(temporal.set('#ffffff'), .45).multiplyScalar(1.12 * n);
    }
    // Las luces reales acompañan a los tubos más cercanos a la vista.
    const cercanos = tubos.map((x) => [Math.abs(-x.fila * FILA + 1 - cam.y) + Math.abs(x.x - cam.x) * .35, x]).sort((a, b) => a[0] - b[0]);
    focos.forEach((l, i) => {
      const x = cercanos[i]?.[1];
      if (!x || modo !== 'biblioteca') { l.intensity = 0; return; }
      const p = enPared(x.x, -x.fila * FILA - .1, 1.9);
      l.position.set(p.x, p.y, p.z); l.color.copy(x.base); l.intensity = 2.2 * Math.min(1, Math.max(0, t - x.fase));
    });
  }

  const cronometro = new THREE.Timer();
  for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(e, () => { ultimoGesto = reloj; }, { passive: true, capture: true });
  function cuadro(ahora) {
    // En reposo basta con menos cuadros: ahorra energía y ruido del ventilador.
    if (modo === 'biblioteca' && reloj - ultimoGesto > 4 && reloj - encendidoDesde > 4 && ++omitidos % 3) return;
    cronometro.update(ahora);
    const dt = Math.min(cronometro.getDelta(), .05);
    reloj += dt;
    const k = calmado.matches ? 60 : 7;
    for (const e of ['x', 'y', 'd']) cam[e] = suave(cam[e], meta[e], k, dt);
    const quieto = calmado.matches ? 0 : 1;
    giroCam.x = suave(giroCam.x, raton.x * .45 * quieto, 3, dt); giroCam.y = suave(giroCam.y, raton.y * .28 * quieto, 3, dt);
    camara.position.set(cam.x + giroCam.x, cam.y + giroCam.y, cam.d);
    camara.lookAt(cam.x, cam.y, 0);
    camara.updateMatrixWorld();
    sol.position.set(cam.x - 5, cam.y + 6, 13); sol.target.position.set(cam.x, cam.y, 0);

    const conLibro = detalle && !detalle.volver, enCarga = modo !== 'biblioteca';
    const cerca = enCarga ? cam.d - 6 : conLibro ? cam.d * .55 : 30, lejos = enCarga ? cam.d - 3 : conLibro ? cam.d * 1.5 : 60;
    niebla.cerca = suave(niebla.cerca, cerca, 4, dt); niebla.lejos = suave(niebla.lejos, lejos, 4, dt);
    escena.fog.near = niebla.cerca; escena.fog.far = Math.max(niebla.lejos, niebla.cerca + .1);

    if (emblema.visible) {
      emblema.position.set(cam.x, cam.y + .5, cam.d - 9.5);
      emblema.rotation.y = calmado.matches ? 0 : reloj * .85;
      if (!enCarga) { const e = suave(emblema.scale.x, 0, 7, dt); emblema.scale.set(e, -e, e); if (e < .0001) emblema.visible = false; }
    }
    repisas.visible = !enCarga;
    if (revisar && !arrastre && !detalle && modo === 'biblioteca') { pasar(apuntar(), revisar.x, revisar.y); revisar = false; }
    moverLibros(dt);
    moverDetalle(dt);
    encender();
    const s = libros.get(sobre);
    luzLibro.intensity = suave(luzLibro.intensity, s ? 1.6 : 0, 10, dt);
    if (s) luzLibro.position.copy(s.malla.position).add(v.set(Math.sin(s.meta.giro) * 1.7, .3, Math.cos(s.meta.giro) * 1.7));
    polvo.position.set(cam.x * .6, cam.y, 0); if (!calmado.matches) polvo.rotation.z = reloj * .008;
    compositor.render(dt);
  }
  medir();
  render.setAnimationLoop(cuadro);

  return {
    cargar, entrar, sincronizar, ordenar, elegir, cerrar, acercar,
    saltar: () => { if (carga) carga.saltar = true; },
    inicio: () => { meta.d = distBase; meta.x = 0; meta.y = 99; acotar(); },
    desplazar: (x, y) => { meta.x += x; meta.y += y; acotar(); },
    panel: (px) => { anchoPanel = px; },
    info: () => ({ ...render.info.render, texturas: render.info.memory.textures, cam: { ...cam }, filas }),
    /** Posición en pantalla de un libro (para pruebas). */
    donde: (id) => { const p = libros.get(id)?.malla.position.clone().project(camara); return p && [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; },
  };
}
