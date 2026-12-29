import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import logo from './logo.svg?raw';
import { crearBaul, materialesBaul } from './baul.js';
import { holguras, medidas as medidasDe } from './inventario.js';
import { CIERRE, ESPERA, LLEGADA, cierre, encendido, llegada, turno } from './entrada.js';
import { FONDO, crearDetalle, crearLibro, soltar } from './libro3d.js';

export const NEONES = ['#4fb4ff', '#ff6fa8', '#ffb347', '#5ff0c0', '#a98bff', '#ff7a5c'];
/** Cuánto trabajo se le pide a la tarjeta gráfica. `nitidez` es el tope de píxeles por punto y `minimo`, el piso aunque la pantalla pida menos. */
const GRAFICOS = {
  alta: { nitidez: 2, minimo: 1.5, muestras: 4, resplandor: true, sombras: 2048, luces: 6, polvo: true },
  media: { nitidez: 1.3, muestras: 2, resplandor: true, sombras: 1024, luces: 3, polvo: true },
  fluida: { nitidez: 1.25, muestras: 4, resplandor: false, sombras: 0, luces: 2, polvo: false },
};
export const NIVELES = Object.keys(GRAFICOS);
const RESPLANDOR = .36;
const HOLGURA = 16; // ms por cuadro: lo justo para llegar a 60 cuadros por segundo con algo de margen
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

export function crearEscena(contenedor, { alElegir, alPasar, alMover, alCerrar, alSoltar, alVoltear, alBajar, alBaul, alSobreBaul, alAbrirBaul, ocupado, graficos, mueble = 'neon' }) {
  let nivel = GRAFICOS[graficos] ?? GRAFICOS.alta;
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

  const ambiente = new THREE.HemisphereLight('#9fc2ff', '#1a1030', .75);
  escena.add(ambiente);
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
  const brillo = new UnrealBloomPass(new THREE.Vector2(1, 1), RESPLANDOR, .5, 1.05);
  compositor.addPass(new RenderPass(escena, camara));
  compositor.addPass(brillo);
  compositor.addPass(new OutputPass());
  // El neón es tan intenso que las muestras no alcanzan a suavizar su borde: se repasa con el brillo ya ajustado.
  compositor.addPass(new SMAAPass());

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
  // El librero claro: melamina blanca y puertas de vidrio. Las luces de sus repisas son cálidas.
  const blanco = new THREE.MeshStandardMaterial({ color: '#dfe3e8', roughness: .7, metalness: 0 }), vidrio = new THREE.MeshBasicMaterial({ map: reflejos(), transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, side: THREE.DoubleSide }), tirador = new THREE.MeshStandardMaterial({ color: '#b9c0c9', roughness: .3, metalness: .8 });
  const compartidos = new Set([muro, blanco, vidrio, tirador]), CALIDA = new THREE.Color('#ffe6c7');
  const luzBaul = new THREE.PointLight('#ffc67a', 0, 7, 1.4);
  let baul = null, matBaul = null, sobreBaul = false, baulVisto = false, soltado = 0;
  escena.add(luzBaul);
  let bajoVista = -.95, margen = .9, cumbre = 0, bajo = false;
  let ultimoPunto = null, pestanas = [], sobrePestana = null, tubos = [], marcoNeon = null, filas = 1, alturas = [0], techo = 2.95, vano = ANCHO, movible = false, deFrente = false, encendidoDesde = 0, limiteX = 0, general = 0, corrido = 0;
  let modo = 'inicio', carga = null, reloj = 0, sobre = null, elegido = null, detalle = null;
  let distBase = 15, primeraVista = true, enfocado = false, ultimoGesto = 0, omitidos = 0, anchoPanel = 0;
  const cam = { x: 0, y: 0, d: 15 }, meta = { x: 0, y: 0, d: 15 }, raton = { x: 0, y: 0 }, giroCam = { x: 0, y: 0 };
  const niebla = { cerca: 1, lejos: 2 };
  let aclara = null; // desde cuándo se está mostrando el mueble

  const altoVisible = (d) => 2 * d * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  function acotar() {
    meta.d = limitar(meta.d, 6, Math.max(26, distBase * 1.5, general));
    const v = altoVisible(meta.d), barra = 112 / innerHeight * v;
    const arriba = techo + barra - v / 2, 
      // Con baúl, su base queda justo encima de los botones de abajo. Está más cerca que la pared, así que se ve más grande.
      abajo = baul ? baul.y + v / 2 * (1 - 308 / innerHeight) * (1 - 2.65 / meta.d) : bajoVista + v / 2;
    cumbre = abajo > arriba ? (arriba + abajo) / 2 : arriba;
    meta.y = abajo > arriba ? cumbre : limitar(meta.y, abajo, arriba);
    limiteX = Math.max(0, vano / 2 + .9 - altoVisible(meta.d - 2.3) * camara.aspect / 2);
    meta.x = limitar(meta.x, -limiteX, limiteX);
  }

  function medir() {
    const w = innerWidth, h = innerHeight, dpr = Math.max(Math.min(devicePixelRatio, nivel.nitidez), nivel.minimo ?? 0);
    render.setPixelRatio(dpr); render.setSize(w, h);
    compositor.setPixelRatio(dpr); compositor.setSize(w, h);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    encuadrar();
  }
  /** Distancia a la que el mueble llena la ventana. */
  function encuadrar() {
    const nueva = limitar((vano / 2 + margen) / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camara.aspect) + 2.2, 11, 32);
    if (Math.abs(meta.d - distBase) < .01) meta.d = nueva;
    distBase = nueva;
    acotar();
  }
  addEventListener('resize', medir);
  function aplicarGraficos() {
    brillo.enabled = nivel.resplandor;
    polvo.visible = nivel.polvo;
    sol.castShadow = nivel.sombras > 0;
    if (nivel.sombras) sol.shadow.mapSize.set(nivel.sombras, nivel.sombras);
    sol.shadow.map?.dispose(); sol.shadow.map = null; // se vuelve a crear del tamaño nuevo
    focos.forEach((l, i) => { l.visible = i < nivel.luces; }); luzBaul.visible = nivel.luces > 2;
    for (const r of [compositor.renderTarget1, compositor.renderTarget2]) { r.samples = nivel.muestras; r.dispose(); }
    medir();
  }

  /* ---------- Libros ---------- */
  let engrosar = new Map(); // id -> factor con que su repisa queda llena
  const medidas = (l) => { const m = medidasDe(l); m.grosor *= engrosar.get(l.id) ?? 1; return m; };
  const firma = (l) => JSON.stringify([l.titulo, l.autor, l.color, l.tinta, l.grosor, l.portada, engrosar.get(l.id)]);
  const filaDe = new Map(); // fila -> tramo que ocupa
  const PILAS = ['izquierda', 'centro', 'derecha'];
  function poner(l, conTapa = false) {
    const viejo = libros.get(l.id), f = firma(l);
    if (viejo?.firma === f && (viejo.conTapa || !conTapa)) { viejo.libro = l; return viejo; }
    const malla = crearLibro(l, anisotropia, conTapa, medidas(l));
    malla.userData.id = l.id;
    if (viejo) { malla.position.copy(viejo.malla.position); malla.rotation.copy(viejo.malla.rotation); malla.scale.copy(viejo.malla.scale); malla.visible = viejo.malla.visible; soltar(viejo.malla); }
    else { malla.scale.setScalar(.001); malla.position.set(meta.x, meta.y, meta.d * .6); }
    escena.add(malla);
    const o = { malla, meta: viejo?.meta ?? null, retardo: 0, firma: f, conTapa, libro: l, orden: viejo?.orden, entra: viejo?.entra ?? 0, parte: viejo?.parte ?? 0 };
    libros.set(l.id, o);
    return o;
  }

  async function cargar(lista, alProgreso) {
    emblema.visible = true; engrosar = holguras(lista, ANCHO);
    modo = 'carga';
    carga = { total: lista.length, saltar: false, t0: reloj, vista: { ...cam } };
    const minimo = calmado.matches ? 0 : 2600, inicio = performance.now();
    let t0 = inicio;
    for (let i = 0; i < lista.length; i++) {
      const o = poner(lista[i]);
      o.orden = i;
      alProgreso(i + 1, lista.length);
      // Reparte la carga para que el giro no se corte: pocos ms de trabajo por cuadro, sea cual sea el equipo.
      if (performance.now() - t0 > (carga.saltar || calmado.matches ? 60 : 5)) { await new Promise(requestAnimationFrame); t0 = performance.now(); }
    }
    while (!carga.saltar && performance.now() - inicio < minimo) await new Promise(requestAnimationFrame);
  }

  /** El giro se cierra primero; el mueble aparece recién cuando ya no queda nada en el aire. */
  function entrar() {
    if (calmado.matches || !libros.size) { mostrar(); return; }
    modo = 'cierre'; carga.cierra = reloj;
  }
  function mostrar() {
    modo = 'biblioteca';
    Object.assign(cam, { x: meta.x, y: meta.y, d: meta.d }); // el cambio de encuadre no se ve: la escena está vacía
    encendidoDesde = reloj + (calmado.matches ? -9 : .15);
    if (calmado.matches) { niebla.cerca = 26; niebla.lejos = 60; } else aclara = reloj; // el mueble sale de la oscuridad
    emblema.visible = false;
    const arriba = calmado.matches ? 0 : alturas.findIndex((y) => y < meta.y + altoVisible(meta.d) / 2);
    for (const o of libros.values()) {
      o.retardo = 0; o.quieto = false;
      if (calmado.matches || !o.meta) continue;
      o.malla.scale.setScalar(.001); o.malla.visible = false;
      if (o.meta.escala && o.lugar) o.entra = reloj + .12 + turno(o.lugar.x / ANCHO + .5, o.lugar.fila - arriba);
      else if (o.meta.x !== undefined) { o.malla.position.set(o.meta.x, o.meta.y, o.meta.z); o.malla.rotation.set(0, o.meta.giro + o.meta.frente, o.meta.vuelco); }
    }
  }

  function sincronizar(lista) {
    const ids = new Set(lista.map((l) => l.id));
    for (const [id, o] of libros) if (!ids.has(id)) { soltar(o.malla); libros.delete(id); }
    engrosar = holguras(lista, ANCHO);
    lista.forEach((l) => poner(l));
    if (elegido && !ids.has(elegido)) cerrar(true);
  }

  /* ---------- Repisas ---------- */
  function rotulo(texto, color) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), tam = 64;
    const letra = `650 ${tam}px 'Archivo Variable', sans-serif`;
    x.font = letra;
    const w = Math.ceil(x.measureText(texto).width) + 24;
    const etiqueta = mueble === 'claro'; // sobre blanco va en una etiqueta, para que se lea también en la sombra
    c.width = w; c.height = 92;
    if (etiqueta) { x.fillStyle = '#f8fafd'; x.beginPath(); x.roundRect(0, 4, w, 84, 14); x.fill(); }
    x.font = letra; x.textBaseline = 'middle'; x.fillStyle = etiqueta ? '#1c2a45' : '#fff';
    x.fillText(texto, 12, 48);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropia;
    const alto = .36, ancho = alto * w / 92;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map, transparent: true, color, depthWrite: false }));
    return { m, ancho };
  }
  /** Pestaña de neón de una repisa con dos filas. La flecha dice hacia dónde se mueve: los de atrás suben, los de adelante vuelven. */
  function pestana({ clave, texto, atras }, color) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), letra = "650 50px 'Archivo Variable', sans-serif";
    x.font = letra;
    const w = Math.ceil(x.measureText(texto).width) + 132;
    c.width = w; c.height = 108;
    x.font = letra; x.textBaseline = 'middle'; x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round';
    x.beginPath(); x.roundRect(6, 6, w - 12, 96, 48); if (mueble === 'claro') { x.fillStyle = '#f8fafd'; x.fill(); x.fillStyle = '#1c2a45'; x.strokeStyle = '#1c2a45'; x.stroke(); } else { x.globalAlpha = .16; x.fill(); x.globalAlpha = 1; x.stroke(); }
    x.lineWidth = 8; x.beginPath();
    const s = atras ? 1 : -1; x.moveTo(40, 54 - 9 * s); x.lineTo(56, 54 + 9 * s); x.lineTo(72, 54 - 9 * s); x.stroke();
    x.fillText(texto, 94, 57);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropia;
    const alto = .44, ancho = alto * w / 108, m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map, transparent: true, color, depthWrite: false }));
    m.userData.clave = clave;
    return { m, ancho };
  }

  /** Acuesta cada pila sobre los libros de pie que tiene debajo. Devuelve hasta dónde llega. */
  function apilar(pilas, parados, desde, hasta, fila) {
    let x = desde;
    pilas.forEach((ls, i) => {
      if (!ls.length) return;
      const largo = Math.max(...ls.map((l) => medidas(l).alto));
      x = Math.max(x, [desde, (desde + hasta - largo) / 2, hasta - largo][i]);
      let y = Math.max(0, ...parados.filter((p) => p.x1 > x && p.x0 < x + largo).map((p) => p.alto));
      for (const l of ls.toReversed()) {
        const { grosor, alto } = medidas(l);
        libros.get(l.id).lugar = { x: x + (i === 0 ? alto / 2 : i === 1 ? largo / 2 : largo - alto / 2), y: y + grosor / 2 + .006, fila, tope: y + grosor, acostado: true };
        y += grosor + .012;
      }
      x += largo + .1;
    });
    return x;
  }

  /** Dibuja las tapas que faltan, de a pocas por cuadro para no cortar el movimiento. */
  let sinTapa = [];
  function dibujarTapas() {
    const t0 = performance.now();
    while (sinTapa.length && performance.now() - t0 < 6) {
      const o = libros.get(sinTapa.shift());
      if (o && !o.conTapa) poner(o.libro, true).malla.visible = o.malla.visible;
    }
  }

  /** Un marcapáginas que asoma del lomo señala los libros que cambian de repisa. Viaja con el libro. */
  let telaCinta = null;
  function ponerCinta(o, si) {
    if (!si) { o.cinta?.removeFromParent(); o.cinta = null; return; }
    if (o.cinta?.parent === o.malla) return;
    if (!telaCinta) { telaCinta = { g: new THREE.BoxGeometry(.055, .26, .014), m: new THREE.MeshBasicMaterial({ color: '#e8952e' }) }; compartidos.add(telaCinta.m); }
    const { grosor, alto } = medidas(o.libro);
    o.cinta = new THREE.Mesh(telaCinta.g, telaCinta.m);
    o.cinta.position.set(grosor / 2 - .07, alto / 2 - .03, FONDO / 2 + .012);
    o.malla.add(o.cinta);
  }

  function ordenar(grupos, { portadas = false, filaPropia = false, enfocar = false, conPilas = false, fijo = false, vuelo = null, quedar = false, aparte = null, marcados = null } = {}) {
    for (const x of [...repisas.children]) { x.removeFromParent(); x.traverse((m) => { m.geometry?.dispose(); if (m.material && !compartidos.has(m.material)) { m.material.map?.dispose(); m.material.dispose(); } }); }
    const claro = mueble === 'claro', tabla = claro ? blanco : muro;
    tubos = []; pestanas = []; sobrePestana = null;
    const vista = { ...meta }, vanoAntes = vano, vuelven = new Set(), escondidos = [];
    const puestos = new Set(), tramos = [], ancho3d = (l) => (portadas ? FONDO : medidas(l).grosor), aire = portadas ? .34 : .012;
    let fila = 0, x = -ANCHO / 2;
    for (const { nombre, color, libros: todos, ocultos = [], pestana: tira2 } of grupos) {
      let pest = tira2 && pestana(tira2, color);
      const alEmpezar = filaPropia && x > -ANCHO / 2 ? fila + 1 : fila;
      let pilas = conPilas ? PILAS.map((p) => todos.filter((l) => l.posicion === p)) : [];
      let ls = conPilas ? todos.filter((l) => !l.posicion || l.posicion === 'atras') : todos;
      let r = rotulo(nombre, color);
      let total = ls.reduce((s, l) => s + ancho3d(l) + aire, 0);
      const conPila = pilas.some((p) => p.length) && total <= ANCHO;
      if (!conPila) { pilas = []; ls = todos; } // no cabe en una fila: todos de pie
      else total = Math.max(total, pilas.filter((p) => p.length).length * 2.7);
      if (x > -ANCHO / 2 && (filaPropia || x + Math.max(r.ancho, conPila ? total : Math.min(total, portadas ? 5.9 : 2.4)) > ANCHO / 2)) { fila++; x = -ANCHO / 2; }
      const parados = [];
      let desde = x;
      // El rótulo se repite cuando el grupo sigue en otra fila.
      const cortar = () => { r ??= rotulo(nombre, color); tramos.push({ fila, x0: desde, x1: Math.max(x, desde + r.ancho + (pest ? pest.ancho + .3 : 0)), color, r, pest }); r = pest = null; };
      for (const l of ls) {
        const { alto } = medidas(l), grosor = ancho3d(l), o = libros.get(l.id);
        if (x + grosor > ANCHO / 2) { cortar(); fila++; x = desde = -ANCHO / 2; }
        o.lugar = { x: x + grosor / 2, y: alto / 2, fila, tope: alto };
        parados.push({ x0: x, x1: x + grosor, alto });
        puestos.add(l.id);
        x += grosor + aire;
      }
      if (conPila) { x = Math.max(x, apilar(pilas, parados, desde, x, fila)); pilas.flat().forEach((l) => puestos.add(l.id)); }
      cortar();
      // La repisa guarda el alto de la fila que no se ve: al cambiar de fila, las demás no se mueven.
      if (tira2) { escondidos.push({ ls: ocultos, fila: alEmpezar, atras: !tira2.atras }); if (quedar) todos.forEach((l) => vuelven.add(l.id)); }
      x = Math.max(x, tramos.at(-1).x1) + .5;
    }
    filas = fila + 1;
    // Cada fila es tan alta como lo que sostiene.
    const libres = Array(filas).fill(FILA);
    for (const id of puestos) { const { fila: f, tope } = libros.get(id).lugar; libres[f] = Math.max(libres[f], tope + 1.1); }
    for (const { ls, fila: f } of escondidos) for (const l of ls) libres[f] = Math.max(libres[f], (libros.get(l.id).lugar?.tope ?? medidas(l).alto) + 1.1);
    techo = libres[0] - .4;
    alturas = [0];
    for (let f = 1; f < filas; f++) alturas[f] = alturas[f - 1] - libres[f];
    filaDe.clear();
    for (const tr of tramos) filaDe.set(tr.fila, { x0: Math.min(tr.x0, filaDe.get(tr.fila)?.x0 ?? 99), x1: tr.x1 });
    // Cada fila queda centrada frente a quien mira.
    const fines = [];
    for (const tr of tramos) fines[tr.fila] = Math.max(fines[tr.fila] ?? -ANCHO / 2, tr.x1);
    // El mueble se ajusta a la fila más larga cuando muestra la repisa real.
    vano = conPilas ? limitar(Math.max(0, ...fines.map((f) => f + ANCHO / 2)) - .5, 8, ANCHO) : ANCHO;
    if (quedar) vano = Math.max(vano, vanoAntes); // el mueble no cambia de ancho al mirar detrás
    movible = conPilas && !fijo; margen = conPilas ? (claro ? 1.5 : .6) : .9;
    // Las portadas piden luz más blanca y menos reflejo de neón para conservar sus colores.
    deFrente = portadas; sol.intensity = portadas ? 2.7 : fijo ? 2.3 : 1.5; ambiente.intensity = portadas || fijo ? 1.25 : .75;
    if (claro && portadas) { sol.intensity = 1.7; ambiente.intensity = .85; } // el blanco devuelve mucha más luz
    const suelo = alturas.at(-1) - .6, enBaul = new Set(aparte?.libros.map((l) => l.id));
    if (aparte) ponerBaul(aparte, suelo); else baul = null;
    bajoVista = baul ? baul.y - .9 : alturas.at(-1) - .95;
    encuadrar();
    const corridos = fines.map((fin) => Math.max(0, (ANCHO / 2 - fin) / 2));
    for (const [id, o] of libros) { ponerCinta(o, !!marcados?.has(id)); if (!vuelo && o.vuelo) { o.vuelo = null; o.retardo = 0; } } // un orden nuevo corta el vuelo anterior
    const aLaVista = new Set([...libros].filter(([, o]) => o.meta?.escala).map(([id]) => id));
    for (const [id, o] of libros) {
      if (puestos.has(id)) {
        const p = enPared(o.lugar.x + corridos[o.lugar.fila], o.lugar.y + alturas[o.lugar.fila], portadas ? -.45 : -FONDO / 2);
        // De frente, apenas girado para que se vea el lomo.
        o.meta = { ...p, escala: 1, frente: portadas ? -Math.PI / 2 + .13 : 0, vuelco: o.lugar.acostado ? Math.PI / 2 : 0 };
        // Los de atrás salen del fondo; los de adelante suben desde abajo.
        if (vuelven.has(id) && o.malla.scale.x < .05) {
          o.malla.position.set(p.x, p.y - (o.libro.posicion === 'atras' ? 0 : 1.7), p.z + (o.libro.posicion === 'atras' ? -.5 : .8));
          o.malla.rotation.set(0, p.giro, o.meta.vuelco); o.retardo = reloj + .16 + (o.lugar.x + ANCHO / 2) * .012;
        }
      } else if (o.meta && !enBaul.has(id)) o.meta = { ...o.meta, escala: 0 };
      o.quieto = false; if (o.parte) o.entra = o.parte = 0; // reordenar a mitad de camino: sigue desde donde va
    }
    for (const { ls, fila: f, atras } of escondidos) for (const l of ls) {
      const o = libros.get(l.id), d = o.meta?.x === undefined ? { ...enPared(0, medidas(l).alto / 2 + alturas[f], -FONDO), frente: 0, vuelco: 0 } : o.meta;
      // Los de adelante se deslizan hacia abajo; los de atrás se hunden en la repisa.
      const sale = aLaVista.has(l.id);
      o.meta = { ...d, y: d.y - (sale && !atras ? 1.7 : 0), z: d.z + (sale ? (atras ? -.5 : .8) : 0), escala: 0, sale };
      if (sale && quedar) o.retardo = reloj + (o.malla.position.x + ANCHO / 2) * .012;
    }
    if (vuelo && !calmado.matches) volar(grupos, vuelo);
    const agregar = (g, m) => { const malla = new THREE.Mesh(g, m); malla.receiveShadow = true; repisas.add(malla); return malla; };
    for (let f = 0; f < filas; f++) {
      const y = alturas[f];
      agregar(tira(-vano / 2 - .4, vano / 2 + .4, -FONDO - .25, .1, y - .12, y), tabla);
    }
    agregar(tira(-vano / 2 - .4, vano / 2 + .4, -FONDO - .3, -FONDO - .2, suelo, techo), tabla);
    agregar(tira(-vano / 2 - .4, vano / 2 + .4, -FONDO - .25, .1, techo, techo + .12), tabla);
    for (const s of [-1, 1]) { const a = s * (vano / 2 + .46); agregar(tira(a - .08, a + .08, -FONDO - .25, .14, suelo, techo + .12), tabla); }
    marcoNeon = null;
    if (claro) { agregar(tira(-vano / 2 - .4, vano / 2 + .4, -FONDO - .25, .06, suelo - .12, suelo + .1), tabla); if (conPilas) for (const s of [-1, 1]) repisas.add(puerta(s, suelo, techo + .12)); }
    // Marco de neón alrededor de toda la biblioteca.
    if (!claro) {
    const marco = { m: new THREE.MeshBasicMaterial(), base: new THREE.Color(NEONES[0]), x: 0, fase: .1, rotulo: null, fuerza: 1.5 };
    agregar(tira(-vano / 2 - .55, vano / 2 + .55, .12, .17, techo + .035, techo + .085), marco.m);
    for (const s of [-1, 1]) { const a = s * (vano / 2 + .46); agregar(tira(a - .025, a + .025, .15, .2, suelo, techo + .085), marco.m); }
    marcoNeon = marco;
    }
    for (const tr of tramos) {
      const y = alturas[tr.fila], base = new THREE.Color(tr.color), corrido = corridos[tr.fila];
      const m = !claro && agregar(tira(tr.x0 + corrido, tr.x1 + corrido, .1, .145, y - .085, y - .04), new THREE.MeshBasicMaterial());
      const tubo = { m: m ? m.material : null, base: claro ? CALIDA : base, y, x: (tr.x0 + tr.x1) / 2 + corrido, fase: .2 + Math.min(tr.fila, 6) * .08, rotulo: null }; // de arriba abajo
      {
        const p = enPared(tr.x0 + corrido + tr.r.ancho / 2, y - .34, .16);
        tr.r.m.position.copy(p); tr.r.m.rotation.y = p.giro;
        repisas.add(tr.r.m);
        tubo.rotulo = tr.r.m.material;
        if (tr.pest) {
          const q = enPared(tr.x0 + corrido + tr.r.ancho + .3 + tr.pest.ancho / 2, y - .34, .17), m = tr.pest.m;
          m.position.copy(q); m.rotation.y = q.giro; repisas.add(m); pestanas.push(m); tubo.pestana = m;
        }
      }
      tubos.push(tubo);
    }
    sinTapa = portadas ? [...puestos].filter((id) => !libros.get(id).conTapa) : [];
    // Con una búsqueda, la cámara se acerca hasta que los resultados llenan la vista.
    const ancho = Math.max(0, ...fines.map((f) => f + ANCHO / 2));
    if (llevado && !puestos.has(llevado)) dejar();
    if (quedar || reloj < soltado) { soltado = 0; Object.assign(meta, vista); acotar(); return; } // se mira la misma repisa: la vista no se mueve
    if (enfocar && tramos.length) { meta.d = limitar(Math.max((ancho / 2 + 1.5) / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camara.aspect) + 1, (techo - bajoVista - .55) * 1.45 + 3.5), 8.5, distBase); meta.x = 0; enfocado = true; }
    else if (enfocado) { meta.d = distBase; meta.x = 0; enfocado = false; }
    if (primeraVista) { primeraVista = false; meta.y = 99; acotar(); Object.assign(cam, meta); } else { meta.y = 99; acotar(); }
  }

  /* ---------- Baúl: al pie del librero, es la entrada a lo que no está en él (cofre.js muestra lo de adentro) ---------- */
  function ponerBaul({ nombre, libros: ls }, suelo) {
    matBaul ??= materialesBaul(render);
    for (const m of Object.values(matBaul)) compartidos.add(m);
    const y = suelo - 4.2, p = enPared(0, y, 1.5), ancho = Math.min(6.4, vano - 2); // delante del librero, para que la tapa abierta no quede debajo
    baul = { ...crearBaul({ ancho, nombre, mat: matBaul, claro: mueble === 'claro' }), y, p, a: baul?.a ?? 0, va: 0, abierto: baul?.abierto ?? false, cierra: baul?.cierra ?? 0 };
    baul.grupo.position.set(p.x, p.y, p.z); repisas.add(baul.grupo); baul.mover(baul.a, reloj);
    // Los libros esperan adentro, sin verse: salen de ahí al elegirlos.
    for (const { id } of ls) {
      const o = libros.get(id);
      o.lugar = { x: 0, y: 0, baul: true };
      o.meta = { ...p, y: y + 1, escala: 0, frente: 0, vuelco: 0 };
      if (o.malla.scale.x < .05) o.malla.position.set(p.x, y + 1, p.z);
    }
  }
  function apuntarBaul() {
    if (!baul || general) return false;
    rayo.setFromCamera(punto, camara);
    return rayo.intersectObject(baul.zona, false).length > 0;
  }
  function moverBaul(dt) {
    const visto = !!baul && !general && !detalle && modo === 'biblioteca' && meta.y - altoVisible(meta.d) / 2 < baul.y + .5;
    if (visto !== baulVisto) alBaul?.(baulVisto = visto);
    luzBaul.intensity = baul ? Math.min(1, baul.a) ** 2 * 3.2 : 0;
    if (!baul) return;
    if (baul.cierra && reloj > baul.cierra) { baul.cierra = 0; baul.abierto = false; }
    const hacia = baul.abierto ? 1 : sobreBaul && !detalle ? .1 : 0;
    if (calmado.matches) { baul.a = suave(baul.a, hacia, 30, dt); baul.va = 0; }
    else {
      baul.va += ((hacia - baul.a) * (hacia < baul.a ? 46 : 60) - baul.va * 9.5) * dt; baul.a += baul.va * dt;
      if (baul.a < 0) { baul.a = 0; baul.va *= -.28; } // la tapa rebota apenas al caer
    }
    if (Math.abs(baul.va) > .01) ultimoGesto = Math.max(ultimoGesto, reloj - 3);
    baul.mover(baul.a, calmado.matches ? 0 : reloj);
    luzBaul.position.set(baul.p.x, baul.p.y + 1.5, baul.p.z - .75);
  }

  /** Vidrio casi invisible con dos reflejos en diagonal. */
  function reflejos() {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 128; c.height = 512;
    x.fillStyle = '#070d18'; x.fillRect(0, 0, 128, 512);
    x.fillStyle = '#111b2d';
    for (const [y, a] of [[90, 70], [185, 22], [370, 46]]) { x.beginPath(); x.moveTo(0, y + 90); x.lineTo(128, y); x.lineTo(128, y + a); x.lineTo(0, y + 90 + a); x.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
  }
  /** Puerta abierta hacia afuera: marco delgado, vidrio y tirador. */
  function puerta(s, y0, y1) {
    const g = new THREE.Group(), w = vano / 2 + .4, alto = y1 - y0, l = .3, x = s * (vano / 2 + .54), p = enPared(x, (y0 + y1) / 2, .2);
    const pieza = (an, al, fo, px, py, pz, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(an, al, fo), m); q.position.set(-s * px, py, pz); q.receiveShadow = true; g.add(q); };
    for (const px of [l / 2, w - l / 2]) pieza(l, alto, .12, px, 0, 0, blanco);
    for (const py of [alto / 2 - l / 2, l / 2 - alto / 2]) pieza(w - l * 2, l, .12, w / 2, py, 0, blanco);
    pieza(w - l * 2, alto - l * 2, .03, w / 2, 0, 0, vidrio); pieza(.09, .5, .16, w - l / 2, 0, .1, tirador);
    g.position.set(p.x, p.y, p.z); g.rotation.y = p.giro + s * 2.5;
    return g;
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
      malla.rotation.y = o.malla.rotation.y; malla.rotation.z = o.malla.rotation.z;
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

  /* Mover un libro: se mantiene presionado, se arrastra y se suelta junto a otro. */
  let llevado = null, destino = null, espera;
  const marca = new THREE.Mesh(new THREE.BoxGeometry(1, 1, .3), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb347').multiplyScalar(1.8), fog: false }));
  marca.visible = false;
  escena.add(marca);
  function tomar(id) {
    pasar(null); alMover();
    llevado = id; destino = null;
    libros.get(id).quieto = false;
    lienzo.style.cursor = 'grabbing';
  }
  function dejar() {
    if (libros.has(llevado)) libros.get(llevado).quieto = false;
    llevado = destino = null; marca.visible = false;
    lienzo.style.cursor = 'grab';
  }
  /** El lugar más cercano al puntero: al lado de un libro de pie, dentro de una pila o encima de los demás. */
  function buscarDestino() {
    // Sobre el baúl, la tapa se abre para recibir el libro.
    const caja = apuntarBaul();
    if (baul) baul.abierto = caja;
    if (caja) { destino = { baul: true }; marca.visible = false; return; }
    let mejor = null;
    const px = (punto.x + 1) / 2 * innerWidth, py = (1 - punto.y) / 2 * innerHeight;
    for (const [id, o] of libros) {
      if (id === llevado || !o.meta?.escala) continue;
      const { grosor, alto } = medidas(o.libro), echado = !!o.lugar.acostado;
      v.set(o.meta.x, o.meta.y, o.meta.z);
      const k = innerHeight / altoVisible(camara.position.distanceTo(v));
      v.project(camara);
      const dx = (px - (v.x + 1) / 2 * innerWidth) / k, dy = ((1 - v.y) / 2 * innerHeight - py) / k;
      const [mx, my] = echado ? [alto / 2, grosor / 2] : [grosor / 2, alto / 2];
      const lejos = Math.hypot(Math.max(0, Math.abs(dx) - mx), Math.max(0, Math.abs(dy) - my)) + Math.abs(echado ? dy : dx) * .01;
      if (!mejor || lejos < mejor.lejos) mejor = { lejos, id, o, dx, dy, mx, my, echado };
    }
    if (!mejor) { destino = null; marca.visible = false; return; }
    const { id, o, dx, dy, mx, my, echado } = mejor, encima = !echado && o.libro.posicion !== 'atras' && dy > my + .12;
    let corrX = 0, corrY = 0, despues;
    if (encima) { despues = false; corrY = my + .05; marca.scale.set(1.6, .05, 1); }
    else if (echado) { despues = dy < 0; corrY = (despues ? -1 : 1) * my; marca.scale.set(mx * 2, .05, 1); }
    else { despues = dx > 0; corrX = (despues ? 1 : -1) * mx; marca.scale.set(.05, my * 2, 1); }
    const { giro } = o.meta, fila = filaDe.get(o.lugar.fila), tercio = (o.lugar.x - fila.x0) / (fila.x1 - fila.x0);
    marca.position.set(o.meta.x + Math.cos(giro) * corrX + Math.sin(giro) * FONDO / 2, o.meta.y + corrY, o.meta.z - Math.sin(giro) * corrX + Math.cos(giro) * FONDO / 2);
    marca.rotation.y = giro; marca.visible = true;
    destino = { id, despues, encima: encima ? PILAS[limitar(Math.floor(tercio * 3), 0, 2)] : '' };
  }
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
  /** La pestaña bajo el puntero, con un margen para acertarle fácil. */
  function apuntarPestana() {
    rayo.setFromCamera(punto, camara);
    for (const m of pestanas) m.scale.set(1.06, 1.5, 1), m.updateMatrixWorld();
    const m = rayo.intersectObjects(pestanas, false)[0]?.object ?? null;
    for (const x of pestanas) x.scale.set(1, 1, 1), x.updateMatrixWorld();
    return m;
  }
  const enPantalla = (e) => punto.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  lienzo.addEventListener('pointerdown', (e) => {
    if (modo === 'carga') { carga.saltar = true; return; }
    if (e.button !== 0 || modo === 'cierre') return;
    clearTimeout(espera);
    if (movible && !detalle) {
      enPantalla(e);
      const id = apuntar();
      if (id) espera = setTimeout(() => { if (arrastre && !arrastre.movido) tomar(id); }, 260);
    }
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
      if (!arrastre.movido) { arrastre.movido = true; if (!llevado) { pasar(null); alMover(); } }
      if (llevado) return;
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
    clearTimeout(espera);
    if (llevado) {
      const id = llevado, d = a?.movido && destino;
      dejar();
      if (baul) baul.cierra = reloj + .7;
      if (d) { soltado = reloj + 4; alSoltar(id, d); }
      return;
    }
    if (!a || a.movido || modo !== 'biblioteca') { if (modo === 'biblioteca') pasar(null); return; }
    enPantalla(e);
    if (detalle || ocupado?.()) { alCerrar(); return; } // con un panel abierto, un clic en el librero lo cierra
    const id = apuntar();
    if (id) { alElegir(id); return; }
    const m = apuntarPestana();
    if (m) { alVoltear(m.userData.clave); return; }
    if (apuntarBaul()) alAbrirBaul?.();
  });
  lienzo.addEventListener('pointercancel', () => { arrastre = null; clearTimeout(espera); dejar(); });
  lienzo.addEventListener('pointerleave', () => { revisar = false; ultimoPunto = null; if (!arrastre) pasar(null); });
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
    if (!llevado) alMover();
    if (e.ctrlKey || e.metaKey) acercar(Math.exp(limitar(paso, -120, 120) * .0022), punto);
    else { meta.y -= paso * .0135 * meta.d / 15; if (e.deltaX) meta.x += e.deltaX * .012; acotar(); }
  }, { passive: false });

  /** Cambia la distancia manteniendo fijo lo que está bajo el puntero. */
  function acercar(factor, donde = { x: 0, y: 0 }) {
    const antes = altoVisible(meta.d) / 2;
    meta.d *= factor; meta.d = limitar(meta.d, 6, Math.max(26, distBase * 1.5, general));
    const despues = altoVisible(meta.d) / 2;
    meta.x += donde.x * camara.aspect * (antes - despues); meta.y += donde.y * (antes - despues);
    acotar();
  }

  /* ---------- Cuadro a cuadro ---------- */
  const v = new THREE.Vector3(), temporal = new THREE.Color();
  /* ---------- Vuelo: los libros salen, dibujan una figura en el aire y entran en su nuevo lugar ---------- */
  const lento = (t) => (t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2), FRENTE = 7;
  /** Punto de la figura, en unidades de un marco de 2 × 2, para el libro `i` de `n`. */
  const FIGURAS = {
    // Cada categoría forma su propia nube alrededor del centro.
    genero: (i, n, { tema, temas, lugar }) => { const a = tema / temas * Math.PI * 2 - Math.PI / 2, r = .055 * Math.sqrt(lugar), b = lugar * 2.4; return [Math.cos(a) * .74 + Math.cos(b) * r, Math.sin(a) * .7 + Math.sin(b) * r]; },
    // Una fila ordenada que ondea como una cinta.
    autor: (i, n) => { const u = i / n, carril = i % 4; return [(u - .5) * 1.9, Math.sin(u * Math.PI * 3) * .42 + (carril - 1.5) * .2]; },
    // El tiempo como una espiral: lo antiguo al centro, lo nuevo afuera.
    epoca: (i, n) => { const u = Math.sqrt((i + 1) / n), a = u * Math.PI * 7; return [Math.cos(a) * u * .92, Math.sin(a) * u * .92]; },
    // Un arcoíris de lomos.
    color: (i, n) => { const a = Math.PI * (1 - i / n), r = .55 + (i % 6) * .085; return [Math.cos(a) * r, Math.sin(a) * r * 1.35 - .55]; },
    lectura: (i, n) => { const u = i / n; return [(u - .5) * 1.9, Math.cos(u * Math.PI * 2) * .3 + (i % 5 - 2) * .2]; },
  };
  function volar(grupos, { figura, temaDe }) {
    const dibujo = FIGURAS[figura], viajan = [];
    for (const { libros: ls } of grupos) for (const l of ls) {
      const o = libros.get(l.id), m = o.malla.position;
      o.vuelo = null;
      if (Math.hypot(m.x - o.meta.x, m.y - o.meta.y) > .7) viajan.push(o); else o.retardo = reloj + .5;
    }
    const temas = [...new Set(viajan.map((o) => temaDe?.get(o.libro.id)))], cuenta = temas.map(() => 0), n = viajan.length;
    const v0 = altoVisible(meta.d - FRENTE), alto = v0 * .4, ancho = Math.min(alto * 1.5, v0 * camara.aspect * (1 - anchoPanel / innerWidth) * .44);
    viajan.forEach((o, i) => {
      const tema = temas.indexOf(temaDe?.get(o.libro.id)), m = o.malla, u = n > 1 ? i / (n - 1) : 0;
      const punto = dibujo?.(i, n, { tema, temas: temas.length, lugar: cuenta[tema]++ });
      o.vuelo = {
        p0: m.position.clone(), giro: m.rotation.y, vuelco: m.rotation.z, escala: m.scale.x, fase: i * .7,
        aire: punto && { x: meta.x + punto[0] * ancho, y: meta.y + punto[1] * alto, z: FRENTE },
        // Con figura salen casi juntos y entran repisa por repisa; sin ella viajan de a uno.
        sale: reloj + u * (punto ? .55 : Math.min(1.8, n * .09)), llega: reloj + (punto ? 2.3 + u * 1.5 : 0),
      };
    });
    ultimoGesto = reloj + 6;
  }
  function seguirVuelo(o) {
    const w = o.vuelo, m = o.malla, d = o.meta, sx = Math.sin(d.giro), sz = Math.cos(d.giro);
    if (reloj < w.sale) return;
    let final;
    if (w.aire) {
      const a = lento(limitar((reloj - w.sale) / 1.15, 0, 1));
      const flota = Math.sin(reloj * 1.7 + w.fase) * .09;
      // Primero sale hacia adelante, para no atravesar a sus vecinos.
      m.position.set(w.p0.x + (w.aire.x - w.p0.x) * a, w.p0.y + (w.aire.y + flota - w.p0.y) * a, w.p0.z + (w.aire.z - w.p0.z) * Math.sqrt(a));
      m.rotation.set(0, w.giro + (.38 - w.giro) * a, w.vuelco * (1 - a));
      m.scale.setScalar(w.escala + (.62 - w.escala) * a);
      if (reloj < w.llega) return;
      final = limitar((reloj - w.llega) / 1.05, 0, 1);
    } else final = limitar((reloj - w.sale) / 1.5, 0, 1);
    // Viaja hasta quedar frente a su espacio y entra derecho en él.
    const viaje = lento(limitar(final / .8, 0, 1)), entra = lento(limitar((final - .72) / .28, 0, 1)), arco = w.aire ? 0 : Math.sin(viaje * Math.PI) * 2.2;
    const de = w.aire ? m.position : w.p0, fuera = 1.9 * (1 - entra);
    const salida = w.aire ? 0 : Math.min(1, final * 5) * (1 - viaje) * 1.9;
    m.position.set(de.x + (d.x + sx * fuera - de.x) * viaje, de.y + (d.y - de.y) * viaje, de.z + (d.z + sz * fuera - de.z) * viaje + arco + salida);
    const giro0 = w.aire ? .38 : w.giro, vuelta = w.aire ? Math.PI * 2 : 0;
    m.rotation.set(0, giro0 + (d.giro + d.frente + vuelta - giro0) * viaje, (w.aire ? 0 : w.vuelco) + (d.vuelco - (w.aire ? 0 : w.vuelco)) * viaje);
    const e0 = w.aire ? .62 : w.escala;
    m.scale.setScalar(e0 + (1 - e0) * viaje);
    if (final === 1) { m.rotation.y = d.giro + d.frente; o.vuelo = null; o.quieto = false; o.retardo = 0; }
  }

  /** Devuelve si el libro todavía está entrando a su repisa. */
  function seguirEntrada(o, id) {
    const d = o.meta, m = o.malla;
    if (!o.parte) {
      const falta = deFrente && (!o.conTapa || m.userData.sinFoto) && reloj < o.entra + ESPERA;
      if (reloj < o.entra || falta) { m.visible = false; return true; }
      o.parte = reloj;
    }
    const p = (reloj - o.parte) / LLEGADA, { fuera, escala } = llegada(p, RADIO);
    m.position.set(d.x + Math.sin(d.giro) * fuera, d.y, d.z + Math.cos(d.giro) * fuera);
    m.rotation.set(0, d.giro + d.frente, d.vuelco); m.scale.setScalar(escala);
    m.visible = id !== elegido;
    if (p >= 1) { o.entra = o.parte = 0; o.quieto = false; }
    return true;
  }

  function moverLibros(dt) {
    if (modo === 'carga' || modo === 'cierre') {
      const c = modo === 'cierre' ? cierre((reloj - carga.cierra) / CIERRE) : { radio: 1, escala: 1, vuelta: 0 };
      if (modo === 'cierre' && reloj - carga.cierra >= CIERRE) { mostrar(); return; }
      const t = reloj - carga.t0, n = carga.total;
      for (const o of libros.values()) {
        const f = n > 1 ? o.orden / (n - 1) : .5, a = o.orden * (n > 40 ? .35 : Math.PI * 2 / n) + t * .85 + c.vuelta;
        const r = 3.9 * c.radio, m = o.malla, h = (f - .5) * 3.4;
        v.set(Math.sin(a) * r + cam.x, cam.y + .5 + (h + Math.sign(h || 1) * 1.05 - .05 + Math.sin(t * 1.2 + o.orden) * .05) * c.radio, cam.d - 9.5 + Math.cos(a) * r);
        m.position.lerp(v, 1 - Math.exp(-(modo === 'cierre' ? 16 : 7) * dt));
        m.rotation.set(0, a, Math.sin(a + t) * .12);
        m.scale.setScalar(Math.max(.001, modo === 'cierre' ? Math.min(m.scale.x, .3 * c.escala) : suave(m.scale.x, .3, 6, dt)));
      }
      return;
    }
    for (const [id, o] of libros) {
      if (o.vuelo && o.meta?.escala) { seguirVuelo(o); continue; }
      if (o.entra) { if (o.meta?.escala && id !== llevado) { seguirEntrada(o, id); continue; } o.entra = o.parte = 0; }
      if (o.quieto || !o.meta || reloj < o.retardo || id === llevado) continue;
      const m = o.malla, d = o.meta, activo = id === sobre;
      const fuera = activo ? .8 : 0, sube = activo ? .14 : 0;
      const x = d.x + Math.sin(d.giro) * fuera, z = d.z + Math.cos(d.giro) * fuera, k = calmado.matches ? 60 : activo ? 14 : 5.5;
      m.position.set(suave(m.position.x, x, k, dt), suave(m.position.y, d.y + sube, k, dt), suave(m.position.z, z, k, dt));
      // Vuelve por el camino más corto después de girar en la carga.
      const vueltas = Math.PI * 2, base = d.giro + d.frente, giro = base + Math.round((m.rotation.y - base) / vueltas) * vueltas;
      m.rotation.y = suave(m.rotation.y, giro, k, dt); m.rotation.z = suave(m.rotation.z, d.vuelco, k, dt);
      m.rotation.x = suave(m.rotation.x, activo ? .07 : 0, k, dt);
      // Al salir de la vista se desliza primero y se achica después.
      m.scale.setScalar(d.sale ? Math.max(.001, suave(m.scale.x, -.35, k * .6, dt)) : suave(m.scale.x, Math.max(d.escala, .001), k * 1.3, dt));
      if (id !== elegido) m.visible = d.escala > 0 || m.scale.x > .02;
      o.quieto = Math.abs(m.position.x - x) + Math.abs(m.position.y - d.y - sube) + Math.abs(m.position.z - z) + Math.abs(m.rotation.y - giro) + Math.abs(m.rotation.z - d.vuelco) + Math.abs(m.scale.x - d.escala) < .002;
    }
  }

  function moverLlevado(dt) {
    if (!llevado) return;
    // Cerca del borde de arriba o de abajo la vista avanza sola hacia las otras repisas.
    const borde = Math.abs(punto.y) - .72;
    if (borde > 0 && arrastre?.movido) { meta.y += Math.sign(punto.y) * borde * 26 * dt; acotar(); }
    rayo.setFromCamera(punto, camara);
    const m = libros.get(llevado).malla, k = 1 - Math.exp(-16 * dt);
    m.position.lerp(v.copy(rayo.ray.direction).multiplyScalar((cam.d - 2.4) / -rayo.ray.direction.z).add(rayo.ray.origin), k);
    m.position.x += .75 * k; m.position.y += .3 * k; // a un costado, para que se vea dónde caerá
    m.scale.setScalar(suave(m.scale.x, .72, 10, dt));
    m.rotation.z = suave(m.rotation.z, .12, 10, dt);
    if (arrastre?.movido) buscarDestino();
  }

  function moverDetalle(dt) {
    if (!detalle) return;
    const m = detalle.malla, k = calmado.matches ? 60 : 6;
    if (detalle.volver) {
      const o = libros.get(elegido);
      if (!o?.meta) { terminar(); return; }
      v.copy(o.malla.position); camara.worldToLocal(v);
      m.position.lerp(v, 1 - Math.exp(-9 * dt));
      m.rotation.set(suave(m.rotation.x, 0, 9, dt), suave(m.rotation.y, o.malla.rotation.y, 9, dt), suave(m.rotation.z, o.meta.vuelco, 9, dt));
      if (m.position.distanceTo(v) < .06) terminar();
      return;
    }
    const d = 5, medio = altoVisible(d) / 2 * camara.aspect;
    v.set(-medio * anchoPanel / innerWidth, -.03, -d);
    m.position.lerp(v, 1 - Math.exp(-k * dt));
    const vaiven = detalle.tocado || calmado.matches ? 0 : Math.sin((reloj - detalle.desde) * .7) * .16;
    m.rotation.set(suave(m.rotation.x, detalle.inclinacion + .05, k, dt), suave(m.rotation.y, -Math.PI / 2 + .52 + vaiven + detalle.giro, k, dt), suave(m.rotation.z, 0, k, dt));
  }

  function encender() {
    const t = reloj - encendidoDesde;
    brillo.strength = RESPLANDOR * (calmado.matches ? 1 : encendido(t - .95)); // el resplandor crece cuando los tubos ya están prendidos
    for (const tubo of marcoNeon ? [marcoNeon, ...tubos] : tubos) {
      if (!tubo.m) { // sobre blanco, los rótulos van en tinta
        tubo.rotulo?.color.set('#fff'); tubo.pestana?.material.color.set(tubo.pestana === sobrePestana ? '#a9d4ff' : '#fff');
        continue;
      }
      // Todos los colores brillan igual aunque el ojo vea más el verde que el rosado.
      tubo.fuerza ??= 1.25 / (.2126 * tubo.base.r + .7152 * tubo.base.g + .0722 * tubo.base.b);
      const f = calmado.matches ? 1 : encendido(t - tubo.fase);
      const n = f * (detalle && !detalle.volver ? .45 : 1);
      tubo.m.color.copy(tubo.base).multiplyScalar(tubo.fuerza * n);
      tubo.rotulo?.color.copy(tubo.base).lerp(temporal.set('#ffffff'), .45).multiplyScalar(1.12 * n);
      tubo.pestana?.material.color.copy(tubo.base).lerp(temporal.set('#ffffff'), tubo.pestana === sobrePestana ? .8 : .3).multiplyScalar((tubo.pestana === sobrePestana ? 1.5 : 1.05) * n);
    }
    // Las luces reales acompañan a los tubos más cercanos a la vista.
    const cercanos = tubos.map((x) => [Math.abs(x.y + 1 - cam.y) + Math.abs(x.x - cam.x) * .35, x]).sort((a, b) => a[0] - b[0]);
    focos.forEach((l, i) => {
      const x = cercanos[i]?.[1];
      if (!x || modo !== 'biblioteca') { l.intensity = 0; return; }
      const p = enPared(x.x, x.y - .1, 1.9);
      l.position.set(p.x, p.y, p.z); l.color.copy(x.base); l.intensity = (mueble === 'claro' ? (deFrente ? .2 : .9) : deFrente ? .8 : 2.2) * Math.min(1, Math.max(0, t - x.fase));
    });
  }

  const cronometro = new THREE.Timer();
  for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(e, () => { ultimoGesto = reloj; }, { passive: true, capture: true });
  function cuadro(ahora) {
    // En reposo basta con menos cuadros: ahorra energía y ruido del ventilador.
    if (modo === 'biblioteca' && reloj - ultimoGesto > 4 && reloj - encendidoDesde > 4 && ++omitidos % 3) return;
    cronometro.update(ahora);
    const dt = Math.min(cronometro.getDelta(), .05), baja = modo === 'biblioteca' && cumbre - meta.y > 1.6 && meta.y + altoVisible(meta.d) / 2 < techo;
    if (baja !== bajo) alBajar?.(bajo = baja);
    reloj += dt;
    const k = calmado.matches ? 60 : 7;
    // Durante el giro la cámara no se mueve, aunque el librero ya tenga su propio encuadre.
    if (modo === 'carga' || modo === 'cierre') Object.assign(cam, carga.vista);
    else for (const e of ['x', 'y', 'd']) cam[e] = suave(cam[e], meta[e], k, dt);
    const quieto = calmado.matches ? 0 : 1;
    giroCam.x = suave(giroCam.x, raton.x * .45 * quieto, 3, dt); giroCam.y = suave(giroCam.y, raton.y * .28 * quieto, 3, dt);
    camara.position.set(cam.x + giroCam.x, cam.y + giroCam.y, cam.d);
    camara.lookAt(cam.x, cam.y, 0);
    camara.updateMatrixWorld();
    // Con el plano general, el librero se centra en el espacio que deja libre el panel.
    const lado = general ? anchoPanel / 2 : 0;
    if (Math.abs(corrido - lado) > .3 || (corrido && !lado)) {
      corrido = suave(corrido, lado, k, dt);
      if (corrido < .5 && !lado) { corrido = 0; camara.clearViewOffset(); } else camara.setViewOffset(innerWidth, innerHeight, corrido, 0, innerWidth, innerHeight);
    }
    sol.position.set(cam.x - 5, cam.y + 6, 13); sol.target.position.set(cam.x, cam.y, 0);

    const conLibro = detalle && !detalle.volver, enCarga = modo !== 'biblioteca';
    const cerca = enCarga ? cam.d - 6 : conLibro ? cam.d * .55 : Math.max(30, cam.d * 1.1), lejos = enCarga ? cam.d - 3 : conLibro ? cam.d * 1.5 : Math.max(60, cam.d * 2.2);
    niebla.cerca = suave(niebla.cerca, cerca, 4, dt); niebla.lejos = suave(niebla.lejos, lejos, 4, dt);
    if (aclara !== null) {
      const e = limitar((reloj - aclara) / .4, 0, .92);
      niebla.cerca = cam.d - 60; niebla.lejos = niebla.cerca + 61 / (1 - e); // empieza muy atrás para que el baúl, más cercano, aparezca junto con el mueble
      if (e === .92) aclara = null;
    }
    escena.fog.near = niebla.cerca; escena.fog.far = Math.max(niebla.lejos, niebla.cerca + .1);

    if (emblema.visible) {
      emblema.position.set(cam.x, cam.y + .5, cam.d - 9.5);
      emblema.rotation.y = calmado.matches ? 0 : reloj * .85;
      if (modo === 'cierre') { const e = .0031 * (1 - limitar((reloj - carga.cierra) / CIERRE * 1.6 - .6, 0, 1) ** 2); emblema.scale.set(e, -e, e); }
    }
    repisas.visible = !enCarga;
    // Si la vista se mueve con el mouse quieto, lo que queda debajo cambia.
    if (!revisar && ultimoPunto && !llevado && Math.abs(meta.y - cam.y) + Math.abs(meta.x - cam.x) > .02) revisar = ultimoPunto;
    if (revisar && !arrastre && !detalle && modo === 'biblioteca') {
      ultimoPunto = revisar;
      const id = apuntar();
      pasar(id, revisar.x, revisar.y); sobrePestana = id ? null : apuntarPestana();
      const b = !id && !sobrePestana && apuntarBaul();
      if (b !== sobreBaul || b) alSobreBaul?.(b, revisar.x, revisar.y);
      sobreBaul = b;
      if (sobrePestana || b) lienzo.style.cursor = 'pointer';
      revisar = false;
    }
    dibujarTapas();
    moverLibros(dt);
    moverLlevado(dt);
    moverDetalle(dt);
    encender();
    moverBaul(dt);
    const s = libros.get(sobre);
    luzLibro.intensity = suave(luzLibro.intensity, s ? 1.6 : 0, 10, dt);
    if (s) luzLibro.position.copy(s.malla.position).add(v.set(Math.sin(s.meta.giro) * 1.7, .3, Math.cos(s.meta.giro) * 1.7));
    polvo.position.set(cam.x * .6, cam.y, 0); if (!calmado.matches) polvo.rotation.z = reloj * .008;
    compositor.render(dt);
  }
  aplicarGraficos();
  render.setAnimationLoop(cuadro);

  /** Dibuja el librero ya armado con un nivel y devuelve los ms que tarda cada cuadro. Todo ocurre antes de que la pantalla se actualice. */
  function cronometrar(n) {
    const previo = nivel, gl = render.getContext(), pixel = new Uint8Array(4);
    let ms = 0;
    const antes = [...libros.values()].map(({ malla: m }) => [m, m.position.clone(), m.rotation.clone(), m.scale.x, m.visible]);
    const vista = [emblema.visible, repisas.visible, escena.fog.near, escena.fog.far, camara.position.clone(), camara.quaternion.clone()];
    // Varios cuadros seguidos, como en uso real: el procesador prepara uno mientras la tarjeta dibuja el anterior.
    const dibujar = (veces) => { const t = performance.now(); for (let i = 0; i < veces; i++) compositor.render(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return (performance.now() - t) / veces; };
    try {
      nivel = GRAFICOS[n]; aplicarGraficos();
      for (const { malla: m, meta: d } of libros.values()) if (d) { m.position.set(d.x, d.y, d.z); m.rotation.set(0, d.giro + d.frente, d.vuelco); m.scale.setScalar(Math.max(d.escala, .001)); m.visible = d.escala > 0; }
      emblema.visible = false; repisas.visible = true; escena.fog.near = 30; escena.fog.far = 60;
      camara.position.set(meta.x, meta.y, meta.d); camara.lookAt(meta.x, meta.y, 0); camara.updateMatrixWorld();
      dibujar(1); // el primero prepara sombreadores y texturas
      ms = dibujar(2);
      // La tarjeta parte a baja velocidad: si está cerca de lograrlo, se le da tiempo de tomar ritmo.
      for (let i = 0; i < 6 && ms > HOLGURA && ms < HOLGURA * 2.5; i++) ms = Math.min(ms, dibujar(6));
    } finally {
      for (const [m, p, r, e, ver] of antes) { m.position.copy(p); m.rotation.copy(r); m.scale.setScalar(e); m.visible = ver; }
      [emblema.visible, repisas.visible, escena.fog.near, escena.fog.far] = vista;
      camara.position.copy(vista[4]); camara.quaternion.copy(vista[5]); camara.updateMatrixWorld();
      nivel = previo; aplicarGraficos(); compositor.render(0);
    }
    return ms;
  }
  /** Busca el nivel más vistoso que este equipo mueve con fluidez. Parte por el liviano y se detiene en cuanto uno se queda corto. */
  async function detectar() {
    const ms = {};
    let mejor = 'fluida';
    for (const n of NIVELES.toReversed()) {
      await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
      ms[n] = cronometrar(n);
      if (ms[n] > HOLGURA) break;
      mejor = n;
    }
    const gl = render.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), tarjeta = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    return { nivel: mejor, ms, equipo: tarjeta.match(/^ANGLE \([^,]+, (?:ANGLE Metal Renderer: )?(.+?)(?: \(0x|,| Direct3D| OpenGL)/)?.[1] ?? '' };
  }

  return {
    /** Detiene el dibujo cuando algo tapa la escena completa. */
    pausar: (si) => render.setAnimationLoop(si ? null : cuadro),
    graficos: (n) => { nivel = GRAFICOS[n] ?? GRAFICOS.alta; aplicarGraficos(); },
    mueble: (m) => { mueble = m; },
    arriba: () => { meta.y = 99; acotar(); },
    detectar, cargar, entrar, sincronizar, ordenar, elegir, cerrar, acercar,
    soltar: () => { if (llevado) { arrastre = null; dejar(); return true; } return false; },
    saltar: () => { if (carga) carga.saltar = true; },
    /** Aleja la vista hasta mostrar el librero completo junto al panel. */
    planoGeneral: (si) => {
      if (!si) { general = 0; meta.d = distBase; meta.x = 0; meta.y = 99; acotar(); return; }
      const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 2, alto = techo - bajoVista + .65;
      general = limitar(Math.max(alto / tan, (vano + margen * 2 - .2) / (tan * camara.aspect * (1 - anchoPanel / innerWidth))) + 1.5, 11, 74);
      meta.d = general; meta.x = 0; meta.y = 0; acotar();
      meta.y = (techo + bajoVista) / 2 + .17;
    },
    volando: () => [...libros.values()].some((o) => o.vuelo),
    inicio: () => { meta.d = distBase; meta.x = 0; meta.y = 99; acotar(); },
    /** Levanta o baja la tapa y dice en qué parte de la pantalla está el baúl. */
    baul: (si) => { if (!baul) return null; baul.abierto = si; baul.cierra = 0; ultimoGesto = reloj; v.set(baul.p.x, baul.p.y + 1, baul.p.z + 1).project(camara); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
    desplazar: (x, y) => { meta.x += x; meta.y += y; acotar(); },
    panel: (px) => { anchoPanel = px; },
    info: () => ({ ...render.info.render, texturas: render.info.memory.textures, cam: { ...cam }, filas }),
    /** Qué hay en un punto de la pantalla: un libro, la pestaña de una repisa, el baúl o nada. */
    que: (x, y) => {
      enPantalla({ clientX: x, clientY: y });
      const id = apuntar(), pestana = !id && apuntarPestana();
      return { id, clave: pestana ? pestana.userData.clave : null, baul: !id && !pestana && !!apuntarBaul() };
    },
    /** Pestañas de fila en pantalla (para pruebas). */
    pestanas: () => pestanas.map((m) => { const p = m.position.clone().project(camara); return { clave: m.userData.clave, x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; }),
    /** Posición en pantalla de un libro (para pruebas). */
    donde: (id) => { const p = libros.get(id)?.malla.position.clone().project(camara); return p && [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; },
  };
}
