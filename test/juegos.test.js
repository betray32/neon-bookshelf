import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as A from '../src/juegos/ajedrez.js';
import * as D from '../src/juegos/damas.js';
import { GUIAS, enPeligro, motivos, recorrer } from '../src/juegos/guia.js';
import { CAMPOS, destapar, minar, mazo, pagar, sumar, vecinas } from '../src/juegos/reglas.js';

const contar = (e, n) => (n === 0 ? 1 : A.jugadas(e).reduce((s, j) => s + contar(A.mover(e, j), n - 1), 0));
// Cantidades conocidas de posiciones (perft): si una regla falla, no calzan.
for (const [nombre, fen, n, total] of [['inicio', A.INICIO, 3, 8902], ['enroques y clavadas', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862], ['al paso', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238], ['coronación', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379]])
  test(`ajedrez: ${nombre}`, () => assert.equal(contar(A.leerFen(fen), n), total));

test('ajedrez: finales, notación y rival', () => {
  assert.equal(A.final(A.leerFen('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3')), 'mate');
  assert.equal(A.final(A.leerFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'ahogado');
  assert.equal(A.final(A.leerFen('7k/8/6K1/8/8/8/8/5B2 b - - 0 1')), 'material');
  const e = A.leerFen('6k1/5ppp/8/8/8/8/8/R3K3 w Q - 0 1');
  for (const nivel of [2, 3]) assert.equal(A.notacion(e, A.pensar(e, nivel)), 'Ta8#');
  const gana = A.leerFen('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1');
  assert.equal(A.pensar(gana, 2).come, 'q');
});

test('damas: capturas obligatorias, cadenas, coronación y rival', () => {
  assert.equal(D.jugadas(D.inicial()).length, 7);
  const t = Array(64).fill('.'); t[42] = 'b'; t[33] = 'n'; t[17] = 'n'; t[35] = 'n';
  const js = D.jugadas({ t, blancas: true, quietas: 0 });
  assert.deepEqual(js.map((j) => [j.ruta, j.come]), [[[24, 10], [33, 17]]]); // gana la cadena más larga
  const u = Array(64).fill('.'); u[8] = 'b'; u[62] = 'n';
  assert.equal(D.mover({ t: u, blancas: true, quietas: 0 }, D.jugadas({ t: u, blancas: true, quietas: 0 })[0]).t[1], 'B');
  let e = D.inicial(), n = 0;
  while (!D.final(e) && n < 200) { const j = D.pensar(e, 1); assert.ok(D.jugadas(e).some((x) => x.de === j.de && `${x.ruta}` === `${j.ruta}`)); e = D.mover(e, j); n++; }
  assert.ok(n > 10);
});

test('buscaminas: cuenta minas y respeta el primer toque', () => {
  for (const [an, al, m] of Object.values(CAMPOS)) {
    const p = 20, c = minar(an, al, m, p);
    assert.equal(c.filter((x) => x === -1).length, m);
    assert.equal(c[p], 0);
    const abiertas = destapar(c, an, al, p, new Set(), new Set());
    assert.ok(abiertas.size >= 4 && [...abiertas].every((i) => c[i] >= 0));
    c.forEach((x, i) => x >= 0 && assert.equal(x, vecinas(i, an, al).filter((v) => c[v] === -1).length));
  }
});

test('blackjack: ases, pagos y mazo', () => {
  const m = (...vs) => vs.map((v) => ({ v, p: '♠' }));
  assert.equal(mazo().length, 312);
  assert.deepEqual(sumar(m('A', 'A', '9')), { total: 21, blanda: true });
  assert.deepEqual(sumar(m('A', 'K', '5')), { total: 16, blanda: false });
  const paga = (yo, casa, mas = {}) => pagar({ cartas: m(...yo), apuesta: 10, ...mas }, m(...casa));
  assert.equal(paga(['A', 'K'], ['9', '9']), 25);
  assert.equal(paga(['A', 'K'], ['9', '9'], { separada: true }), 20);
  assert.equal(paga(['A', 'K'], ['A', 'Q']), 10);
  assert.equal(paga(['K', 'Q', '5'], ['K', '6', 'K']), 0);
  assert.equal(paga(['K', '8'], ['K', '8']), 10);
  assert.equal(paga(['7', '7', '7'], ['A', 'K']), 0);
});

test('ajedrez: las mini guías usan jugadas legales y sus mates son mates', () => {
  for (const g of GUIAS) for (const { paso, e, destinos } of recorrer(g)) {
    assert.ok(paso.es && paso.en, g.id);
    if (paso.mueve) assert.equal(A.final(e) === 'mate', !!paso.mate, `${g.id} ${paso.mueve}`);
    if (paso.mira) assert.equal(destinos.length > 0, g.id === 'piezas', `${g.id} ${paso.mira}`);
  }
  assert.ok(GUIAS.some((g) => g.pasos.some((x) => x.mate)));
});
test('ajedrez: la pista explica por qué conviene la jugada', () => {
  const ids = (fen, de, a) => { const e = A.leerFen(fen); return motivos(e, A.jugadas(e).find((j) => A.nombre(j.de) === de && A.nombre(j.a) === a)).map((x) => x.id); };
  assert.deepEqual(ids('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1', 'a8'), ['mate']);
  assert.deepEqual(ids('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1', 'e4', 'd5'), ['gratis', 'centro']);
  assert.deepEqual(ids(A.INICIO, 'e2', 'e4'), ['centro']);
  assert.deepEqual(ids(A.INICIO, 'g1', 'f3'), ['desarrollo']);
  assert.deepEqual(ids(A.INICIO, 'a2', 'a3'), ['mejora']);
  assert.equal(ids('4k3/8/8/3r4/8/8/3N4/7K w - - 0 1', 'd2', 'f3')[0], 'salva');
  assert.deepEqual(enPeligro(A.leerFen('4k3/8/8/3r4/8/8/3N4/7K w - - 0 1'), true).map(A.nombre), ['d2']);
});
