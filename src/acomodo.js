// El librero físico manda: es el orden guardado en el inventario. Lo que se mueve en la app queda aparte, como una
// lista de movimientos que se dibuja encima, y solo pasa al inventario cuando la persona dice que ya lo hizo de verdad.
const mismo = (a, b) => a.estante === b.estante && a.posicion === b.posicion && (a.fuera ?? '') === (b.fuera ?? '');

/** Dónde está un libro: repisa, forma, motivo si está fuera, y sus vecinos de cada lado. */
export function lugarEn(libros, id) {
  const l = libros.find((x) => x.id === id);
  if (!l) return null;
  const fila = libros.filter((x) => mismo(x, l)), i = fila.indexOf(l);
  return { id, estante: l.estante, posicion: l.posicion, fuera: l.fuera ?? '', tras: fila[i - 1]?.id ?? '', ante: fila[i + 1]?.id ?? '' };
}
/** Dibuja los movimientos sobre los libros, en el orden en que se hicieron. No cambia lo recibido. */
export function conMovimientos(libros, movimientos) {
  let lista = libros;
  for (const m of movimientos) {
    const libro = lista.find((l) => l.id === m.id);
    if (!libro) continue;
    const nuevo = { ...libro, estante: m.estante, posicion: m.posicion, fuera: m.fuera || undefined }, otros = lista.filter((l) => l !== libro);
    const vecino = (id) => otros.findIndex((l) => l.id === id && mismo(l, nuevo));
    // Si un vecino ya no está ahí, sirve el otro; sin ninguno, queda al final de su repisa.
    const tras = m.tras ? vecino(m.tras) : -1, ante = m.ante ? vecino(m.ante) : -1, ultimo = otros.findLastIndex((l) => mismo(l, nuevo));
    lista = otros.toSpliced(tras >= 0 ? tras + 1 : ante >= 0 ? ante : ultimo >= 0 ? ultimo + 1 : otros.length, 0, nuevo);
  }
  return lista;
}
/** Suma el movimiento de un libro, tal como quedó en `nuevos`. Si volvió a su lugar real, deja de contar. */
export function anotar(fisicos, movimientos, nuevos, id) {
  const otros = movimientos.filter((m) => m.id !== id), m = lugarEn(nuevos, id), real = lugarEn(conMovimientos(fisicos, otros), id);
  return !m || JSON.stringify(m) === JSON.stringify(real) ? otros : [...otros, m];
}
/** Vuelve cada libro al lugar que tenía en `antes`, sin tocar sus demás datos. */
export function comoEstaban(libros, antes) {
  const lugar = new Map(antes.map((l, i) => [l.id, [i, l]]));
  return [...libros].sort((a, b) => (lugar.get(a.id)?.[0] ?? 1e9) - (lugar.get(b.id)?.[0] ?? 1e9))
    .map((l) => { const p = lugar.get(l.id)?.[1]; return p ? { ...l, estante: p.estante, posicion: p.posicion, fuera: p.fuera } : l; });
}

const CLAVE = 'movimientos';
export function leerMovimientos() {
  try { return [JSON.parse(localStorage.getItem(CLAVE))].flat().filter((m) => m && typeof m.id === 'string' && typeof m.estante === 'string').map((m) => ({ id: m.id, estante: m.estante, posicion: String(m.posicion ?? ''), fuera: String(m.fuera ?? ''), tras: String(m.tras ?? ''), ante: String(m.ante ?? '') })); } catch { return []; }
}
export const recordarMovimientos = (ms) => localStorage.setItem(CLAVE, JSON.stringify(ms));
