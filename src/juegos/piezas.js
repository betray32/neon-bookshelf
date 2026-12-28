import { di } from '../textos.js';
// Piezas dibujadas para esta app. La versión Pro usa los degradados; la Ligera los reemplaza por color plano desde el CSS.
const NS = 'http://www.w3.org/2000/svg';
const S = (e, p = {}, ...hs) => { const x = document.createElementNS(NS, e); for (const [k, v] of Object.entries(p)) x.setAttribute(k, v); x.append(...hs); return x; };
const c = (cx, cy, r) => ['circle', { cx, cy, r }], p = (d) => ['path', { d }], collar = (y, rx = 17) => ['ellipse', { cx: 50, cy: y, rx, ry: 4 }], raya = (d) => ['path', { d, class: 'raya' }];
const CUERPO = 'M42 53C42 64 34 69 31 78H69C66 69 58 64 58 53Z', PIE = [p('M29 77H71L75 85H25Z'), ['rect', { x: 20, y: 84, width: 60, height: 9, rx: 4 }]];
const FORMAS = {
  p: [p('M43 47C43 60 35 67 32 78H68C65 67 57 60 57 47Z'), collar(47, 15), c(50, 33, 14), ...PIE],
  r: [p('M37 40L33 78H67L63 40Z'), p('M29 16H40V24H45V16H55V24H60V16H71V37L65 42H35L29 37Z'), raya('M35 42H65'), raya('M34 70H66'), ...PIE],
  n: [p('M70 78C74 55 71 33 54 22L51 11L43 20C33 24 29 37 19 48C16 54 21 61 28 58L39 53C43 53 47 51 49 48C48 59 34 64 32 78Z'), raya('M57 25C67 38 68 55 64 74'), ['circle', { cx: 41, cy: 33, r: 2.8, class: 'ojo' }], ['circle', { cx: 24, cy: 51, r: 1.8, class: 'ojo' }], ...PIE],
  b: [p(CUERPO), p('M50 15C68 29 68 43 59 52H41C32 43 32 29 50 15Z'), collar(53), c(50, 12, 5), ['path', { d: 'M57 25L47 39', class: 'corte' }], ...PIE],
  q: [p(CUERPO), p('M22 24L35 51H65L78 24L62 37L50 16L38 37Z'), collar(53, 18), c(22, 21, 5), c(50, 13, 5.5), c(78, 21, 5), raya('M36 46H64'), ...PIE],
  k: [p(CUERPO), p('M36 51C20 38 34 24 50 33C66 24 80 38 64 51Z'), collar(53, 18), p('M46.5 5H53.5V11H60V18H53.5V32H46.5V18H40V11H46.5Z'), raya('M50 34V48'), ...PIE],
};
const PIEZAS = { k: 'Rey', q: 'Dama', r: 'Torre', b: 'Alfil', n: 'Caballo', p: 'Peón' };
const PASOS = { k: 'una casilla en cualquier dirección. Es la pieza que no puedes perder.', q: 'recto o en diagonal, cuantas casillas quiera. Es la más fuerte.', r: 'recto, cuantas casillas quiera.', b: 'en diagonal, siempre por su color.', n: 'en forma de L, y puede saltar sobre otras.', p: 'una casilla adelante (dos al salir) y come en diagonal.' };
const NAMES = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };
const MOVES = { k: 'one square in any direction. It is the piece you cannot lose.', q: 'straight or diagonally, as far as it wants. It is the strongest.', r: 'in a straight line, as far as it wants.', b: 'diagonally, always on its own color.', n: 'in an L shape, and it can jump over others.', p: 'one square forward, or two on its first move. It captures diagonally.' };
export const nombrePieza = (p) => di(PIEZAS, NAMES)[p];
export const comoMueve = (p) => di(PASOS, MOVES)[p];

/** Pieza de ajedrez: `tipo` en minúscula. */
export function pieza(tipo, blanca, clase = '') {
  const tono = blanca ? 'marfil' : 'ebano';
  return S('svg', { viewBox: '0 0 100 100', class: `figura ${blanca ? 'blanca' : 'negra'} ${clase}`, 'aria-hidden': 'true' }, S('ellipse', { cx: 51, cy: 92, rx: 34, ry: 6, class: 'sombra' }),
    S('g', { fill: `url(#${tono})` }, ...FORMAS[tipo].map(([e, a]) => S(e, a))));
}
/** Ficha de damas; coronada lleva una segunda ficha y una corona. */
export function ficha(blanca, reina) {
  const tono = blanca ? 'marfil' : 'ebano', disco = (y) => [S('ellipse', { cx: 50, cy: y + 9, rx: 38, ry: 32, class: 'canto', fill: `url(#${tono})` }), S('ellipse', { cx: 50, cy: y, rx: 38, ry: 32, fill: `url(#${tono}-cara)` }), S('ellipse', { cx: 50, cy: y, rx: 29, ry: 24, class: 'raya' }), S('ellipse', { cx: 50, cy: y, rx: 19, ry: 15.5, class: 'raya' })];
  return S('svg', { viewBox: '0 0 100 100', class: `figura redonda ${blanca ? 'blanca' : 'negra'}${reina ? ' reina' : ''}`, 'aria-hidden': 'true' }, S('ellipse', { cx: 52, cy: 62, rx: 41, ry: 33, class: 'sombra' }), ...disco(50), ...(reina ? [...disco(37), S('path', { d: 'M31 47L27 25L39 34L50 20L61 34L73 25L69 47Z', class: 'corona' })] : []));
}
/** Degradados compartidos por todas las piezas. */
export function tintes() {
  const lineal = (id, ...cs) => S('linearGradient', { id, x1: 0, x2: 1, y1: 0, y2: .25 }, ...cs.map(([o, k]) => S('stop', { offset: o, 'stop-color': k }))), radial = (id, a, b) => S('radialGradient', { id, cx: .36, cy: .28, r: .85 }, S('stop', { offset: 0, 'stop-color': a }), S('stop', { offset: 1, 'stop-color': b }));
  return S('svg', { width: 0, height: 0, class: 'tintes', 'aria-hidden': 'true' }, S('defs', {}, lineal('marfil', [0, 'var(--marfil-0, #c3c9d6)'], [.3, 'var(--marfil-1, #ffffff)'], [.55, 'var(--marfil-2, #eef0f5)'], [1, 'var(--marfil-3, #a4acbd)']), lineal('ebano', [0, 'var(--ebano-0, #12151d)'], [.3, 'var(--ebano-1, #5b657c)'], [.5, 'var(--ebano-2, #2b3140)'], [1, 'var(--ebano-3, #0c0e14)']), radial('marfil-cara', 'var(--marfil-cara0, #ffffff)', 'var(--marfil-cara1, #cfd5e1)'), radial('ebano-cara', 'var(--ebano-cara0, #566078)', 'var(--ebano-cara1, #171b26)')));
}
export const bandera = () => S('svg', { viewBox: '0 0 24 24', class: 'dibujo', 'aria-hidden': 'true' }, S('path', { d: 'M8 3V21', class: 'asta' }), S('path', { d: 'M8 3.500L19 8L8 12.500Z', class: 'tela' }), S('path', { d: 'M4.5 21H13', class: 'asta' }));
export const mina = () => S('svg', { viewBox: '0 0 24 24', class: 'dibujo', 'aria-hidden': 'true' }, ...[0, 45, 90, 135].map((g) => S('path', { d: 'M12 2.500V21.5', class: 'pua', transform: `rotate(${g} 12 12)` })), S('circle', { cx: 12, cy: 12, r: 6.5, class: 'bola' }), S('circle', { cx: 9.8, cy: 9.8, r: 1.7, class: 'brillo' }));
