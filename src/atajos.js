// Todos los atajos de teclado en un solo lugar: de aquí salen lo que hace cada tecla y el mapa que se ve en Ajustes.
import { di, t } from './textos.js';

export const SECCIONES = ['estar', 'descubrir', 'autores', 'noticias', 'clima', 'juegos', 'radio'];
/** Tecla → acción, en el librero. Las que piden un libro abierto llevan `libro`. */
export const TECLAS = {
  n: 'agregar', l: 'lista', g: 'gastos', b: 'baul', p: 'musica', ',': 'ajustes', '?': 'atajos', F1: 'atajos', '/': 'buscar',
  1: 'portadas', 2: 'lomos', 3: 'organizar', 0: 'inicio', '+': 'acercar', '=': 'acercar', '-': 'alejar', e: 'editar', a: 'autor',
};
const CON_LIBRO = ['editar', 'autor'];
/** Qué acción pide una tecla, o null. Alt + número abre las secciones, en el orden de la barra. */
export function accionDe(e, hayLibro = false) {
  if (e.ctrlKey || e.metaKey) return !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'f' ? 'buscar' : null;
  if (e.altKey) return SECCIONES[Number(/^(?:Digit|Numpad)(\d)$/.exec(e.code ?? '')?.[1]) - 1] ?? null;
  const a = new Map(Object.entries(TECLAS)).get(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  return !a || (CON_LIBRO.includes(a) && !hayLibro) ? null : a;
}

/** «Nombre (tecla)», para el globo de ayuda de un botón. */
export const conTecla = (accion, nombre) => { const i = SECCIONES.indexOf(accion), k = i >= 0 ? `Alt + ${i + 1}` : Object.keys(TECLAS).find((x) => TECLAS[x] === accion)?.toUpperCase(); return k ? `${nombre} (${k})` : nombre; };
/** El mapa, por grupos: [título, [[teclas, qué hacen]]]. Cada tecla va suelta; «+» entre dos significa juntas. */
export const mapaAtajos = () => [
  [di('Lo que más se usa', 'Most used'), [
    [[['N']], di('Agregar un libro', 'Add a book')],
    [[['/'], ['Ctrl', 'F']], di('Buscar', 'Search')],
    [[['Esc']], di('Cerrar lo que está abierto', 'Close what is open')],
    [[[di('Clic derecho', 'Right click')]], di('Opciones de lo que apuntas', 'Options for what you point at')],
  ]],
  [di('Moverte por el librero', 'Move around the bookcase'), [
    [[['←'], ['→'], ['↑'], ['↓']], di('Recorrer', 'Browse')],
    [[['+'], ['−']], di('Acercar o alejar', 'Zoom in or out')],
    [[['0']], t('inicio')],
  ]],
  [di('Con un libro abierto', 'With a book open'), [
    [[['←'], ['→']], di('Libro anterior o siguiente', 'Previous or next book')],
    [[['E']], di('Editar sus datos', 'Edit its details')],
    [[['A']], di('Ver a su autor', 'See its author')],
  ]],
  [di('Cambiar la vista', 'Change the view'), [
    [[['1']], t('vista_portadas')], [[['2']], t('vista_lomos')], [[['3']], t('vista_organizar')],
  ]],
  [di('Abrir', 'Open'), [
    [[['L']], t('lista')], [[['G']], t('gastos')], [[['B']], di('El baúl', 'The trunk')], [[[',']], t('ajustes')],
    [[['P']], di('Encender o pausar la radio', 'Play or pause the radio')], [[['?'], ['F1']], di('Este mapa', 'This map')],
  ]],
  [di('Secciones', 'Sections'), SECCIONES.map((s, i) => [[['Alt', String(i + 1)]], t(s)])],
];
