// Baúl de viaje, al pie del librero. Solo el dibujo 3D: la escena decide cuándo se abre y cofre.js muestra lo de adentro.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const HONDO = 2.3, CUERPO = 1.25, BANDEJA = .62; // fondo, alto del cuerpo y altura a la que quedan los libros

const lienzo = (w, h, pintar) => { const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d'), w, h); return c; };
const textura = (c, color = true) => { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** Materiales compartidos por todos los baúles. Se crean una vez. */
export function materialesBaul(render) {
  const pm = new THREE.PMREMGenerator(render), envMap = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  // Grano de cuero: manchas pequeñas superpuestas.
  const grano = textura(lienzo(256, 256, (x) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { const g = 90 + Math.random() * 90 | 0; x.fillStyle = `rgb(${g} ${g} ${g} / .4)`; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.6, 1 + Math.random() * 1.6, Math.random() * 3, 0, 7); x.fill(); }
  }), false);
  grano.wrapS = grano.wrapT = THREE.RepeatWrapping; grano.repeat.set(.7, .7);
  const m = (o) => new THREE.MeshStandardMaterial({ envMap, ...o });
  return {
    cuero: m({ color: '#1b2c5e', roughness: .6, metalness: .05, bumpMap: grano, bumpScale: 1.4, envMapIntensity: .4 }),
    correa: m({ color: '#8a4f2a', roughness: .55, metalness: 0, bumpMap: grano, bumpScale: 1, envMapIntensity: .45 }),
    bronce: m({ color: '#c79a4e', roughness: .36, metalness: 1, envMapIntensity: .62 }),
    forro: m({ color: '#7a1f3d', roughness: .95, metalness: 0, envMapIntensity: .25, side: THREE.DoubleSide }),
  };
}

/** Placa de bronce grabada. */
function placa(texto) {
  const letra = "650 58px 'Archivo Variable', sans-serif", mide = document.createElement('canvas').getContext('2d'); mide.font = letra;
  const w = Math.ceil(mide.measureText(texto).width) + 120, c = lienzo(w, 120, (x) => {
    const g = x.createLinearGradient(0, 0, w, 120); g.addColorStop(0, '#f3d08a'); g.addColorStop(.45, '#c9964a'); g.addColorStop(.6, '#e9bf74'); g.addColorStop(1, '#a87432');
    x.fillStyle = g; x.beginPath(); x.roundRect(2, 2, w - 4, 116, 20); x.fill();
    x.strokeStyle = 'rgb(70 40 10 / .55)'; x.lineWidth = 3; x.beginPath(); x.roundRect(13, 13, w - 26, 94, 12); x.stroke();
    x.fillStyle = '#6b431a'; for (const px of [32, w - 32]) { x.beginPath(); x.arc(px, 60, 7, 0, 7); x.fill(); }
    x.font = letra; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.fillStyle = 'rgb(255 240 200 / .65)'; x.fillText(texto, w / 2, 65); x.fillStyle = '#3a210a'; x.fillText(texto, w / 2, 62);
  });
  const alto = .42;
  return new THREE.Mesh(new THREE.PlaneGeometry(alto * w / 120, alto), new THREE.MeshBasicMaterial({ map: textura(c), transparent: true, depthWrite: false }));
}
const redondo = (interior, exterior) => textura(lienzo(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, interior); g.addColorStop(1, exterior); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }));

/** Corte curvo de la tapa: una cáscara entre dos arcos, o maciza si no hay arco interior. */
function corte(afuera, adentro) {
  const s = new THREE.Shape(), arco = (o, t) => [HONDO / 2 - (HONDO / 2 + o) * Math.cos(t), .2 + (.52 + o) * Math.sin(t)];
  s.moveTo(-afuera, 0);
  for (let i = 0; i <= 28; i++) s.lineTo(...arco(afuera, Math.PI * i / 28));
  s.lineTo(HONDO + afuera, 0);
  if (adentro !== undefined) { s.lineTo(HONDO + adentro, 0); for (let i = 28; i >= 0; i--) s.lineTo(...arco(adentro, Math.PI * i / 28)); s.lineTo(-adentro, 0); }
  s.closePath();
  return s;
}

/**
 * Construye un baúl de `ancho` con su nombre. `mover(a, reloj)` lo deja con la tapa abierta entre 0 y 1.
 */
export function crearBaul({ ancho, nombre, mat, claro }) {
  const grupo = new THREE.Group(), tapa = new THREE.Group(), g = .13, frente = HONDO / 2;
  const mover1 = (q, x, y, z, sombra = true) => { q.position.set(x, y, z); q.castShadow = sombra; q.receiveShadow = true; return q; };
  const caja = (w, h, d, m, x, y, z, r = .05, en = grupo) => { en.add(mover1(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m), x, y, z)); };
  // Cuerpo hueco, forrado por dentro.
  caja(ancho, .16, HONDO, mat.cuero, 0, .08, 0);
  for (const s of [-1, 1]) { caja(ancho, CUERPO, g, mat.cuero, 0, CUERPO / 2, s * (frente - g / 2)); caja(g, CUERPO, HONDO, mat.cuero, s * (ancho / 2 - g / 2), CUERPO / 2, 0); }
  for (const s of [-1, 1]) { caja(ancho - g * 2, CUERPO - .1, .03, mat.forro, 0, CUERPO / 2, s * (frente - g - .01), .01); caja(.03, CUERPO - .1, HONDO - g * 2, mat.forro, s * (ancho / 2 - g - .01), CUERPO / 2, 0, .01); }
  caja(ancho - g * 2, .05, HONDO - g * 2, mat.forro, 0, BANDEJA - .03, 0, .02);
  // Bronce: cantos, esquinas y tachuelas.
  caja(ancho + .05, .07, .07, mat.bronce, 0, CUERPO - .02, frente, .03); caja(ancho + .05, .07, .07, mat.bronce, 0, .06, frente, .03);
  for (const s of [-1, 1]) {
    for (const [y, z] of [[.17, frente], [CUERPO - .17, frente], [.17, -frente], [CUERPO - .17, -frente]]) caja(.38, .38, .38, mat.bronce, s * (ancho / 2 - .16), y, z - Math.sign(z) * .16, .07);
    const asa = new THREE.Mesh(new THREE.TorusGeometry(.26, .045, 10, 24, Math.PI), mat.correa); asa.rotation.set(0, Math.PI / 2, 0); asa.rotation.z = Math.PI; grupo.add(mover1(asa, s * (ancho / 2 + .05), .82, 0));
  }
  const n = Math.max(2, Math.floor((ancho - 1) / .3)), tachuelas = new THREE.InstancedMesh(new THREE.SphereGeometry(.032, 10, 8), mat.bronce, n * 2), t = new THREE.Matrix4();
  for (let i = 0; i < n; i++) for (const [k, y] of [CUERPO - .14, .18].entries()) tachuelas.setMatrixAt(i * 2 + k, t.makeTranslation(-(ancho - 1) / 2 + (ancho - 1) * i / (n - 1), y, frente + .005));
  grupo.add(tachuelas);
  // Tapa curva, con bisagra atrás.
  tapa.position.set(0, CUERPO + .01, -frente); grupo.add(tapa);
  const extruir = (forma, largo, m, x) => { const q = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: largo, bevelEnabled: false, curveSegments: 4 }), m); q.rotation.y = -Math.PI / 2; tapa.add(mover1(q, x + largo / 2, 0, 0)); };
  extruir(corte(0, -.09), ancho - .02, mat.cuero, 0); extruir(corte(-.095, -.12), ancho - .22, mat.forro, 0);
  for (const s of [-1, 1]) {
    extruir(corte(0), .11, mat.cuero, s * (ancho / 2 - .055)); extruir(corte(.025, -.02), .09, mat.bronce, s * (ancho / 2 - .05));
    const x = s * (ancho / 2 - .64);
    extruir(corte(.035, -.02), .3, mat.correa, x); caja(.3, CUERPO - .04, .05, mat.correa, x, CUERPO / 2, frente + .02, .02);
    const hebilla = new THREE.Mesh(new THREE.TorusGeometry(.15, .032, 8, 4), mat.bronce); hebilla.rotation.z = Math.PI / 4; hebilla.scale.set(1.25, 1.25, 1); grupo.add(mover1(hebilla, x, .84, frente + .07));
  }
  caja(ancho + .05, .07, .07, mat.bronce, 0, .035, HONDO, .03, tapa);
  // Cierre: la chapa queda en el cuerpo y la aldaba sube con la tapa.
  const chapa = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, .07, 28), mat.bronce); chapa.rotation.x = Math.PI / 2; grupo.add(mover1(chapa, 0, CUERPO - .24, frente + .05));
  caja(.2, .32, .06, mat.bronce, 0, -.04, HONDO + .04, .04, tapa);
  const letrero = placa(nombre); letrero.position.set(0, .5, frente + .06); grupo.add(letrero);
  // Piso con luz, para que no flote.
  const piso = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ map: redondo(claro ? 'rgb(150 170 215 / .5)' : 'rgb(70 120 255 / .5)', 'rgb(20 40 110 / 0)'), transparent: true, depthWrite: false }));
  piso.rotation.x = -Math.PI / 2; piso.scale.set(ancho * .95, 3.4, 1); piso.position.set(0, -.02, .5); piso.renderOrder = -1; grupo.add(piso);
  // Al abrir: resplandor cálido y polvo dorado que sube.
  const brillo = new THREE.Mesh(new THREE.PlaneGeometry(ancho * 1.25, 3.4), new THREE.MeshBasicMaterial({ map: redondo('rgb(255 205 130 / .55)', 'rgb(255 170 80 / 0)'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  brillo.position.set(0, CUERPO + .35, -frente + .35); grupo.add(brillo);
  const N = 46, base = Float32Array.from({ length: N * 3 }, () => Math.random()), pos = new THREE.BufferAttribute(new Float32Array(N * 3), 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', pos);
  const motas = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffd89a', size: .055, map: redondo('#fff', 'rgb(255 255 255 / 0)'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); motas.frustumCulled = false; grupo.add(motas);
  // Caja invisible para apuntarle con el mouse.
  const zona = new THREE.Mesh(new THREE.BoxGeometry(ancho + .3, CUERPO + .85, HONDO + .2), new THREE.MeshBasicMaterial()); zona.position.y = (CUERPO + .8) / 2; zona.visible = false; grupo.add(zona);
  return {
    grupo, zona,
    mover(a, reloj) {
      tapa.rotation.x = -a * 1.92;
      const v = Math.min(1, Math.max(0, a));
      brillo.material.opacity = v * .5; motas.material.opacity = v > .15 ? v * .85 : 0;
      if (motas.material.opacity) {
        for (let i = 0; i < N; i++) { const s = (base[i * 3 + 1] + reloj * (.05 + base[i * 3] * .06)) % 1; pos.setXYZ(i, (base[i * 3] - .5) * ancho * .95 + Math.sin(reloj * .6 + i) * .08, CUERPO * .6 + s * 2.5, (base[i * 3 + 2] - .5) * HONDO * .8); }
        pos.needsUpdate = true;
      }
    },
  };
}
