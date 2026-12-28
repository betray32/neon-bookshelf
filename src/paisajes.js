// Fondos dibujados para el modo Estar. Livianos a propósito: pocos cuadros por segundo y media resolución.
import { semilla } from './inventario.js';

const mezclar = (a, b, p) => a.map((v, i) => Math.round(v + (b[i] - v) * p)), rgb = (c, a = 1) => `rgb(${c.join(' ')} / ${a})`, azar = (i) => (semilla(`p${i}`) % 1e4) / 1e4;
// Hora: cielo arriba, cielo abajo, cerros.
const HORAS = [[0, [4, 8, 28], [16, 30, 68], [6, 12, 30]], [5.5, [12, 20, 54], [58, 58, 104], [10, 18, 42]], [7, [64, 100, 160], [255, 178, 132], [30, 44, 78]], [9, [74, 142, 210], [178, 214, 238], [46, 84, 104]], [16, [70, 138, 208], [196, 220, 234], [48, 86, 100]], [18.8, [64, 70, 138], [255, 152, 96], [40, 40, 74]], [20.5, [18, 24, 66], [112, 72, 116], [16, 20, 46]], [22, [5, 10, 32], [20, 32, 74], [8, 13, 32]], [24, [4, 8, 28], [16, 30, 68], [6, 12, 30]]];
function tonos(hora) { const i = Math.max(0, HORAS.findLastIndex(([x]) => hora >= x)), a = HORAS[i], b = HORAS[Math.min(i + 1, HORAS.length - 1)], p = a === b ? 0 : (hora - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((k) => mezclar(a[k], b[k], p)); }

/** `ver()` entrega { modo: 'cielo'|'lluvia', hora, sale, pone, tiempo, luna }. Devuelve cómo detenerlo. */
export function pintarPaisaje(lienzo, ver, { fluida, quieto }) {
  const x = lienzo.getContext('2d'), cps = quieto ? 0 : fluida ? 10 : 24;
  let W = 0, H = 0, seguir = true, antes = -1e9, cuadro = 0;
  const medir = () => { const e = fluida ? .5 : Math.min(1, 1600 / innerWidth); W = lienzo.width = Math.round(innerWidth * e); H = lienzo.height = Math.round(innerHeight * e); antes = -1e9; };
  const loma = (base, alto, k, color) => { x.fillStyle = color; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 60; i++) { const u = i / 60; x.lineTo(u * W, base * H - (Math.sin(u * 5.1 + k) * .5 + Math.sin(u * 11.7 + k * 2.3) * .22 + .5) * alto * H); } x.lineTo(W, H); x.fill(); };
  const altura = (u, base, alto, k) => base * H - (Math.sin(u * 5.1 + k) * .5 + Math.sin(u * 11.7 + k * 2.3) * .22 + .5) * alto * H;
  const lluvia = (s, n, fuerza) => { x.strokeStyle = `rgb(190 215 255 / ${fuerza})`; x.lineWidth = Math.max(1, W / 1300); x.beginPath(); for (let i = 0; i < n; i++) { const v = .55 + azar(i + 900) * .5, py = ((azar(i) + s * v) % 1.1 - .05) * H, px = (azar(i + 400) * 1.1 - py / H * .06) * W, l = H * .022 * v; x.moveTo(px, py); x.lineTo(px - l * .12, py + l); } x.stroke(); };
  function cielo(d, s) {
    const nublado = ['nube', 'lluvia', 'tormenta', 'niebla', 'nieve'].includes(d.tiempo), noche = d.hora < d.sale - .4 || d.hora > d.pone + .6;
    // La hora se ajusta al sol de ese lugar: 7 es la salida y 19 la puesta.
    const solar = d.hora < d.sale ? d.hora / d.sale * 7 : d.hora < d.pone ? 7 + (d.hora - d.sale) / (d.pone - d.sale) * 12 : 19 + (d.hora - d.pone) / (24 - d.pone) * 5;
    let [arriba, abajo, tierra] = tonos(solar);
    if (nublado) { const g = noche ? [22, 28, 46] : [118, 134, 156]; arriba = mezclar(arriba, g, .6); abajo = mezclar(abajo, noche ? [36, 44, 68] : [176, 188, 202], .6); tierra = mezclar(tierra, g, .18); }
    const f = x.createLinearGradient(0, 0, 0, H * .85); f.addColorStop(0, rgb(arriba)); f.addColorStop(1, rgb(abajo)); x.fillStyle = f; x.fillRect(0, 0, W, H);
    if (noche && !nublado) for (let i = 0; i < (fluida ? 90 : 190); i++) { x.fillStyle = `rgb(230 238 255 / ${.25 + .6 * azar(i + 50) * (.7 + .3 * Math.sin(s * (1 + azar(i) * 2) + i))})`; const r = .6 + azar(i + 77) * W / 900; x.fillRect(azar(i) * W, azar(i + 300) * H * .62, r, r); }
    // El arco es angosto para no pasar por detrás del reloj ni de las tarjetas.
    const dia = d.hora >= d.sale && d.hora <= d.pone, p = dia ? (d.hora - d.sale) / (d.pone - d.sale) : ((d.hora - d.pone + 24) % 24) / (24 - d.pone + d.sale), ax = (.47 + .19 * p) * W, ay = (.68 - Math.sin(p * Math.PI) * .5) * H, r = H * (dia ? .042 : .034);
    if (d.tiempo !== 'niebla') { const a = nublado ? .35 : 1, halo = x.createRadialGradient(ax, ay, r * .6, ax, ay, r * (dia ? 7 : 4)), luz = dia ? [255, 224, 160] : [200, 216, 255]; halo.addColorStop(0, rgb(luz, .42 * a)); halo.addColorStop(1, rgb(luz, 0)); x.fillStyle = halo; x.fillRect(0, 0, W, H);
      if (dia) { x.fillStyle = `rgb(255 238 200 / ${a})`; x.beginPath(); x.arc(ax, ay, r, 0, 7); x.fill(); }
      else { const l = d.luna, crece = l < .5, k = Math.cos(2 * Math.PI * l); x.fillStyle = `rgb(228 236 252 / ${a})`; x.beginPath(); x.arc(ax, ay, r, crece ? -Math.PI / 2 : Math.PI / 2, crece ? Math.PI / 2 : Math.PI * 1.5); x.ellipse(ax, ay, Math.abs(k) * r, r, 0, crece ? Math.PI / 2 : -Math.PI / 2, crece ? -Math.PI / 2 : Math.PI / 2, crece ? k > 0 : k > 0); x.fill(); } }
    if (d.tiempo !== 'sol') { const n = nublado ? 9 : 4; for (let i = 0; i < n; i++) { const cx = ((azar(i + 600) + s * .0022 * (.5 + azar(i))) % 1.4 - .2) * W, cy = (.08 + azar(i + 700) * .34) * H, an = W * (.1 + azar(i + 800) * .12), tono = noche ? [60, 72, 104] : [236, 241, 248]; for (let j = 0; j < 4; j++) { const ox = cx + (j - 1.5) * an * .42, oy = cy + (j % 2) * H * .012, rr = an * (.3 + azar(i * 5 + j) * .14), c = x.createRadialGradient(ox, oy, 0, ox, oy, rr); c.addColorStop(0, rgb(tono, nublado ? .3 : .34)); c.addColorStop(1, rgb(tono, 0)); x.fillStyle = c; x.save(); x.translate(0, oy); x.scale(1, .45); x.translate(0, -oy); x.fillRect(ox - rr, oy - rr, rr * 2, rr * 2); x.restore(); } } }
    loma(.8, .19, 1.3, rgb(mezclar(abajo, tierra, .45))); loma(.88, .16, 3.6, rgb(mezclar(abajo, tierra, .74))); loma(.97, .15, 5.5, rgb(tierra));
    // Una casa con la luz prendida: alguien está leyendo.
    const u = .55, hx = u * W, hy = altura(u, .97, .15, 5.5) + H * .008, e = H * .03, prendida = solar < 7.6 || solar > 17.8 || nublado, oscuro = rgb(mezclar(tierra, [0, 4, 16], .55));
    if (prendida) { const g = x.createRadialGradient(hx, hy - e * .6, 0, hx, hy - e * .6, e * 5); g.addColorStop(0, 'rgb(255 196 110 / .34)'); g.addColorStop(1, 'rgb(255 196 110 / 0)'); x.fillStyle = g; x.fillRect(hx - e * 5, hy - e * 5.6, e * 10, e * 10); }
    x.fillStyle = oscuro; x.fillRect(hx - e, hy - e * 1.1, e * 2, e * 1.3); x.beginPath(); x.moveTo(hx - e * 1.3, hy - e * 1.05); x.lineTo(hx, hy - e * 2); x.lineTo(hx + e * 1.3, hy - e * 1.05); x.fill(); x.fillRect(hx + e * .5, hy - e * 2, e * .28, e * .7);
    x.fillStyle = prendida ? '#ffcf87' : rgb(mezclar(abajo, tierra, .4)); x.fillRect(hx - e * .55, hy - e * .78, e * .5, e * .46); x.fillRect(hx + e * .12, hy - e * .78, e * .5, e * .46);
    if (d.tiempo === 'lluvia' || d.tiempo === 'tormenta') lluvia(s * .9, fluida ? 90 : 230, .32);
    if (d.tiempo === 'nieve') { x.fillStyle = 'rgb(255 255 255 / .8)'; for (let i = 0; i < (fluida ? 60 : 150); i++) { const py = (azar(i) + s * (.03 + azar(i + 5) * .03)) % 1 * H, r2 = 1 + azar(i + 9) * W / 700; x.beginPath(); x.arc((azar(i + 30) + Math.sin(s * .5 + i) * .008) * W, py, r2, 0, 7); x.fill(); } }
    if (d.tiempo === 'niebla') for (let i = 0; i < 4; i++) { const c = x.createLinearGradient(0, (.45 + i * .13) * H, 0, (.68 + i * .13) * H); const n = rgb(noche ? [70, 80, 104] : [214, 221, 229], .28); c.addColorStop(0, 'rgb(200 210 224 / 0)'); c.addColorStop(.5, n); c.addColorStop(1, 'rgb(200 210 224 / 0)'); x.fillStyle = c; x.fillRect(0, 0, W, H); }
  }
  // Una ventana de noche: luces de ciudad desenfocadas y gotas que bajan por el vidrio.
  function ventana(s) {
    const f = x.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#050a1c'); f.addColorStop(.7, '#0d1b3d'); f.addColorStop(1, '#13203f'); x.fillStyle = f; x.fillRect(0, 0, W, H);
    const luces = [[255, 179, 71], [79, 180, 255], [255, 111, 168], [255, 224, 170]];
    for (let i = 0; i < (fluida ? 22 : 46); i++) { const px = azar(i + 20) * W, py = (.42 + azar(i + 60) * .5) * H, r = H * (.02 + azar(i + 90) * .05), c = luces[i % 4], a = .1 + .13 * azar(i + 130) + .03 * Math.sin(s * .6 + i); x.fillStyle = rgb(c, a); x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    lluvia(s * .8, fluida ? 60 : 160, .13);
    for (let i = 0; i < (fluida ? 34 : 85); i++) { const v = azar(i + 200), corre = i % 5 === 0, py = (azar(i + 240) + (corre ? s * (.025 + v * .03) + Math.sin(s * .7 + i) * .01 : 0)) % 1.05 * H, px = (azar(i + 280) + (corre ? Math.sin(py / H * 9 + i) * .003 : 0)) * W, r = H * (.0025 + v * .005);
      if (corre) { const g = x.createLinearGradient(0, py - H * .13, 0, py); g.addColorStop(0, 'rgb(190 215 255 / 0)'); g.addColorStop(1, 'rgb(190 215 255 / .16)'); x.fillStyle = g; x.fillRect(px - r * .5, py - H * .13, r, H * .13); }
      x.fillStyle = 'rgb(196 218 255 / .3)'; x.beginPath(); x.ellipse(px, py, r, r * 1.25, 0, 0, 7); x.fill(); x.fillStyle = 'rgb(255 255 255 / .5)'; x.fillRect(px - r * .4, py - r * .6, r * .5, r * .5); }
  }
  const pintar = (ahora) => {
    if (!seguir) return;
    if (ahora - antes >= 1000 / (cps || .05)) { antes = ahora; const d = ver(); if (d.modo === 'lluvia') ventana(ahora / 1000); else cielo(d, ahora / 1000); }
    cuadro = requestAnimationFrame(pintar);
  };
  medir(); addEventListener('resize', medir); cuadro = requestAnimationFrame(pintar);
  return { otra: () => { antes = -1e9; }, parar: () => { seguir = false; cancelAnimationFrame(cuadro); removeEventListener('resize', medir); } };
}
