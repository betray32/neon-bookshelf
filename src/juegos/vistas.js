import { h, segmento } from '../dom.js';
import * as A from './ajedrez.js';
import * as D from './damas.js';
import { MUEVE, NOMBRES, bandera, ficha, mina as dibujarMina, pieza, tintes } from './piezas.js';
import { CAMPOS, barajar, destapar, esBlackjack, mazo, minar, pagar, puntos, sumar, vecinas } from './reglas.js';

const leer = (k, x) => { try { return JSON.parse(localStorage.getItem(`juego-${k}`)) ?? x; } catch { return x; } };
const anotar = (k, v) => localStorage.setItem(`juego-${k}`, JSON.stringify(v));
const NIVELES = [['1', 'Fácil'], ['2', 'Medio'], ['3', 'Difícil']];
const lateral = (...hs) => h('aside', { className: 'j-lado' }, hs);
const rotulo = (x) => h('span', { className: 'j-rotulo', 'aria-hidden': 'true' }, x);
const flechas = (caja, ancho) => caja.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -ancho, ArrowDown: ancho }[e.key], b = [...caja.children], i = b.indexOf(document.activeElement); if (!d || i < 0) return; e.preventDefault(); if (Math.abs(d) === 1 && Math.floor((i + d) / ancho) !== Math.floor(i / ancho)) return; b[i + d]?.focus(); });

/* ---------- Tableros: ajedrez y damas ---------- */
const PIEZA = { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' };
const FINES = { ahogado: 'Tablas: no hay jugadas posibles.', cincuenta: 'Tablas: cincuenta jugadas sin capturas ni peones.', repeticion: 'Tablas: la posición se repitió tres veces.', material: 'Tablas: nadie tiene piezas para dar mate.', tablas: 'Tablas: cuarenta movimientos sin capturas.' };

function tablero(juego) {
  const esAjedrez = juego === 'ajedrez', nuevo = () => (esAjedrez ? A.leerFen(A.INICIO) : D.inicial()), M = esAjedrez ? A : D;
  const g = leer(juego, null), caja = h('div', { className: `j-tablero ${juego}`, role: 'group', 'aria-label': esAjedrez ? 'Tablero de ajedrez' : 'Tablero de damas' }), estadoTexto = h('p', { className: 'j-estado', role: 'status' }), jugadasLista = h('ol', { className: 'j-jugadas' }), mandos = h('div', { className: 'j-mandos' }), coronar = h('div', { className: 'j-coronar' }), guia = h('div', { className: 'j-guia' }), capturadas = h('div', { className: 'j-capturadas' });
  let nivel = g?.nivel ?? '1', yoBlancas = g?.yoBlancas ?? true, hist = g?.hist?.length ? g.hist : [{ e: nuevo() }], elegida = null, ruta = [], pensando = false, mente = null, turno = 0, voltear = null;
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
    hist.push({ e: M.mover(e(), j), j, texto }); elegida = null; ruta = []; coronar.replaceChildren(); guardar(); pintar(); deslizar(j);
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
      if (esAjedrez && js.length > 1) { coronar.replaceChildren(h('p', {}, '¿En qué se convierte el peón?'), h('div', {}, js.map((j) => h('button', { 'aria-label': PIEZA[j.corona], title: PIEZA[j.corona], onclick: () => jugar(j) }, pieza(j.corona, yoBlancas))))); coronar.querySelector('button').focus(); return; }
      if (!esAjedrez) { ruta.push(c); const quedan = posibles(); if (quedan.some((j) => j.ruta.length > ruta.length)) { pintar(); return; } jugar(quedan[0]); return; }
      jugar(js[0]); return;
    }
    if (ruta.length) return;
    const p = e().t[c]; coronar.replaceChildren();
    elegida = p !== '.' && (esAjedrez ? p < 'a' : p.toLowerCase() === 'b') === yoBlancas && c !== elegida ? c : null;
    pintar();
  }
  function deshacer() { turno++; pensando = false; hist.pop(); if (!mio() && hist.length > 1) hist.pop(); if (!mio()) hist = [{ e: nuevo() }]; elegida = null; ruta = []; coronar.replaceChildren(); guardar(); pintar(); responder(); }
  function empezar() { turno++; pensando = false; hist = [{ e: nuevo() }]; elegida = null; ruta = []; coronar.replaceChildren(); guardar(); pintar(); responder(); }
  const casillas = Array.from({ length: 64 }, (_, i) => h('button', { onclick: () => tocar(yoBlancas ? i : 63 - i) }));
  caja.append(...casillas); flechas(caja, 8);
  function pintar() {
    const { t } = e(), f = fin(), ult = hist.at(-1).j, js = posibles(), destinos = new Set(js.map(llega)), jaque = esAjedrez && A.enJaque(e()) ? t.indexOf(e().blancas ? 'K' : 'k') : -1, obligadas = !esAjedrez && mio() && !pensando && !ruta.length ? new Set(D.jugadas(e()).filter((j) => j.come.length).map((j) => j.de)) : new Set();
    casillas.forEach((b, i) => {
      const c = yoBlancas ? i : 63 - i, p = ruta.length ? (c === elegida ? '.' : c === ruta.at(-1) ? t[elegida] : t[c]) : t[c], blanca = esAjedrez ? p < 'a' : p.toLowerCase() === 'b';
      b.className = [((c >> 3) + c) % 2 ? 'oscura' : 'clara', c === elegida && 'elegida', destinos.has(c) && 'destino', destinos.has(c) && t[c] !== '.' && 'presa', c === jaque && 'jaque', obligadas.has(c) && 'debe', ult && (c === ult.de || c === (ult.a ?? ult.ruta.at(-1))) && 'ultima'].filter(Boolean).join(' ');
      const f8 = c >> 3, k8 = c & 7, borde = yoBlancas ? [k8 === 0, f8 === 7] : [k8 === 7, f8 === 0];
      b.replaceChildren(...[borde[0] && h('i', { className: 'fila' }, String(8 - f8)), borde[1] && h('i', { className: 'columna' }, 'abcdefgh'[k8]), p !== '.' && (esAjedrez ? pieza(p.toLowerCase(), blanca) : ficha(blanca, p === 'B' || p === 'N'))].filter(Boolean));
      b.title = p === '.' ? '' : esAjedrez ? NOMBRES[p.toLowerCase()] : p === 'B' || p === 'N' ? 'Dama' : 'Peón';
      const quien = p === '.' ? 'vacía' : esAjedrez ? `${PIEZA[p.toLowerCase()]} ${blanca ? 'blanco' : 'negro'}` : `${p === 'B' || p === 'N' ? 'dama' : 'peón'} ${blanca ? 'blanca' : 'negra'}`;
      b.setAttribute('aria-label', `${casillaTexto(c)}, ${quien}${destinos.has(c) ? ', puedes ir aquí' : ''}`);
    });
    const ganoYo = !mio();
    estadoTexto.textContent = f ? (f === 'mate' ? (ganoYo ? '¡Jaque mate! Ganaste.' : 'Jaque mate. Esta vez ganó la app.') : f === 'gana' ? (ganoYo ? '¡Ganaste!' : 'Ganó la app.') : FINES[f]) : pensando ? 'Pensando…' : ruta.length ? 'Sigue comiendo con la misma pieza.' : jaque >= 0 ? 'Estás en jaque.' : obligadas.size ? 'Te toca, y debes comer.' : 'Te toca jugar.';
    const tomada = elegida == null ? null : t[elegida];
    guia.replaceChildren(...(tomada && tomada !== '.' ? [esAjedrez ? pieza(tomada.toLowerCase(), yoBlancas) : ficha(yoBlancas, tomada === 'B' || tomada === 'N'), h('p', {}, h('b', {}, esAjedrez ? NOMBRES[tomada.toLowerCase()] : tomada === 'B' || tomada === 'N' ? 'Dama' : 'Peón'), ` se mueve ${esAjedrez ? MUEVE[tomada.toLowerCase()] : tomada === 'B' || tomada === 'N' ? 'en diagonal, cuantas casillas quiera, adelante y atrás.' : 'una casilla en diagonal hacia adelante. Si llega al otro lado, se corona.'}`)] : [h('p', {}, 'Toca una pieza tuya para ver cómo se mueve.')]));
    const comidas = (blancas) => { const parte = (esAjedrez ? A.leerFen(A.INICIO) : D.inicial()).t, de = (x, q) => x.filter((o) => o === q).length; return (esAjedrez ? 'qrbnp' : 'b').split('').flatMap((q) => { const y = esAjedrez ? (blancas ? q.toUpperCase() : q) : blancas ? 'b' : 'n', hay = de(t, y) + (esAjedrez ? 0 : de(t, y.toUpperCase())); return Array(Math.max(0, de(parte, y) - hay)).fill(q); }); };
    capturadas.replaceChildren(...[[!yoBlancas, 'Comiste'], [yoBlancas, 'Te comieron']].map(([b, n]) => h('div', {}, h('span', {}, n), h('div', {}, comidas(b).length ? comidas(b).map((q) => (esAjedrez ? pieza(q, b) : ficha(b))) : 'nada todavía'))));
    const textos = hist.slice(1).map((x) => x.texto);
    jugadasLista.replaceChildren(...Array.from({ length: Math.ceil(textos.length / 2) }, (_, i) => h('li', {}, h('span', {}, textos[i * 2]), h('span', {}, textos[i * 2 + 1] ?? '')))); jugadasLista.scrollTop = 1e6;
    const m = leer(`${juego}-marca`, { gana: 0, pierde: 0, tablas: 0 });
    mandos.replaceChildren(rotulo('Nivel'), segmento('nivel', 'Nivel', NIVELES, nivel, (n) => { nivel = n; guardar(); pintar(); }), rotulo('Juegas con'), segmento('lado', 'Juegas con', [['b', 'Blancas'], ['n', 'Negras']], yoBlancas ? 'b' : 'n', (x) => { if ((x === 'b') === yoBlancas) return; if (hist.length > 2 && !f && voltear !== x) { voltear = x; estadoTexto.textContent = 'Cambiar de color empieza otra partida. Toca de nuevo para confirmar.'; return; } voltear = null; yoBlancas = x === 'b'; empezar(); }),
      h('div', { className: 'pie' }, h('button', { disabled: hist.length < 2, onclick: deshacer }, 'Deshacer'), h('button', { className: f ? 'primario' : '', onclick: empezar }, 'Partida nueva')), h('p', { className: 'nota' }, `Ganadas ${m.gana}, perdidas ${m.pierde}, tablas ${m.tablas}`));
  }
  pintar(); setTimeout(responder);
  const reglas = esAjedrez ? 'Toca una pieza y luego su destino. Están todas las reglas: enroque, captura al paso, coronación y tablas.' : 'Comer es obligatorio, y si hay varias opciones debes comer la mayor cantidad. La dama se mueve a cualquier distancia. Los peones comen solo hacia adelante.';
  return { el: h('div', { className: 'j-mesa' }, caja, lateral(estadoTexto, coronar, guia, capturadas, mandos, h('p', { className: 'nota' }, reglas), h('h4', {}, 'Jugadas'), jugadasLista)), limpiar: () => { turno++; mente?.terminate(); } };
}

/* ---------- Buscaminas ---------- */
function buscaminas() {
  let nivel = leer('minas-nivel', 'facil'), campo, abiertas, banderas, fin, inicio, reloj, modo = 'abrir';
  const caja = h('div', { className: 'j-minas', role: 'group', 'aria-label': 'Campo minado' }), estado = h('p', { className: 'j-estado', role: 'status' }), datos = h('div', { className: 'j-datos' }), mandos = h('div', { className: 'j-mandos' });
  const NOMBRES = { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' };
  const segundos = () => (inicio ? Math.floor(((fin?.hora ?? Date.now()) - inicio) / 1000) : 0);
  function cifras() { const [, , m] = CAMPOS[nivel], mejor = leer(`minas-${nivel}`, null); datos.replaceChildren(...[['Minas', m - banderas.size], ['Tiempo', `${segundos()} s`], ['Tu récord', mejor ? `${mejor} s` : 'sin marca']].map(([a, b]) => h('div', {}, h('span', {}, a), h('strong', {}, String(b))))); }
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
      b.setAttribute('aria-label', `Fila ${Math.floor(i / an) + 1}, columna ${i % an + 1}: ${ver ? 'mina' : banderas.has(i) ? 'marcada' : ab ? (campo[i] || 'vacía') : 'tapada'}`);
    });
    cifras();
    estado.textContent = fin ? (fin.gano ? (fin.record ? '¡Campo limpio, y es tu récord!' : '¡Campo limpio!') : 'Había una mina. ¿Otra?') : campo ? 'Vas bien.' : 'Toca cualquier casilla: la primera nunca explota.';
    mandos.replaceChildren(rotulo('Tamaño'), segmento('minas', 'Tamaño', Object.keys(CAMPOS).map((k) => [k, NOMBRES[k]]), nivel, (k) => { nivel = k; anotar('minas-nivel', k); empezar(); }), rotulo('Al tocar'), segmento('modo', 'Al tocar', [['abrir', 'Destapar'], ['marcar', 'Poner bandera']], modo, (k) => { modo = k; pintar(); }), h('button', { className: fin ? 'primario' : '', onclick: empezar }, 'Juego nuevo'));
  }
  caja.addEventListener('keydown', (e) => { const an = CAMPOS[nivel][0], d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -an, ArrowDown: an }[e.key], i = [...caja.children].indexOf(document.activeElement); if (!d || i < 0) return; e.preventDefault(); if (Math.abs(d) === 1 && Math.floor((i + d) / an) !== Math.floor(i / an)) return; caja.children[i + d]?.focus(); });
  empezar();
  return { el: h('div', { className: 'j-mesa' }, caja, lateral(estado, datos, mandos, h('p', { className: 'nota' }, 'El número dice cuántas minas hay alrededor. Clic derecho o la tecla B ponen una bandera. Si ya marcaste todas las de un número, tócalo para abrir el resto.'))), limpiar: () => clearInterval(reloj) };
}

/* ---------- Blackjack ---------- */
function blackjack() {
  let fichas = leer('fichas', 500), apuesta = Math.min(leer('apuesta', 20), fichas), cartas = mazo(), manos = [], casa = [], cual = 0, fase = 'apuesta', aviso = '', espera;
  const mesa = h('div', { className: 'j-paño' }), estado = h('p', { className: 'j-estado', role: 'status' }), mandos = h('div', { className: 'j-mandos' }), sacar = () => { if (cartas.length < 60) cartas = mazo(); return cartas.pop(); };
  const naipe = (c, tapada) => h('div', { className: `j-carta${tapada ? ' tapada' : ''}${'♥♦'.includes(c.p) ? ' roja' : ''}`, 'data-v': c.v, role: 'img', 'aria-label': tapada ? 'carta tapada' : `${c.v} de ${{ '♠': 'picas', '♥': 'corazones', '♦': 'diamantes', '♣': 'tréboles' }[c.p]}` }, tapada ? '' : [h('b', {}, c.v, h('small', {}, `${c.p}\uFE0E`)), h('div', { className: `j-centro c${c.v}` }, 'JQK'.includes(c.v) ? pieza({ J: 'n', Q: 'q', K: 'k' }[c.v], false, 'noble') : Array.from({ length: c.v === 'A' ? 1 : Number(c.v) }, () => h('span', {}, `${c.p}\uFE0E`))), h('b', { className: 'vuelta' }, c.v, h('small', {}, `${c.p}\uFE0E`))]);
  const total = (cs) => { const s = sumar(cs); return `${s.total}${s.blanda && s.total < 21 ? ' (con as)' : ''}`; };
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
      aviso = saldo > 0 ? `${manos.some((m) => esBlackjack(m.cartas) && !m.separada) ? '¡Blackjack! ' : ''}Ganaste ${saldo} fichas.` : saldo < 0 ? `Perdiste ${-saldo} fichas.` : 'Empate: recuperas tu apuesta.'; pintar(); } };
    espera = setTimeout(paso, 550);
  }
  function pintar() {
    const tapada = fase === 'juego', m = manos[cual];
    mesa.replaceChildren(h('div', { className: 'j-mano' }, h('p', {}, 'La casa', casa.length ? h('b', {}, tapada ? String(puntos(casa[0])) : total(casa)) : ''), h('div', { className: 'j-cartas' }, casa.map((c, i) => naipe(c, tapada && i === 1)))),
      h('div', { className: 'j-tuyas' }, (manos.length ? manos : [{ cartas: [], apuesta: 0 }]).map((x, i) => h('div', { className: `j-mano${fase === 'juego' && i === cual && manos.length > 1 ? ' activa' : ''}` }, h('div', { className: 'j-cartas' }, x.cartas.map((c) => naipe(c))), h('p', {}, manos.length > 1 ? `Mano ${i + 1}` : 'Tú', x.cartas.length ? h('b', {}, total(x.cartas)) : '', x.apuesta ? h('span', {}, `apuesta ${x.apuesta}`) : '')))));
    estado.textContent = fase === 'fin' ? aviso : fase === 'casa' ? 'Juega la casa…' : fase === 'juego' ? '¿Pides otra carta?' : 'Haz tu apuesta.';
    const libre = fase === 'apuesta' || fase === 'fin';
    if (libre) apuesta = Math.min(apuesta, fichas);
    mandos.replaceChildren(h('div', { className: 'j-datos' }, h('div', {}, h('span', {}, 'Tus fichas'), h('strong', {}, String(fichas))), h('div', {}, h('span', {}, 'Apuesta'), h('strong', {}, String(apuesta)))),
      ...(libre ? (fichas < 5 ? [h('button', { className: 'primario', onclick: () => { fichas = 500; apuesta = 20; anotar('fichas', fichas); fase = 'apuesta'; manos = []; casa = []; pintar(); } }, 'Recibir 500 fichas nuevas')]
        : [h('div', { className: 'j-fichas' }, [5, 20, 50, 100].map((x) => h('button', { disabled: apuesta + x > fichas, 'aria-label': `Sumar ${x} a la apuesta`, onclick: () => { apuesta += x; pintar(); } }, `+${x}`)), h('button', { onclick: () => { apuesta = 5; pintar(); } }, 'Mínimo')), h('button', { className: 'primario', disabled: !apuesta, onclick: repartir }, 'Repartir')])
        : [h('div', { className: 'j-fichas' }, h('button', { className: 'primario', disabled: fase !== 'juego', onclick: pedir }, 'Pedir'), h('button', { disabled: fase !== 'juego', onclick: seguir }, 'Plantarse'), h('button', { disabled: fase !== 'juego' || m.cartas.length !== 2 || fichas < m.apuesta, onclick: doblar }, 'Doblar'), h('button', { disabled: fase !== 'juego' || manos.length > 1 || m.cartas.length !== 2 || puntos(m.cartas[0]) !== puntos(m.cartas[1]) || fichas < m.apuesta, onclick: separar }, 'Separar'))]));
  }
  pintar();
  return { el: h('div', { className: 'j-mesa' }, mesa, lateral(estado, mandos, h('p', { className: 'nota' }, 'Fichas de mentira, sin dinero real. Gana quien se acerca más a 21 sin pasarse. La casa se planta en 17 y el blackjack paga 3 a 2.'))), limpiar: () => { clearTimeout(espera); if (fase === 'casa') anotar('fichas', fichas + manos.reduce((s, x) => s + pagar(x, casa), 0)); } };
}

/* ---------- Memoria con las portadas ---------- */
function memoria({ libros }) {
  let pares = leer('memoria-pares', '8'), cartas, vistas, halladas, intentos, espera;
  const caja = h('div', { className: 'j-memoria' }), estado = h('p', { className: 'j-estado', role: 'status' }), mandos = h('div', { className: 'j-mandos' });
  const conTapa = [...new Map(libros.filter((l) => l.portada).map((l) => [l.titulo, l])).values()];
  function empezar() { clearTimeout(espera); cartas = barajar(barajar(conTapa).slice(0, Number(pares)).flatMap((l) => [l, l])); vistas = []; halladas = new Set(); intentos = 0; caja.style.setProperty('--an', pares === '8' ? 4 : pares === '12' ? 6 : 8);
    caja.replaceChildren(...cartas.map((l, i) => h('button', { onclick: () => tocar(i) }, h('span', { className: 'giro' }, h('span', { className: 'dorso' }, '✦'), h('img', { src: `/portadas/${l.portada}`, alt: '' }))))); pintar(); }
  function tocar(i) {
    if (vistas.length === 2 || vistas.includes(i) || halladas.has(cartas[i].id)) return;
    vistas.push(i);
    if (vistas.length === 2) { intentos++; const [a, b] = vistas.map((x) => cartas[x]); if (a.id === b.id) { halladas.add(a.id); vistas = []; if (halladas.size === cartas.length / 2) { const m = leer(`memoria-${pares}`, null); if (!m || intentos < m) anotar(`memoria-${pares}`, intentos); } } else espera = setTimeout(() => { vistas = []; pintar(); }, 950); }
    pintar();
  }
  function pintar() {
    const listo = halladas.size === cartas.length / 2, mejor = leer(`memoria-${pares}`, null);
    [...caja.children].forEach((b, i) => { const ver = vistas.includes(i) || halladas.has(cartas[i].id); b.className = `${ver ? 'vista' : ''}${halladas.has(cartas[i].id) ? ' hallada' : ''}`; b.setAttribute('aria-label', ver ? cartas[i].titulo : `Carta ${i + 1}`); });
    estado.textContent = listo ? `¡Listo! ${intentos} intentos.` : intentos ? `${halladas.size} de ${cartas.length / 2} parejas, ${intentos} intentos.` : 'Encuentra las parejas entre tus portadas.';
    mandos.replaceChildren(rotulo('Parejas'), segmento('pares', 'Parejas', [['8', '8'], ['12', '12'], ['16', '16']], pares, (x) => { pares = x; anotar('memoria-pares', x); empezar(); }), h('button', { className: listo ? 'primario' : '', onclick: empezar }, 'Juego nuevo'), h('p', { className: 'nota' }, mejor ? `Tu mejor marca con ${pares} parejas: ${mejor} intentos.` : 'Todavía no tienes marca con esta cantidad.'));
  }
  if (conTapa.length < 16) return { el: h('p', { className: 'n-espera' }, 'Necesitas al menos 16 libros con portada para jugar.') };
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
    caja.replaceChildren(h('blockquote', {}, elegida ? actual.descripcion : ocultar(actual.descripcion, actual).split('█████').flatMap((x, i) => (i ? [h('i', { className: 'tapado', role: 'img', 'aria-label': 'tapado' }), x] : [x]))), h('div', { className: 'j-opciones' }, opciones.map((l) => h('button', { className: elegida ? (l === actual ? 'buena' : l === elegida ? 'mala' : 'otra') : '', onclick: () => elegir(l) }, h('img', { src: `/portadas/${l.portada}`, alt: '' }), h('b', {}, l.titulo), h('small', {}, l.autor)))), elegida ? h('button', { className: 'primario', onclick: otra }, 'Otro libro') : '');
    estado.textContent = !elegida ? '¿De qué libro hablo?' : elegida === actual ? '¡Ese es!' : `Era ${actual.titulo}.`;
    datos.replaceChildren(...[['Aciertos', `${bien} de ${van}`], ['Racha', racha], ['Mejor racha', leer('racha', 0)]].map(([a, b]) => h('div', {}, h('span', {}, a), h('strong', {}, String(b)))));
  }
  if (unicos.length < 8) return { el: h('p', { className: 'n-espera' }, 'Necesitas más libros con descripción y portada para jugar.') };
  otra();
  return { el: h('div', { className: 'j-mesa' }, caja, lateral(estado, datos, h('p', { className: 'nota' }, 'Las pistas salen de las fichas de tu biblioteca, con el título y el autor tapados.'))) };
}

const JUEGOS = { minas: ['Buscaminas', buscaminas], ajedrez: ['Ajedrez', () => tablero('ajedrez')], damas: ['Damas', () => tablero('damas')], blackjack: ['Blackjack', blackjack], memoria: ['Memoria', memoria], adivina: ['¿De qué libro hablo?', adivina] };
export function panelJuegos({ libros }) {
  const zona = h('div', { className: 'j-zona' }), barra = h('div', { className: 'd-pestanas' });
  let limpiar;
  // Automático sigue el nivel de gráficos que la app detectó para este equipo.
  const aspecto = () => localStorage.getItem('juegos-aspecto') ?? 'auto', esPro = () => (aspecto() === 'auto' ? !document.body.classList.contains('fluida') : aspecto() === 'pro');
  const vestir = () => { zona.className = `j-zona ${esPro() ? 'pro' : 'ligera'}`; pie.replaceChildren(h('span', { className: 'j-rotulo' }, 'Aspecto'), segmento('aspecto', 'Aspecto', [['auto', `Automático (${document.body.classList.contains('fluida') ? 'Ligera' : 'Pro'})`], ['pro', 'Pro'], ['ligera', 'Ligera']], aspecto(), (x) => { localStorage.setItem('juegos-aspecto', x); vestir(); pie.querySelector('[aria-pressed=true]').focus(); })); };
  const pie = h('div', { className: 'j-aspecto' });
  const ir = (k) => { limpiar?.(); localStorage.setItem('juego', k); const enBarra = barra.contains(document.activeElement), r = JUEGOS[k][1]({ libros }); limpiar = r.limpiar; barra.replaceChildren(segmento('juegos', 'Juegos', Object.entries(JUEGOS).map(([id, [n]]) => [id, n]), k, ir)); zona.replaceChildren(r.el); if (enBarra) barra.querySelector('[aria-pressed=true]').focus(); };
  ir(JUEGOS[localStorage.getItem('juego')] ? localStorage.getItem('juego') : 'minas');
  vestir();
  return { el: h('div', { className: 'd' }, tintes(), barra, zona, pie), limpiar: () => limpiar?.() };
}
