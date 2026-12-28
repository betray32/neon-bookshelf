// Endereza la foto de una portada a partir de sus cuatro esquinas (sin DOM). Orden: arriba izq., arriba der., abajo der., abajo izq.
const lado = ([a, b], [c, d]) => Math.hypot(a - c, b - d);

/** Las esquinas forman una tapa posible: en orden, sin cruzarse y con algo de superficie. */
export function esTapa(e) {
  const giros = e.map((p, i) => { const q = e[(i + 1) % 4], r = e[(i + 2) % 4]; return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]); });
  return giros.every((g) => g > 1) && Math.min(...e.map((p, i) => lado(p, e[(i + 1) % 4]))) >= 20;
}
/** Tamaño de la tapa ya derecha, sin pasar de `tope` por lado. */
export function medidaPlana([a, b, c, d], tope = 1800) {
  const w = Math.max(lado(a, b), lado(d, c)), h = Math.max(lado(a, d), lado(b, c)), k = Math.min(1, tope / Math.max(w, h));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}
/** Los ocho números que llevan un punto del rectángulo w×h a su lugar en la foto. */
export function homografia(e, w, h) {
  const m = [[0, 0], [w, 0], [w, h], [0, h]].flatMap(([x, y], i) => { const [u, v] = e[i]; return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]; });
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let f = c + 1; f < 8; f++) if (Math.abs(m[f][c]) > Math.abs(m[p][c])) p = f;
    [m[c], m[p]] = [m[p], m[c]];
    for (let f = 0; f < 8; f++) { if (f === c) continue; const k = m[f][c] / m[c][c]; for (let j = c; j < 9; j++) m[f][j] -= k * m[c][j]; }
  }
  return m.map((f, i) => f[8] / f[i]);
}
/** Píxeles de la tapa derecha, mezclando los cuatro vecinos de cada punto. */
export function enderezar({ data, width, height }, esquinas, w, h) {
  const [a, b, c, d, e, f, g, i] = homografia(esquinas, w, h), sale = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
    const px = x + .5, py = y + .5, z = g * px + i * py + 1;
    const u = Math.min(width - 1, Math.max(0, (a * px + b * py + c) / z - .5)), v = Math.min(height - 1, Math.max(0, (d * px + e * py + f) / z - .5));
    const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, p = (y0 * width + x0) * 4, q = x0 + 1 < width ? 4 : 0, r = y0 + 1 < height ? width * 4 : 0;
    for (let k = 0; k < 3; k++) sale[o + k] = (data[p + k] * (1 - fx) + data[p + q + k] * fx) * (1 - fy) + (data[p + r + k] * (1 - fx) + data[p + r + q + k] * fx) * fy + .5;
    sale[o + 3] = 255;
  }
  return sale;
}
