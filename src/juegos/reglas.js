// Buscaminas y blackjack: solo reglas.
export function barajar(xs, azar = Math.random) { const v = [...xs]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; }

/* ---------- Buscaminas ---------- */
export const CAMPOS = { facil: [9, 9, 10], medio: [16, 16, 40], dificil: [30, 16, 99] };
export const vecinas = (i, ancho, alto) => { const x = i % ancho, y = Math.floor(i / ancho), v = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < ancho && y + dy >= 0 && y + dy < alto) v.push((y + dy) * ancho + x + dx); return v; };
/** Las minas se ponen después del primer toque, así nunca se pierde al empezar. */
export function minar(ancho, alto, minas, primera, azar = Math.random) {
  const lejos = new Set([primera, ...vecinas(primera, ancho, alto)]), puestas = new Set(barajar([...Array(ancho * alto).keys()].filter((i) => !lejos.has(i)), azar).slice(0, minas));
  return Array.from({ length: ancho * alto }, (_, i) => (puestas.has(i) ? -1 : vecinas(i, ancho, alto).filter((v) => puestas.has(v)).length));
}
export function destapar(campo, ancho, alto, i, abiertas, banderas) {
  const cola = [i], salen = new Set(abiertas);
  while (cola.length) { const c = cola.pop(); if (salen.has(c) || banderas.has(c)) continue; salen.add(c); if (campo[c] === 0) cola.push(...vecinas(c, ancho, alto)); }
  return salen;
}

/* ---------- Blackjack ---------- */
export const PALOS = ['♠', '♥', '♦', '♣'], VALORES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const mazo = (azar = Math.random, cuantos = 6) => barajar(Array.from({ length: cuantos }, () => PALOS.flatMap((p) => VALORES.map((v) => ({ v, p })))).flat(), azar);
export const puntos = (c) => (c.v === 'A' ? 11 : 'JQK'.includes(c.v) ? 10 : Number(c.v));
export function sumar(cartas) { let s = cartas.reduce((n, c) => n + puntos(c), 0), ases = cartas.filter((c) => c.v === 'A').length; while (s > 21 && ases) { s -= 10; ases--; } return { total: s, blanda: ases > 0 }; }
export const esBlackjack = (cartas) => cartas.length === 2 && sumar(cartas).total === 21;
/** Fichas que vuelven a la persona por una mano, contando lo apostado. El blackjack paga 3 a 2. */
export function pagar({ cartas, apuesta, separada }, casa) {
  const yo = sumar(cartas).total, ella = sumar(casa).total, mio = esBlackjack(cartas) && !separada, suyo = esBlackjack(casa);
  if (yo > 21) return 0;
  if (mio || suyo) return mio && suyo ? apuesta : mio ? apuesta * 2.5 : 0;
  return ella > 21 || yo > ella ? apuesta * 2 : yo === ella ? apuesta : 0;
}
