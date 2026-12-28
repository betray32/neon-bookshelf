// Pistas y mini guías de ajedrez. Solo lógica y textos: el tablero lo dibuja vistas.js.
import * as A from './ajedrez.js';

const VALOR = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
const deBlancas = (p) => p < 'a', c8 = (n) => (8 - n[1]) * 8 + 'abcdefgh'.indexOf(n[0]);

/** Casillas con piezas propias que el rival puede comer gratis: atacadas y sin defensa. */
export function enPeligro({ t }, blancas) {
  return t.flatMap((p, c) => (p !== '.' && p.toLowerCase() !== 'k' && deBlancas(p) === blancas && A.atacada(t, c, !blancas) && !A.atacada(t, c, blancas) ? [c] : []));
}
/** Por qué conviene una jugada: hasta dos razones, de la más importante a la menos. */
export function motivos(e, j) {
  const s = A.mover(e, j), yo = e.blancas, tipo = e.t[j.de].toLowerCase(), f = A.final(s), salen = [];
  if (f === 'mate') return [{ id: 'mate' }];
  if (j.corona) salen.push({ id: 'corona' });
  if (j.come) salen.push({ id: A.atacada(s.t, j.a, !yo) ? 'come' : 'gratis', pieza: j.come.toLowerCase() });
  if (!j.come && enPeligro(e, yo).includes(j.de) && !enPeligro(s, yo).includes(j.a)) salen.push({ id: 'salva', pieza: tipo });
  if (A.enJaque(s)) salen.push({ id: 'jaque' });
  if (A.enJaque(e)) salen.push({ id: 'sale' });
  if (j.enroque) salen.push({ id: 'enroque' });
  const nuevas = enPeligro(s, !yo).filter((c) => !enPeligro(e, !yo).includes(c)).sort((a, b) => VALOR[s.t[b].toLowerCase()] - VALOR[s.t[a].toLowerCase()]);
  if (nuevas.length && !enPeligro(s, yo).includes(j.a)) salen.push({ id: 'amenaza', pieza: s.t[nuevas[0]].toLowerCase() });
  if ('nb'.includes(tipo) && j.de >> 3 === (yo ? 7 : 0)) salen.push({ id: 'desarrollo' });
  if (tipo === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(A.nombre(j.a))) salen.push({ id: 'centro' });
  return salen.length ? salen.slice(0, 2) : [{ id: 'mejora' }];
}

// Paso: `fen` pone una posición, `mueve` hace una jugada, `mira` muestra a dónde puede ir una pieza.
const p = (que, es, en) => ({ ...que, es, en });
export const GUIAS = [
  { id: 'piezas', nombre: ['Cómo se mueve cada pieza', 'How each piece moves'], pasos: [
    p({ fen: '8/8/3p4/8/8/8/3P4/8 w - - 0 1', mira: 'd2' }, 'Peón. Avanza una casilla, o dos si aún no se ha movido. Vale 1.', 'Pawn. It moves one square forward, or two if it has not moved yet. Worth 1.'),
    p({ fen: '8/8/8/8/2ppp3/3P4/8/8 w - - 0 1', mira: 'd3' }, 'El peón no come de frente: come en diagonal.', 'A pawn cannot capture straight ahead: it captures diagonally.'),
    p({ fen: '8/8/8/3N4/8/8/8/8 w - - 0 1', mira: 'd5' }, 'Caballo. Se mueve en forma de L y es el único que salta sobre otras piezas. Vale 3.', 'Knight. It moves in an L shape and is the only piece that jumps over others. Worth 3.'),
    p({ fen: '8/8/8/3B4/8/8/8/8 w - - 0 1', mira: 'd5' }, 'Alfil. Va en diagonal, siempre por casillas del mismo color. Vale 3.', 'Bishop. It moves diagonally, always on the same color. Worth 3.'),
    p({ fen: '8/8/8/3R4/8/8/8/8 w - - 0 1', mira: 'd5' }, 'Torre. Va en línea recta, hacia adelante, atrás o los lados. Vale 5.', 'Rook. It moves in straight lines, forward, back or sideways. Worth 5.'),
    p({ fen: '8/8/8/3Q4/8/8/8/8 w - - 0 1', mira: 'd5' }, 'Dama. Junta la torre y el alfil. Vale 9, así que cuídala.', 'Queen. Rook and bishop in one. Worth 9, so look after it.'),
    p({ fen: '8/8/8/3K4/8/8/8/8 w - - 0 1', mira: 'd5' }, 'Rey. Una casilla en cualquier dirección. Si no puede escapar de un ataque, es jaque mate.', 'King. One square in any direction. If it cannot escape an attack, it is checkmate.'),
  ] },
  { id: 'especiales', nombre: ['Tres jugadas especiales', 'Three special moves'], pasos: [
    p({ fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1' }, 'Enroque. Sirve para proteger al rey. Ni el rey ni la torre pueden haberse movido, y no puede haber piezas entre ellos.', 'Castling. It keeps the king safe. Neither king nor rook may have moved, and nothing can stand between them.'),
    p({ mueve: 'e1g1' }, 'Toca el rey y luego la casilla a dos pasos: la torre salta sola al otro lado. No se puede hacer estando en jaque.', 'Tap the king, then the square two steps away: the rook hops over by itself. You cannot castle out of check.'),
    p({ fen: '4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', mueve: 'd7d5' }, 'Captura al paso. El peón negro avanza dos casillas y queda justo al lado del tuyo.', 'En passant. The black pawn moves two squares and lands right beside yours.'),
    p({ mueve: 'e5d6' }, 'Puedes comerlo como si hubiera avanzado solo una, pero únicamente en esa jugada.', 'You may capture it as if it had moved just one, but only on that very move.'),
    p({ fen: '8/4P3/8/8/8/2k5/8/K7 w - - 0 1', mueve: 'e7e8q' }, 'Coronación. Un peón que llega al final se convierte en la pieza que elijas, casi siempre una dama.', 'Promotion. A pawn that reaches the end becomes the piece you choose, almost always a queen.'),
  ] },
  { id: 'italiana', nombre: ['Empezar bien: la Italiana', 'A good start: the Italian'], pasos: [
    p({ fen: A.INICIO }, 'Las primeras jugadas tienen tres metas: ocupar el centro, sacar caballos y alfiles, y poner a salvo al rey.', 'The first moves have three goals: take the center, bring out knights and bishops, and get the king safe.'),
    p({ mueve: 'e2e4' }, 'El peón ocupa el centro y abre camino al alfil y a la dama.', 'The pawn takes the center and opens the way for bishop and queen.'), p({ mueve: 'e7e5' }, 'Las negras hacen lo mismo.', 'Black does the same.'),
    p({ mueve: 'g1f3' }, 'Sale el caballo y ataca el peón de e5.', 'Out comes the knight, attacking the e5 pawn.'), p({ mueve: 'b8c6' }, 'El caballo negro lo defiende.', 'The black knight defends it.'),
    p({ mueve: 'f1c4' }, 'El alfil apunta a f7, el punto más débil de las negras: solo lo cuida el rey.', 'The bishop eyes f7, the weakest point for Black: only the king guards it.'), p({ mueve: 'f8c5' }, 'Las negras responden igual.', 'Black answers in kind.'),
    p({ mueve: 'e1g1' }, 'Enroque: el rey queda a salvo y ya tienes una buena posición para jugar.', 'Castle: the king is safe and you have a good position to play.'),
  ] },
  { id: 'dama', nombre: ['Otro plan: el Gambito de dama', 'Another plan: the Queen’s Gambit'], pasos: [
    p({ fen: A.INICIO, mueve: 'd2d4' }, 'Ocupa el centro con un peón que la dama ya defiende.', 'Take the center with a pawn the queen already defends.'), p({ mueve: 'd7d5' }, 'Las negras frenan tu avance.', 'Black holds you back.'),
    p({ mueve: 'c2c4' }, 'Ofreces un peón para desviar al de d5. Si lo aceptan, sueles recuperarlo.', 'You offer a pawn to lure away the one on d5. If they take it, you can usually win it back.'), p({ mueve: 'e7e6' }, 'La respuesta más sólida: defender y no comer.', 'The most solid reply: defend and do not take.'),
    p({ mueve: 'b1c3' }, 'Sale el caballo y aumenta la presión en d5.', 'The knight comes out and adds pressure on d5.'), p({ mueve: 'g8f6' }, 'Las negras también suman una pieza a la defensa.', 'Black adds a defender too.'),
  ] },
  { id: 'siciliana', nombre: ['Con negras: la Siciliana', 'As Black: the Sicilian'], pasos: [
    p({ fen: A.INICIO, mueve: 'e2e4' }, 'Las blancas parten con la jugada más común.', 'White opens with the most common move.'), p({ mueve: 'c7c5' }, 'En vez de copiarlas, peleas el centro desde un costado.', 'Rather than copy, you fight for the center from the side.'),
    p({ mueve: 'g1f3' }, 'Las blancas preparan el avance en d4.', 'White prepares to push to d4.'), p({ mueve: 'd7d6' }, 'Cuidas e5 y le abres paso al alfil.', 'You guard e5 and open a path for the bishop.'),
    p({ mueve: 'd2d4' }, 'Las blancas abren el centro.', 'White opens the center.'), p({ mueve: 'c5d4' }, 'Cambias un peón del costado por uno central: buen negocio.', 'You trade a side pawn for a central one: a good deal.'),
    p({ mueve: 'f3d4' }, 'Las blancas recuperan el peón.', 'White takes the pawn back.'), p({ mueve: 'g8f6' }, 'Tu caballo sale atacando el peón de e4.', 'Your knight comes out attacking the e4 pawn.'),
  ] },
  { id: 'pastor', nombre: ['El mate del pastor y cómo evitarlo', 'Scholar’s mate and how to stop it'], pasos: [
    p({ fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', mueve: 'f1c4' }, 'El alfil apunta a f7.', 'The bishop aims at f7.'), p({ mueve: 'b8c6' }, 'Las negras siguen con naturalidad.', 'Black carries on naturally.'),
    p({ mueve: 'd1h5' }, 'La dama se suma al ataque sobre f7, y también mira a e5.', 'The queen joins the attack on f7, and also eyes e5.'), p({ mueve: 'g8f6' }, 'El error: ataca a la dama, pero olvida f7.', 'The mistake: it attacks the queen but forgets f7.'),
    p({ mueve: 'h5f7', mate: true }, 'Jaque mate. El rey no puede comer a la dama, porque el alfil la defiende.', 'Checkmate. The king cannot take the queen, because the bishop defends it.'),
    p({ fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', mueve: 'g7g6' }, 'La defensa: este peón tapa el camino de la dama y la obliga a irse.', 'The defense: this pawn blocks the queen and makes it leave.'),
    p({ mueve: 'h5f3' }, 'Si insiste con otra amenaza en f7…', 'If it tries again, threatening f7…'), p({ mueve: 'g8f6' }, '…ahora sí, el caballo la tapa. Las negras están bien y la dama blanca salió demasiado pronto.', '…now the knight blocks it. Black is fine, and the white queen came out too early.'),
  ] },
  { id: 'tacticas', nombre: ['Trucos para ganar piezas', 'Tricks that win pieces'], pasos: [
    p({ fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1' }, 'Horquilla: atacar dos piezas a la vez. Busca una casilla desde la que este caballo ataque al rey y a la torre.', 'Fork: attack two pieces at once. Find a square where this knight hits both king and rook.'),
    p({ mueve: 'd5c7' }, 'Aquí. Es jaque, así que el rey debe moverse.', 'Here. It is check, so the king must move.'), p({ mueve: 'e8d7' }, 'El rey escapa, pero la torre queda sola.', 'The king escapes, but the rook is left alone.'), p({ mueve: 'c7a8' }, 'Ganaste una torre.', 'You won a rook.'),
    p({ fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', mueve: 'f1b5' }, 'Clavada: el alfil ataca al caballo, y detrás está el rey.', 'Pin: the bishop attacks the knight, with the king behind it.'), p({ mira: 'c6' }, 'El caballo no tiene ninguna jugada: si se mueve, deja a su rey en jaque.', 'The knight has no moves at all: moving would leave its king in check.'),
  ] },
  { id: 'mates', nombre: ['Dos mates para reconocer', 'Two checkmates to know'], pasos: [
    p({ fen: '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1' }, 'Mate del pasillo: el rey está encerrado detrás de sus propios peones.', 'Back-rank mate: the king is boxed in by its own pawns.'), p({ mueve: 'a1a8', mate: true }, 'La torre entra por la última fila y no hay salida. Para evitarlo, adelanta un peón y dale aire a tu rey.', 'The rook lands on the last rank and there is no way out. To avoid it, push a pawn and give your king some air.'),
    p({ fen: '7k/8/8/8/8/8/R7/1R4K1 w - - 0 1' }, 'Mate de la escalera: dos torres empujan al rey hasta el borde.', 'Ladder mate: two rooks push the king to the edge.'), p({ mueve: 'a2a7' }, 'Una torre cierra la fila.', 'One rook seals off the rank.'), p({ mueve: 'h8g8' }, 'El rey solo puede moverse por el borde.', 'The king can only shuffle along the edge.'), p({ mueve: 'b1b8', mate: true }, 'La otra da jaque mate.', 'The other gives checkmate.'),
  ] },
];
/** Tres preguntas para antes de mover. */
export const PREGUNTAS = [['¿Qué amenaza la última jugada de tu rival?', 'What does your opponent’s last move threaten?'], ['¿Dejas alguna pieza sin defensa?', 'Are you leaving a piece undefended?'], ['¿Hay un jaque, una captura o una amenaza que te sirva?', 'Is there a check, a capture or a threat that helps you?']];

/** Posición después de cada paso de una guía, con la jugada hecha y las casillas por marcar. */
export function recorrer(guia) {
  let e = null;
  return guia.pasos.map((x) => {
    if (x.fen) e = A.leerFen(x.fen);
    let j = null;
    if (x.mueve) { j = A.jugadas(e).find((y) => y.de === c8(x.mueve) && y.a === c8(x.mueve.slice(2)) && (y.corona ?? '') === (x.mueve[4] ?? '')); if (!j) throw new Error(`${guia.id}: ${x.mueve}`); e = A.mover(e, j); }
    const mira = x.mira ? c8(x.mira) : null;
    return { paso: x, e, j, mira, destinos: mira == null ? [] : A.jugadas({ ...e, blancas: deBlancas(e.t[mira]) }).filter((y) => y.de === mira).map((y) => y.a) };
  });
}
