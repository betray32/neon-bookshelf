// Cómo pasan los libros del giro de carga a su repisa. Solo números: `p` va de 0 a 1.
export const CIERRE = .5, LLEGADA = .75, ESPERA = 1.4; // segundos; ESPERA es lo más que un libro aguarda su portada
const FUERA = 1.9;
const acotado = (p) => Math.min(1, Math.max(0, p));

/** El giro se cierra sobre el logo hasta desaparecer, antes de que se vea el mueble. */
export function cierre(p) { const e = acotado(p) ** 2; return { radio: 1 - e, escala: 1 - e, vuelta: e * 1.6 }; }

/**
 * El libro aparece ya frente a su espacio y entra derecho. Al salir de una pared curva los libros se juntan:
 * achicarlos en la misma proporción evita que se toquen, aunque cada uno vaya en un momento distinto.
 */
export function llegada(p, radio) {
  const x = acotado(p), fuera = FUERA * (1 - x) ** 3, brota = 1 - (1 - acotado(x / .4)) ** 3;
  return { fuera, escala: Math.max(.001, brota * (radio - fuera) / radio) };
}
/** Cuándo parte cada libro: una ola de izquierda a derecha que baja por las repisas. `x` va de 0 a 1. */
export const turno = (x, fila) => acotado(x) * .4 + Math.min(Math.max(0, fila), 5) * .07;
/** El neón sube de brillo de una sola vez, sin parpadear. `t` son segundos desde que le toca prenderse. */
export const encendido = (t) => { const x = acotado(t / .9); return x * x * (3 - 2 * x); };
