import { espera, h, segmento, urlTapa } from '../dom.js';
import * as A from './ajedrez.js';
import * as D from './damas.js';
import { GUIAS, PREGUNTAS, enPeligro, motivos, recorrer } from './guia.js';
import { bandera, comoMueve, ficha, mina as dibujarMina, nombrePieza, pieza, tintes } from './piezas.js';
import { CAMPOS, barajar, destapar, esBlackjack, mazo, minar, pagar, puntos, sumar, vecinas } from './reglas.js';
import { di } from '../textos.js';

const leer = (k, x) => { try { return JSON.parse(localStorage.getItem(`juego-${k}`)) ?? x; } catch { return x; } };
const anotar = (k, v) => localStorage.setItem(`juego-${k}`, JSON.stringify(v));
const NIVELES = () => [['1', di('Fácil', 'Easy')], ['2', di('Medio', 'Medium')], ['3', di('Difícil', 'Hard')]];
const lateral = (...hs) => h('aside', { className: 'j-lado' }, hs);
const rotulo = (x) => h('span', { className: 'j-rotulo', 'aria-hidden': 'true' }, x);
const flechas = (caja, ancho) => caja.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -ancho, ArrowDown: ancho }[e.key], b = [...caja.children], i = b.indexOf(document.activeElement); if (!d || i < 0) return; e.preventDefault(); if (Math.abs(d) === 1 && Math.floor((i + d) / ancho) !== Math.floor(i / ancho)) return; b[i + d]?.focus(); });

/* ---------- Tableros: ajedrez y damas ---------- */
const minuscula = (p) => nombrePieza(p).toLowerCase();
const peonODama = (dama) => (dama ? di('Dama', 'King') : di('Peón', 'Man'));
const fines = (f) => ({ ahogado: di('Tablas: no hay jugadas posibles.', 'Draw: no legal moves.'), cincuenta: di('Tablas: cincuenta jugadas sin capturas ni peones.', 'Draw: fifty moves without captures or pawn moves.'), repeticion: di('Tablas: la posición se repitió tres veces.', 'Draw: the position repeated three times.'), material: di('Tablas: nadie tiene piezas para dar mate.', 'Draw: nobody has enough pieces to mate.'), tablas: di('Tablas: cuarenta movimientos sin capturas.', 'Draw: forty moves without captures.') })[f];

const enFrase = (q) => di({ k: 'el rey', q: 'la dama', r: 'la torre', b: 'el alfil', n: 'el caballo', p: 'el peón' }, { k: 'the king', q: 'the queen', r: 'the rook', b: 'the bishop', n: 'the knight', p: 'the pawn' })[q];
const unaDe = (q) => di({ q: 'una dama', r: 'una torre', b: 'un alfil', n: 'un caballo', p: 'un peón' }, { q: 'a queen', r: 'a rook', b: 'a bishop', n: 'a knight', p: 'a pawn' })[q];
const razon = ({ id, pieza: q }) => ({ mate: di('¡Es jaque mate!', 'It is checkmate!'), corona: di('Corona el peón.', 'It promotes the pawn.'), come: di(`Captura ${unaDe(q)}.`, `It captures ${unaDe(q)}.`), gratis: di(`Captura ${unaDe(q)} sin riesgo inmediato.`, `It captures ${unaDe(q)} at no immediate risk.`), salva: di(`Pone a salvo ${enFrase(q)}, que estaba sin defensa.`, `It saves ${enFrase(q)}, which was undefended.`), jaque: di('Da jaque.', 'It gives check.'), sale: di('Responde al jaque.', 'It answers the check.'), enroque: di('Protege a tu rey y activa la torre.', 'It protects your king and activates the rook.'), amenaza: di(`Amenaza ${unaDe(q)}.`, `It threatens ${unaDe(q)}.`), desarrollo: di('Pone en juego otra pieza.', 'It brings another piece into play.'), centro: di('Ocupa el centro.', 'It takes the center.'), mejora: di('Mejora tu posición.', 'It improves your position.') })[id];

/** Mini guías con un tablero pequeño que avanza paso a paso. */
function guias() {
  const caja = h('div', { className: 'j-guias' });
  function indice(foco) {
    caja.replaceChildren(h('h4', {}, di('Antes de cada jugada', 'Before every move')), h('ul', { className: 'j-preguntas' }, PREGUNTAS.map((x) => h('li', {}, di(...x)))), h('h4', {}, di('Mini guías', 'Mini guides')),
      h('div', { className: 'j-indice' }, GUIAS.map((g) => h('button', { 'data-guia': g.id, onclick: () => abrir(g) }, di(...g.nombre)))));
    if (foco) caja.querySelector(`[data-guia=${foco}]`)?.focus();
  }
  function abrir(g) {
    const pasos = recorrer(g), mini = h('div', { className: 'j-tablero ajedrez j-mini', role: 'img' }), texto = h('p', { className: 'j-paso', role: 'status' }), cuenta = h('span', { className: 'nota' });
    let i = 0;
    const antes = h('button', { onclick: () => ir(i - 1) }, di('Anterior', 'Back')), sigue = h('button', { className: 'primario', onclick: () => (i === pasos.length - 1 ? indice(g.id) : ir(i + 1)) });
    function ir(n) {
      i = n;
      const { e, j, mira, destinos, paso } = pasos[i];
      mini.replaceChildren(...e.t.map((p, c) => h('span', { className: [((c >> 3) + c) % 2 ? 'oscura' : 'clara', c === mira && 'elegida', destinos.includes(c) && 'destino', destinos.includes(c) && p !== '.' && 'presa', j && (c === j.de || c === j.a) && 'ultima'].filter(Boolean).join(' ') }, [c % 8 === 0 && h('i', { className: 'fila' }, String(8 - (c >> 3))), c > 55 && h('i', { className: 'columna' }, 'abcdefgh'[c & 7]), p !== '.' && pieza(p.toLowerCase(), p < 'a')].filter(Boolean))));
      mini.setAttribute('aria-label', e.t.flatMap((p, c) => (p === '.' ? [] : [`${minuscula(p.toLowerCase())} ${p < 'a' ? di('blanco', 'white') : di('negro', 'black')} ${A.nombre(c)}`])).join(', '));
      texto.textContent = di(paso.es, paso.en); cuenta.textContent = di(`Paso ${i + 1} de ${pasos.length}`, `Step ${i + 1} of ${pasos.length}`);
      antes.disabled = i === 0; sigue.textContent = i === pasos.length - 1 ? di('Terminar', 'Finish') : di('Siguiente', 'Next');
    }
    caja.replaceChildren(h('button', { className: 'texto j-volver', onclick: () => indice(g.id) }, di('← Todas las guías', '← All guides')), h('h4', {}, di(...g.nombre)), mini, h('div', { className: 'j-pasos' }, antes, sigue, cuenta), texto);
    ir(0); sigue.focus();
  }
  indice();
  return caja;
}

function tablero(juego) {
  const esAjedrez = juego === 'ajedrez', nuevo = () => (esAjedrez ? A.leerFen(A.INICIO) : D.inicial()), M = esAjedrez ? A : D;
  const g = leer(juego, null), caja = h('div', { className: `j-tablero ${juego}`, role: 'group', 'aria-label': esAjedrez ? di('Tablero de ajedrez', 'Chessboard') : di('Tablero de damas', 'Checkers board') }), estadoTexto = h('p', { className: 'j-estado', role: 'status' }), jugadasLista = h('ol', { className: 'j-jugadas' }), mandos = h('div', { className: 'j-mandos' }), coronar = h('div', { className: 'j-coronar' }), guia = h('div', { className: 'j-guia' }), capturadas = h('div', { className: 'j-capturadas' });
  let nivel = g?.nivel ?? '1', yoBlancas = g?.yoBlancas ?? true, hist = g?.hist?.length ? g.hist : [{ e: nuevo() }], elegida = null, ruta = [], pensando = false, mente = null, turno = 0, voltear = null, pista = null, asesor = null, porReiniciar = 0;
  const acciones = h('div', { className: 'j-acciones' });
  const olvidar = () => { pista = null; voltear = null; asesor?.terminate(); asesor = null; clearTimeout(porReiniciar); porReiniciar = 0; };
  /** Busca una buena jugada en otro hilo y la marca en el tablero. */
  function pedirPista() {
    if (pensando || !mio() || fin()) return;
    olvidar(); elegida = null; coronar.replaceChildren();
    const este = turno, largo = hist.length;
    pista = { buscando: true }; pintar();
    const mostrar = (j) => { if (este !== turno || largo !== hist.length || !caja.isConnected) return; asesor?.terminate(); asesor = null; pista = { j }; pintar(); };
    asesor = new Worker(new URL('./mente.js', import.meta.url), { type: 'module' });
    asesor.onmessage = ({ data }) => mostrar(data); asesor.onerror = () => mostrar(A.pensar(e(), 2, claves().slice(0, -1)));
    asesor.postMessage({ juego, estado: e(), nivel: 3, historia: claves().slice(0, -1) });
  }
  /** Con una partida en curso, pide un segundo toque para no perderla por error. */
  function reiniciar() {
    if (hist.length < 3 || fin() || porReiniciar) { empezar(); return; }
    porReiniciar = setTimeout(() => { porReiniciar = 0; if (caja.isConnected) pintar(); }, 4000); pintar();
  }
  const e = () => hist.at(-1).e, claves = () => (esAjedrez ? hist.map((x) => A.clave(x.e)) : []), fin = () => (esAjedrez ? A.final(e(), claves()) : D.final(e())), mio = () => e().blancas === yoBlancas;
  const guardar = () => anotar(juego, { nivel, yoBlancas, hist: fin() ? [] : hist });
  const llega = (j) => (esAjedrez ? j.a : j.ruta[ruta.length]);
  const posibles = () => (elegida == null ? [] : M.jugadas(e()).filter((j) => j.de === elegida && (esAjedrez || ruta.every((c, i) => j.ruta[i] === c))));
  const casillaTexto = (c) => A.nombre(c);
  /** En la versión Pro la pieza se desliza hasta su casilla, salto por salto. */
  function deslizar(j) {
    if (!caja.closest('.pro') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const boton = (c) => casillas[yoBlancas ? c : 63 - c], ruta = esAjedrez ? [j.a] : j.ruta, pares = [[boton(j.de), boton(ruta.at(-1)), ruta]];
    if (j.enroque) { const corto = j.a > j.de; pares.push([boton(corto ? j.a + 1 : j.a - 2), boton(corto ? j.a - 1 : j.a + 1), [corto ? j.a - 1 : j.a + 1]]); }
    for (const [de, a, pasos] of pares) {
      const f = a.querySelector('.figura'), fin = a.getBoundingClientRect(), punto = (b) => { const r = b.getBoundingClientRect(); return { transform: `translate(${r.left - fin.left}px, ${r.top - fin.top}px)` }; };
      if (!f) continue;
      a.style.zIndex = 3;
      f.animate([punto(de), ...pasos.map((c) => punto(boton(c)))], { duration: 200 + pasos.length * 90, easing: pasos.length > 1 ? 'linear' : 'cubic-bezier(.3,.7,.3,1)' }).onfinish = () => { a.style.zIndex = ''; };
    }
  }
  function jugar(j) {
    const texto = esAjedrez ? A.notacion(e(), j) : `${casillaTexto(j.de)}${j.come.length ? 'x' : '-'}${casillaTexto(j.ruta.at(-1))}`;
    olvidar(); hist.push({ e: M.mover(e(), j), j, texto }); elegida = null; ruta = []; coronar.replaceChildren(); guardar(); pintar(); deslizar(j);
    const f = fin();
    if (f) { const ganaste = !mio() && (f === 'mate' || f === 'gana'), m = leer(`${juego}-marca`, { gana: 0, pierde: 0, tablas: 0 }); m[f === 'mate' || f === 'gana' ? (ganaste ? 'gana' : 'pierde') : 'tablas']++; anotar(`${juego}-marca`, m); pintar(); } else responder();
  }
  function responder() {
    if (mio() || fin()) return;
    const este = ++turno, desde = Date.now(); pensando = true; pintar();
    mente ??= new Worker(new URL('./mente.js', import.meta.url), { type: 'module' });
    mente.onmessage = ({ data }) => setTimeout(() => { if (este !== turno || !caja.isConnected) return; pensando = false; jugar(data); }, Math.max(0, 450 - (Date.now() - desde)));
    mente.onerror = () => { pensando = false; if (este === turno) jugar(M.pensar(e(), 1, claves())); };
    mente.postMessage({ juego, estado: e(), nivel: Number(nivel), historia: claves().slice(0, -1) });
  }
  function tocar(c) {
    if (pensando || !mio() || fin()) return;
    const js = posibles().filter((j) => llega(j) === c);
    if (js.length) {
      if (esAjedrez && js.length > 1) { coronar.replaceChildren(h('p', {}, di('¿En qué se convierte el peón?', 'What does the pawn become?')), h('div', {}, js.map((j) => h('button', { 'aria-label': minuscula(j.corona), title: minuscula(j.corona), onclick: () => jugar(j) }, pieza(j.corona, yoBlancas))))); coronar.querySelector('button').focus(); return; }
      if (!esAjedrez) { ruta.push(c); const quedan = posibles(); if (quedan.some((j) => j.ruta.length > ruta.length)) { pintar(); return; } jugar(quedan[0]); return; }
      jugar(js[0]); return;
    }
    if (ruta.length) return;
    const p = e().t[c]; coronar.replaceChildren();
    elegida = p !== '.' && (esAjedrez ? p < 'a' : p.toLowerCase() === 'b') === yoBlancas && c !== elegida ? c : null;
    pintar();
  }
  function deshacer() { olvidar(); turno++; pensando = false; hist.pop(); if (!mio() && hist.length > 1) hist.pop(); if (!mio()) hist = [{ e: nuevo() }]; elegida = null; ruta = []; coronar.replaceChildren(); guardar(); pintar(); responder(); }
  function empezar() { olvidar(); turno++; pensando = false; hist = [{ e: nuevo() }]; elegida = null; ruta = []; coronar.replaceChildren(); guardar(); pintar(); responder(); }
  const casillas = Array.from({ length: 64 }, (_, i) => h('button', { onclick: () => tocar(yoBlancas ? i : 63 - i) }));
  caja.append(...casillas); flechas(caja, 8);
  function pintar() {
    const { t } = e(), f = fin(), ult = hist.at(-1).j, js = posibles(), destinos = new Set(js.map(llega)), jaque = esAjedrez && A.enJaque(e()) ? t.indexOf(e().blancas ? 'K' : 'k') : -1, obligadas = !esAjedrez && mio() && !pensando && !ruta.length ? new Set(D.jugadas(e()).filter((j) => j.come.length).map((j) => j.de)) : new Set();
    casillas.forEach((b, i) => {
      const c = yoBlancas ? i : 63 - i, p = ruta.length ? (c === elegida ? '.' : c === ruta.at(-1) ? t[elegida] : t[c]) : t[c], blanca = esAjedrez ? p < 'a' : p.toLowerCase() === 'b';
      b.className = [((c >> 3) + c) % 2 ? 'oscura' : 'clara', pista?.j && c === pista.j.de && 'pista-de', pista?.j && c === pista.j.a && 'pista-a', c === elegida && 'elegida', destinos.has(c) && 'destino', destinos.has(c) && t[c] !== '.' && 'presa', c === jaque && 'jaque', obligadas.has(c) && 'debe', ult && (c === ult.de || c === (ult.a ?? ult.ruta.at(-1))) && 'ultima'].filter(Boolean).join(' ');
      const f8 = c >> 3, k8 = c & 7, borde = yoBlancas ? [k8 === 0, f8 === 7] : [k8 === 7, f8 === 0];
      b.replaceChildren(...[borde[0] && h('i', { className: 'fila' }, String(8 - f8)), borde[1] && h('i', { className: 'columna' }, 'abcdefgh'[k8]), p !== '.' && (esAjedrez ? pieza(p.toLowerCase(), blanca) : ficha(blanca, p === 'B' || p === 'N'))].filter(Boolean));
      b.title = p === '.' ? '' : esAjedrez ? nombrePieza(p.toLowerCase()) : peonODama(p === 'B' || p === 'N');
      const quien = p === '.' ? di('vacía', 'empty') : `${esAjedrez ? minuscula(p.toLowerCase()) : peonODama(p === 'B' || p === 'N').toLowerCase()}, ${blanca ? di('blancas', 'white') : di('negras', 'black')}`;
      b.setAttribute('aria-label', `${casillaTexto(c)}, ${quien}${destinos.has(c) ? di(', puedes ir aquí', ', you can move here') : ''}${pista?.j?.a === c ? di(', jugada sugerida', ', suggested move') : ''}`);
    });
    const ganoYo = !mio();
    estadoTexto.textContent = f ? (f === 'mate' ? (ganoYo ? di('¡Jaque mate! Ganaste.', 'Checkmate! You won.') : di('Jaque mate. Esta vez ganó la app.', 'Checkmate. The app won this time.')) : f === 'gana' ? (ganoYo ? di('¡Ganaste!', 'You won!') : di('Ganó la app.', 'The app won.')) : fines(f)) : pensando ? di('Pensando…', 'Thinking…') : ruta.length ? di('Sigue comiendo con la misma pieza.', 'Keep capturing with the same piece.') : jaque >= 0 ? di('Estás en jaque.', 'You are in check.') : obligadas.size ? di('Te toca, y debes comer.', 'Your turn, and you must capture.') : di('Te toca jugar.', 'Your turn.');
    const tomada = elegida == null ? null : t[elegida];
    const flojas = pista?.j ? enPeligro(e(), yoBlancas).filter((c) => c !== pista.j.de) : [];
    guia.classList.toggle('con-pista', !!pista);
    guia.replaceChildren(...(pista?.buscando ? [espera(di('Buscando una buena jugada…', 'Looking for a good move…'), true)] : pista ? [pieza(t[pista.j.de].toLowerCase(), yoBlancas), h('p', {}, h('b', {}, pista.j.enroque ? di('Enroque', 'Castle') : `${nombrePieza(t[pista.j.de].toLowerCase())} ${di('de', 'from')} ${A.nombre(pista.j.de)} ${di('a', 'to')} ${A.nombre(pista.j.a)}`), '. ', motivos(e(), pista.j).map(razon).join(' '), flojas.length ? di(` Ojo: ${enFrase(t[flojas[0]].toLowerCase())} de ${A.nombre(flojas[0])} está sin defensa.`, ` Careful: ${enFrase(t[flojas[0]].toLowerCase())} on ${A.nombre(flojas[0])} is undefended.`) : '')] : tomada && tomada !== '.' ? [esAjedrez ? pieza(tomada.toLowerCase(), yoBlancas) : ficha(yoBlancas, tomada === 'B' || tomada === 'N'), h('p', {}, h('b', {}, esAjedrez ? nombrePieza(tomada.toLowerCase()) : peonODama(tomada === 'B' || tomada === 'N')), ` ${di('se mueve', 'moves')} ${esAjedrez ? comoMueve(tomada.toLowerCase()) : tomada === 'B' || tomada === 'N' ? di('en diagonal, cuantas casillas quiera, adelante y atrás.', 'diagonally, as far as it wants, forward and back.') : di('una casilla en diagonal hacia adelante. Si llega al otro lado, se corona.', 'one square diagonally forward. If it reaches the far side, it is crowned.')}`)] : [h('p', {}, di('Toca una pieza tuya para ver cómo se mueve.', 'Tap one of your pieces to see how it moves.'))]));
    const comidas = (blancas) => { const parte = (esAjedrez ? A.leerFen(A.INICIO) : D.inicial()).t, de = (x, q) => x.filter((o) => o === q).length; return (esAjedrez ? 'qrbnp' : 'b').split('').flatMap((q) => { const y = esAjedrez ? (blancas ? q.toUpperCase() : q) : blancas ? 'b' : 'n', hay = de(t, y) + (esAjedrez ? 0 : de(t, y.toUpperCase())); return Array(Math.max(0, de(parte, y) - hay)).fill(q); }); };
    capturadas.replaceChildren(...[[!yoBlancas, di('Comiste', 'You took')], [yoBlancas, di('Te comieron', 'You lost')]].map(([b, n]) => h('div', {}, h('span', {}, n), h('div', {}, comidas(b).length ? comidas(b).map((q) => (esAjedrez ? pieza(q, b) : ficha(b))) : di('nada todavía', 'nothing yet')))));
    const textos = hist.slice(1).map((x) => x.texto);
    jugadasLista.replaceChildren(...Array.from({ length: Math.ceil(textos.length / 2) }, (_, i) => h('li', {}, h('span', {}, textos[i * 2]), h('span', {}, textos[i * 2 + 1] ?? '')))); jugadasLista.scrollTop = 1e6;
    acciones.replaceChildren(...[esAjedrez && h('button', { 'data-foco': 'pista', disabled: !!f || pensando || !mio() || !!pista?.buscando, onclick: pedirPista }, di('Dame una pista', 'Give me a hint')), h('button', { 'data-foco': 'deshacer', disabled: hist.length < 2, onclick: deshacer }, di('Deshacer', 'Undo')), h('button', { 'data-foco': 'reiniciar', className: f ? 'primario' : porReiniciar ? 'confirma' : '', onclick: reiniciar }, f ? di('Jugar otra', 'Play again') : porReiniciar ? di('Toca otra vez para reiniciar', 'Tap again to restart') : di('Reiniciar partida', 'Restart game'))].filter(Boolean));
    const m = leer(`${juego}-marca`, { gana: 0, pierde: 0, tablas: 0 });
    mandos.replaceChildren(rotulo(di('Nivel', 'Level')), segmento('nivel', di('Nivel', 'Level'), NIVELES(), nivel, (n) => { nivel = n; guardar(); pintar(); }), rotulo(di('Juegas con', 'You play')), segmento('lado', di('Juegas con', 'You play'), [['b', di('Blancas', 'White')], ['n', di('Negras', 'Black')]], yoBlancas ? 'b' : 'n', (x) => { if ((x === 'b') === yoBlancas) return; if (hist.length > 2 && !f && voltear !== x) { voltear = x; estadoTexto.textContent = di('Cambiar de color empieza otra partida. Toca de nuevo para confirmar.', 'Switching color starts a new game. Tap again to confirm.'); return; } voltear = null; yoBlancas = x === 'b'; empezar(); }),
      h('p', { className: 'nota' }, di(`Ganadas ${m.gana}, perdidas ${m.pierde}, tablas ${m.tablas}`, `Won ${m.gana}, lost ${m.pierde}, drawn ${m.tablas}`)));
  }
  pintar(); setTimeout(responder);
  const reglas = esAjedrez ? di('Toca una pieza y luego su destino. Están todas las reglas: enroque, captura al paso, coronación y tablas.', 'Tap a piece, then where it goes. All the rules are here: castling, en passant, promotion and draws.') : di('Comer es obligatorio, y si hay varias opciones debes comer la mayor cantidad. La dama se mueve a cualquier distancia. Los peones comen solo hacia adelante.', 'Capturing is mandatory, and you must take the most pieces you can. Kings move any distance. Men only capture forward.');
  const partida = h('div', { className: 'j-hoja' }, estadoTexto, acciones, coronar, guia, capturadas, mandos, h('p', { className: 'nota' }, reglas), h('h4', {}, di('Jugadas', 'Moves')), jugadasLista), hojas = h('div');
  const aprender = esAjedrez ? guias() : null;
  const verHoja = (k) => { hojas.replaceChildren(segmento('hoja', di('Partida o guías', 'Game or guides'), [['partida', di('Partida', 'Game')], ['guias', di('Mini guías', 'Mini guides')]], k, verHoja)); partida.hidden = k !== 'partida'; aprender.hidden = k !== 'guias'; };
  if (esAjedrez) verHoja('partida');
  return { el: h('div', { className: 'j-mesa' }, caja, lateral(...(esAjedrez ? [hojas, partida, aprender] : [partida]))), limpiar: () => { olvidar(); turno++; mente?.terminate(); } };
}

/* ---------- Buscaminas ---------- */
function buscaminas() {
  let nivel = leer('minas-nivel', 'facil'), campo, abiertas, banderas, fin, inicio, reloj, modo = 'abrir';
  const caja = h('div', { className: 'j-minas', role: 'group', 'aria-label': di('Campo minado', 'Minefield') }), estado = h('p', { className: 'j-estado', role: 'status' }), datos = h('div', { className: 'j-datos' }), mandos = h('div', { className: 'j-mandos' });
  const TAMANOS = { facil: di('Fácil', 'Easy'), medio: di('Medio', 'Medium'), dificil: di('Difícil', 'Hard') };
  const segundos = () => (inicio ? Math.floor(((fin?.hora ?? Date.now()) - inicio) / 1000) : 0);
  function cifras() { const [, , m] = CAMPOS[nivel], mejor = leer(`minas-${nivel}`, null); datos.replaceChildren(...[[di('Minas', 'Mines'), m - banderas.size], [di('Tiempo', 'Time'), `${segundos()} s`], [di('Tu récord', 'Your record'), mejor ? `${mejor} s` : di('sin marca', 'none yet')]].map(([a, b]) => h('div', {}, h('span', {}, a), h('strong', {}, String(b))))); }
  function empezar() {
    clearInterval(reloj); campo = null; abiertas = new Set(); banderas = new Set(); fin = null; inicio = 0;
    const [an, al] = CAMPOS[nivel];
    caja.style.setProperty('--an', an); caja.style.setProperty('--al', al);
    caja.replaceChildren(...Array.from({ length: an * al }, (_, i) => h('button', { onclick: () => tocar(i), oncontextmenu: (e) => { e.preventDefault(); marcar(i); }, onkeydown: (e) => { if (e.key.toLowerCase() === 'b') marcar(i); } })));
    pintar();
  }
  function marcar(i) { if (fin || abiertas.has(i)) return; if (!banderas.delete(i)) banderas.add(i); pintar(); }
  function tocar(i) {
    if (fin) return;
    const [an, al, m] = CAMPOS[nivel];
    if (modo === 'marcar' && !abiertas.has(i)) { marcar(i); return; }
    if (banderas.has(i)) return;
    if (!campo) { campo = minar(an, al, m, i); inicio = Date.now(); reloj = setInterval(cifras, 1000); }
    let van = [i];
    if (abiertas.has(i)) { const vs = vecinas(i, an, al); if (!campo[i] || vs.filter((v) => banderas.has(v)).length !== campo[i]) return; van = vs.filter((v) => !banderas.has(v) && !abiertas.has(v)); }
    for (const v of van) abiertas = destapar(campo, an, al, v, abiertas, banderas);
    const choque = van.find((v) => campo[v] === -1);
    if (choque !== undefined) terminar(false, choque);
    else if (abiertas.size === an * al - m) terminar(true);
    pintar();
  }
  function terminar(gano, choque) { clearInterval(reloj); fin = { gano, choque, hora: Date.now() }; if (gano) { const s = Math.max(1, segundos()), mejor = leer(`minas-${nivel}`, null); fin.record = !mejor || s < mejor; if (fin.record) anotar(`minas-${nivel}`, s); campo.forEach((c, i) => c === -1 && banderas.add(i)); } }
  function pintar() {
    const an = CAMPOS[nivel][0];
    [...caja.children].forEach((b, i) => {
      const ab = abiertas.has(i), mina = campo?.[i] === -1, ver = fin && !fin.gano && mina && !banderas.has(i), mala = fin && banderas.has(i) && !mina;
      b.className = [ab && !mina ? `abierta n${campo[i]}` : '', ver && 'mina', i === fin?.choque && 'choque', banderas.has(i) && 'bandera', mala && 'mala'].filter(Boolean).join(' ');
      const dibujo = ver ? 'mina' : mala ? 'mala' : banderas.has(i) ? 'bandera' : '';
      if (b.dataset.dibujo !== dibujo) { b.dataset.dibujo = dibujo; b.replaceChildren(...(dibujo === 'mina' ? [dibujarMina()] : dibujo ? [bandera()] : [])); }
      const texto = dibujo ? '' : ab && campo[i] > 0 ? String(campo[i]) : '';
      if (!dibujo && b.textContent !== texto) b.textContent = texto;
      b.setAttribute('aria-label', `${di('Fila', 'Row')} ${Math.floor(i / an) + 1}, ${di('columna', 'column')} ${i % an + 1}: ${ver ? di('mina', 'mine') : banderas.has(i) ? di('marcada', 'flagged') : ab ? (campo[i] || di('vacía', 'empty')) : di('tapada', 'covered')}`);
    });
    cifras();
    estado.textContent = fin ? (fin.gano ? (fin.record ? di('¡Campo limpio, y es tu récord!', 'All clear, and it is your record!') : di('¡Campo limpio!', 'All clear!')) : di('Había una mina. ¿Otra?', 'That was a mine. Again?')) : campo ? di('Vas bien.', 'So far so good.') : di('Toca cualquier casilla: la primera nunca explota.', 'Tap any square: the first one never explodes.');
    mandos.replaceChildren(rotulo(di('Tamaño', 'Size')), segmento('minas', di('Tamaño', 'Size'), Object.keys(CAMPOS).map((k) => [k, TAMANOS[k]]), nivel, (k) => { nivel = k; anotar('minas-nivel', k); empezar(); }), rotulo(di('Al tocar', 'On tap')), segmento('modo', di('Al tocar', 'On tap'), [['abrir', di('Destapar', 'Uncover')], ['marcar', di('Poner bandera', 'Flag')]], modo, (k) => { modo = k; pintar(); }), h('button', { className: fin ? 'primario' : '', onclick: empezar }, di('Juego nuevo', 'New game')));
  }
  caja.addEventListener('keydown', (e) => { const an = CAMPOS[nivel][0], d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -an, ArrowDown: an }[e.key], i = [...caja.children].indexOf(document.activeElement); if (!d || i < 0) return; e.preventDefault(); if (Math.abs(d) === 1 && Math.floor((i + d) / an) !== Math.floor(i / an)) return; caja.children[i + d]?.focus(); });
  empezar();
  return { el: h('div', { className: 'j-mesa' }, caja, lateral(estado, datos, mandos, h('p', { className: 'nota' }, di('El número dice cuántas minas hay alrededor. Clic derecho o la tecla B ponen una bandera. Si ya marcaste todas las de un número, tócalo para abrir el resto.', 'The number tells how many mines are around it. Right click or the B key plants a flag. Once all the mines of a number are flagged, tap it to open the rest.')))), limpiar: () => clearInterval(reloj) };
}

/* ---------- Blackjack ---------- */
function blackjack() {
  let fichas = leer('fichas', 500), apuesta = Math.min(leer('apuesta', 20), fichas), cartas = mazo(), manos = [], casa = [], cual = 0, fase = 'apuesta', aviso = '', espera;
  const mesa = h('div', { className: 'j-paño' }), estado = h('p', { className: 'j-estado', role: 'status' }), mandos = h('div', { className: 'j-mandos' }), sacar = () => { if (cartas.length < 60) cartas = mazo(); return cartas.pop(); };
  const naipe = (c, tapada) => h('div', { className: `j-carta${tapada ? ' tapada' : ''}${'♥♦'.includes(c.p) ? ' roja' : ''}`, 'data-v': c.v, role: 'img', 'aria-label': tapada ? di('carta tapada', 'face-down card') : `${c.v} ${di('de', 'of')} ${{ '♠': di('picas', 'spades'), '♥': di('corazones', 'hearts'), '♦': di('diamantes', 'diamonds'), '♣': di('tréboles', 'clubs') }[c.p]}` }, tapada ? '' : [h('b', {}, c.v, h('small', {}, `${c.p}\uFE0E`)), h('div', { className: `j-centro c${c.v}` }, 'JQK'.includes(c.v) ? pieza({ J: 'n', Q: 'q', K: 'k' }[c.v], false, 'noble') : Array.from({ length: c.v === 'A' ? 1 : Number(c.v) }, () => h('span', {}, `${c.p}\uFE0E`))), h('b', { className: 'vuelta' }, c.v, h('small', {}, `${c.p}\uFE0E`))]);
  const total = (cs) => { const s = sumar(cs); return `${s.total}${s.blanda && s.total < 21 ? di(' (con as)', ' (with ace)') : ''}`; };
  function repartir() { if (apuesta > fichas || !apuesta) return; fichas -= apuesta; anotar('apuesta', apuesta); manos = [{ cartas: [sacar(), sacar()], apuesta }]; casa = [sacar(), sacar()]; cual = 0; fase = 'juego'; anotar('fichas', fichas + apuesta); if (esBlackjack(manos[0].cartas) || esBlackjack(casa)) cerrar(); else pintar(); }
  function pedir() { const m = manos[cual]; m.cartas.push(sacar()); if (sumar(m.cartas).total >= 21) seguir(); else pintar(); }
  function doblar() { const m = manos[cual]; fichas -= m.apuesta; m.apuesta *= 2; m.cartas.push(sacar()); seguir(); }
  function separar() { const [a, b] = manos[0].cartas, ap = manos[0].apuesta; fichas -= ap; manos = [a, b].map((c) => ({ cartas: [c, sacar()], apuesta: ap, separada: true })); cual = 0; if (a.v === 'A') { cual = 1; seguir(); } else if (sumar(manos[0].cartas).total === 21) seguir(); else pintar(); }
  function seguir() { if (cual < manos.length - 1) { cual++; if (sumar(manos[cual].cartas).total === 21) seguir(); else pintar(); } else cerrar(); }
  function cerrar() {
    fase = 'casa'; pintar();
    const vivas = manos.some((m) => sumar(m.cartas).total <= 21 && !(esBlackjack(m.cartas) && !m.separada));
    const paso = () => { if (vivas && sumar(casa).total < 17) { casa.push(sacar()); pintar(); espera = setTimeout(paso, 550); } else {
      const puesto = manos.reduce((s, m) => s + m.apuesta, 0), vuelve = manos.reduce((s, m) => s + pagar(m, casa), 0), saldo = vuelve - puesto;
      fichas += vuelve; anotar('fichas', fichas); fase = 'fin';
      aviso = saldo > 0 ? `${manos.some((m) => esBlackjack(m.cartas) && !m.separada) ? '¡Blackjack! ' : ''}${di(`Ganaste ${saldo} fichas.`, `You won ${saldo} chips.`)}` : saldo < 0 ? di(`Perdiste ${-saldo} fichas.`, `You lost ${-saldo} chips.`) : di('Empate: recuperas tu apuesta.', 'Push: you get your bet back.'); pintar(); } };
    espera = setTimeout(paso, 550);
  }
  function pintar() {
    const tapada = fase === 'juego', m = manos[cual];
    mesa.replaceChildren(h('div', { className: 'j-mano' }, h('p', {}, di('La casa', 'Dealer'), casa.length ? h('b', {}, tapada ? String(puntos(casa[0])) : total(casa)) : ''), h('div', { className: 'j-cartas' }, casa.map((c, i) => naipe(c, tapada && i === 1)))),
      h('div', { className: 'j-tuyas' }, (manos.length ? manos : [{ cartas: [], apuesta: 0 }]).map((x, i) => h('div', { className: `j-mano${fase === 'juego' && i === cual && manos.length > 1 ? ' activa' : ''}` }, h('div', { className: 'j-cartas' }, x.cartas.map((c) => naipe(c))), h('p', {}, manos.length > 1 ? di(`Mano ${i + 1}`, `Hand ${i + 1}`) : di('Tú', 'You'), x.cartas.length ? h('b', {}, total(x.cartas)) : '', x.apuesta ? h('span', {}, di(`apuesta ${x.apuesta}`, `bet ${x.apuesta}`)) : '')))));
    estado.textContent = fase === 'fin' ? aviso : fase === 'casa' ? di('Juega la casa…', 'Dealer’s turn…') : fase === 'juego' ? di('¿Pides otra carta?', 'Another card?') : di('Haz tu apuesta.', 'Place your bet.');
    const libre = fase === 'apuesta' || fase === 'fin';
    if (libre) apuesta = Math.min(apuesta, fichas);
    mandos.replaceChildren(h('div', { className: 'j-datos' }, h('div', {}, h('span', {}, di('Tus fichas', 'Your chips')), h('strong', {}, String(fichas))), h('div', {}, h('span', {}, di('Apuesta', 'Bet')), h('strong', {}, String(apuesta)))),
      ...(libre ? (fichas < 5 ? [h('button', { className: 'primario', onclick: () => { fichas = 500; apuesta = 20; anotar('fichas', fichas); fase = 'apuesta'; manos = []; casa = []; pintar(); } }, di('Recibir 500 fichas nuevas', 'Get 500 new chips'))]
        : [h('div', { className: 'j-fichas' }, [5, 20, 50, 100].map((x) => h('button', { disabled: apuesta + x > fichas, 'aria-label': di(`Sumar ${x} a la apuesta`, `Add ${x} to the bet`), onclick: () => { apuesta += x; pintar(); } }, `+${x}`)), h('button', { onclick: () => { apuesta = 5; pintar(); } }, di('Mínimo', 'Minimum'))), h('button', { className: 'primario', disabled: !apuesta, onclick: repartir }, di('Repartir', 'Deal'))])
        : [h('div', { className: 'j-fichas' }, h('button', { className: 'primario', disabled: fase !== 'juego', onclick: pedir }, di('Pedir', 'Hit')), h('button', { disabled: fase !== 'juego', onclick: seguir }, di('Plantarse', 'Stand')), h('button', { disabled: fase !== 'juego' || m.cartas.length !== 2 || fichas < m.apuesta, onclick: doblar }, di('Doblar', 'Double')), h('button', { disabled: fase !== 'juego' || manos.length > 1 || m.cartas.length !== 2 || puntos(m.cartas[0]) !== puntos(m.cartas[1]) || fichas < m.apuesta, onclick: separar }, di('Separar', 'Split')))]));
  }
  pintar();
  return { el: h('div', { className: 'j-mesa' }, mesa, lateral(estado, mandos, h('p', { className: 'nota' }, di('Fichas de mentira, sin dinero real. Gana quien se acerca más a 21 sin pasarse. La casa se planta en 17 y el blackjack paga 3 a 2.', 'Play chips, no real money. Closest to 21 without going over wins. The dealer stands on 17 and blackjack pays 3 to 2.')))), limpiar: () => { clearTimeout(espera); if (fase === 'casa') anotar('fichas', fichas + manos.reduce((s, x) => s + pagar(x, casa), 0)); } };
}

/* ---------- Memoria con las portadas ---------- */
function memoria({ libros }) {
  let pares = leer('memoria-pares', '8'), cartas, vistas, halladas, intentos, espera;
  const caja = h('div', { className: 'j-memoria' }), estado = h('p', { className: 'j-estado', role: 'status' }), mandos = h('div', { className: 'j-mandos' });
  const conTapa = [...new Map(libros.filter((l) => l.portada).map((l) => [l.titulo, l])).values()];
  function empezar() { clearTimeout(espera); cartas = barajar(barajar(conTapa).slice(0, Number(pares)).flatMap((l) => [l, l])); vistas = []; halladas = new Set(); intentos = 0; caja.style.setProperty('--an', pares === '8' ? 4 : pares === '12' ? 6 : 8);
    caja.replaceChildren(...cartas.map((l, i) => h('button', { onclick: () => tocar(i) }, h('span', { className: 'giro' }, h('span', { className: 'dorso' }, '✦'), h('img', { src: urlTapa(l.portada, 420), alt: '' }))))); pintar(); }
  function tocar(i) {
    if (vistas.length === 2 || vistas.includes(i) || halladas.has(cartas[i].id)) return;
    vistas.push(i);
    if (vistas.length === 2) { intentos++; const [a, b] = vistas.map((x) => cartas[x]); if (a.id === b.id) { halladas.add(a.id); vistas = []; if (halladas.size === cartas.length / 2) { const m = leer(`memoria-${pares}`, null); if (!m || intentos < m) anotar(`memoria-${pares}`, intentos); } } else espera = setTimeout(() => { vistas = []; pintar(); }, 950); }
    pintar();
  }
  function pintar() {
    const listo = halladas.size === cartas.length / 2, mejor = leer(`memoria-${pares}`, null);
    [...caja.children].forEach((b, i) => { const ver = vistas.includes(i) || halladas.has(cartas[i].id); b.className = `${ver ? 'vista' : ''}${halladas.has(cartas[i].id) ? ' hallada' : ''}`; b.setAttribute('aria-label', ver ? cartas[i].titulo : di(`Carta ${i + 1}`, `Card ${i + 1}`)); });
    estado.textContent = listo ? di(`¡Listo! ${intentos} intentos.`, `Done! ${intentos} tries.`) : intentos ? di(`${halladas.size} de ${cartas.length / 2} parejas, ${intentos} intentos.`, `${halladas.size} of ${cartas.length / 2} pairs, ${intentos} tries.`) : di('Encuentra las parejas entre tus portadas.', 'Find the pairs among your covers.');
    mandos.replaceChildren(rotulo(di('Parejas', 'Pairs')), segmento('pares', di('Parejas', 'Pairs'), [['8', '8'], ['12', '12'], ['16', '16']], pares, (x) => { pares = x; anotar('memoria-pares', x); empezar(); }), h('button', { className: listo ? 'primario' : '', onclick: empezar }, di('Juego nuevo', 'New game')), h('p', { className: 'nota' }, mejor ? di(`Tu mejor marca con ${pares} parejas: ${mejor} intentos.`, `Your best with ${pares} pairs: ${mejor} tries.`) : di('Todavía no tienes marca con esta cantidad.', 'No record with this many pairs yet.')));
  }
  if (conTapa.length < 16) return { el: h('p', { className: 'n-espera' }, di('Necesitas al menos 16 libros con portada para jugar.', 'You need at least 16 books with covers to play.')) };
  empezar();
  return { el: h('div', { className: 'j-mesa' }, caja, lateral(estado, mandos)), limpiar: () => clearTimeout(espera) };
}

/* ---------- ¿De qué libro hablo? ---------- */
export const ocultar = (texto, l) => { const ps = `${l.titulo} ${l.autor}`.split(/[^\p{L}\p{N}]+/u).filter((p) => p.length > 3); return ps.length ? texto.replace(new RegExp(`(?<!\\p{L})(${ps.join('|')})(?!\\p{L})`, 'giu'), '█████') : texto; };
function adivina({ libros }) {
  const unicos = [...new Map(libros.filter((l) => l.descripcion.length > 80 && l.portada).map((l) => [l.titulo, l])).values()];
  let cola = barajar(unicos), racha = 0, bien = 0, van = 0, actual, opciones, elegida;
  const caja = h('div', { className: 'j-adivina' }), estado = h('p', { className: 'j-estado', role: 'status' }), datos = h('div', { className: 'j-datos' });
  function otra() { if (!cola.length) cola = barajar(unicos); actual = cola.pop(); elegida = null; opciones = barajar([actual, ...barajar(unicos.filter((l) => l !== actual && l.autor !== actual.autor)).slice(0, 3)]); pintar(); }
  function elegir(l) { if (elegida) return; elegida = l; van++; if (l === actual) { bien++; racha++; if (racha > leer('racha', 0)) anotar('racha', racha); } else racha = 0; pintar(); caja.querySelector('.primario').focus(); }
  function pintar() {
    caja.replaceChildren(h('blockquote', {}, elegida ? actual.descripcion : ocultar(actual.descripcion, actual).split('█████').flatMap((x, i) => (i ? [h('i', { className: 'tapado', role: 'img', 'aria-label': di('tapado', 'hidden') }), x] : [x]))), h('div', { className: 'j-opciones' }, opciones.map((l) => h('button', { className: elegida ? (l === actual ? 'buena' : l === elegida ? 'mala' : 'otra') : '', onclick: () => elegir(l) }, h('img', { src: urlTapa(l.portada, 420), alt: '' }), h('b', {}, l.titulo), h('small', {}, l.autor)))), elegida ? h('button', { className: 'primario', onclick: otra }, di('Otro libro', 'Another book')) : '');
    estado.textContent = !elegida ? di('¿De qué libro hablo?', 'Which book is it?') : elegida === actual ? di('¡Ese es!', 'That’s the one!') : di(`Era ${actual.titulo}.`, `It was ${actual.titulo}.`);
    datos.replaceChildren(...[[di('Aciertos', 'Correct'), di(`${bien} de ${van}`, `${bien} of ${van}`)], [di('Racha', 'Streak'), racha], [di('Mejor racha', 'Best streak'), leer('racha', 0)]].map(([a, b]) => h('div', {}, h('span', {}, a), h('strong', {}, String(b)))));
  }
  if (unicos.length < 8) return { el: h('p', { className: 'n-espera' }, di('Necesitas más libros con descripción y portada para jugar.', 'You need more books with a description and a cover to play.')) };
  otra();
  return { el: h('div', { className: 'j-mesa' }, caja, lateral(estado, datos, h('p', { className: 'nota' }, di('Las pistas salen de las fichas de tu biblioteca, con el título y el autor tapados.', 'Clues come from your library’s book pages, with title and author hidden.')))) };
}

const JUEGOS = { minas: [['Buscaminas', 'Minesweeper'], buscaminas], ajedrez: [['Ajedrez', 'Chess'], () => tablero('ajedrez')], damas: [['Damas', 'Checkers'], () => tablero('damas')], blackjack: [['Blackjack', 'Blackjack'], blackjack], memoria: [['Memoria', 'Memory'], memoria], adivina: [['¿De qué libro hablo?', 'Which book is it?'], adivina] };
export function panelJuegos({ libros }) {
  const zona = h('div', { className: 'j-zona' }), barra = h('div', { className: 'd-pestanas' });
  let limpiar;
  // Automático sigue el nivel de gráficos que la app detectó para este equipo.
  const aspecto = () => localStorage.getItem('juegos-aspecto') ?? 'auto', esPro = () => (aspecto() === 'auto' ? !document.body.classList.contains('fluida') : aspecto() === 'pro');
  const vestir = () => { zona.className = `j-zona ${esPro() ? 'pro' : 'ligera'}`; pie.replaceChildren(h('span', { className: 'j-rotulo' }, di('Aspecto', 'Look')), segmento('aspecto', di('Aspecto', 'Look'), [['auto', `${di('Automático', 'Automatic')} (${document.body.classList.contains('fluida') ? di('Ligera', 'Light') : 'Pro'})`], ['pro', 'Pro'], ['ligera', di('Ligera', 'Light')]], aspecto(), (x) => { localStorage.setItem('juegos-aspecto', x); vestir(); pie.querySelector('[aria-pressed=true]').focus(); })); };
  const pie = h('div', { className: 'j-aspecto' });
  const ir = (k) => { limpiar?.(); localStorage.setItem('juego', k); const enBarra = barra.contains(document.activeElement), r = JUEGOS[k][1]({ libros }); limpiar = r.limpiar; barra.replaceChildren(segmento('juegos', di('Juegos', 'Games'), Object.entries(JUEGOS).map(([id, [n]]) => [id, di(...n)]), k, ir)); zona.replaceChildren(r.el); if (enBarra) barra.querySelector('[aria-pressed=true]').focus(); };
  ir(JUEGOS[localStorage.getItem('juego')] ? localStorage.getItem('juego') : 'minas');
  vestir();
  return { el: h('div', { className: 'd' }, tintes(), barra, zona, pie), limpiar: () => limpiar?.() };
}
