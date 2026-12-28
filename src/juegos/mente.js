// Piensa en otro hilo para que la ventana no se detenga.
import { pensar as ajedrez } from './ajedrez.js';
import { pensar as damas } from './damas.js';
onmessage = ({ data: { juego, estado, nivel, historia } }) => postMessage(juego === 'damas' ? damas(estado, nivel) : ajedrez(estado, nivel, historia));
