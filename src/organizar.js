// Ideas para ordenar el librero real. Lógica pura: propone, nunca cambia los libros recibidos.
import { agrupar, esMismoLibro, medidas, normalizar, porAutor } from './inventario.js';

const SIN_AUTOR = new Set(['', 'anonimo', 'anonima', 'anonymous', 'varios', 'varios autores', 'various', 'various authors']);
const conAutor = (l) => !SIN_AUTOR.has(normalizar(l.autor));
const suma = (ls) => ls.reduce((s, l) => s + medidas(l).grosor, 0);

const ROMANOS = { I: 1, V: 5, X: 10 };
const romano = (s) => [...s].reduce((n, c, i) => n + (ROMANOS[c] < (ROMANOS[s[i + 1]] ?? 0) ? -1 : 1) * ROMANOS[c], 0);
/** Primer año que menciona un texto como "Hacia 385–370 a. C." o "Siglos VIII–X". Null si no hay. */
export function anioDe(escrito) {
  const siglo = escrito.match(/siglos?\s+([IVX]+)\b/i) ?? escrito.match(/\b(\d{1,2})(?:st|nd|rd|th)\b.*?centur/i);
  const m = siglo ?? escrito.match(/\d{1,4}/);
  if (!m) return null;
  const era = escrito.slice(m.index).match(/\b(a\.?\s?C|B\.?C|d\.?\s?C|A\.?D)\b/i)?.[1].replace(/[\s.]/g, '').toUpperCase();
  const antes = era === 'AC' || era === 'BC';
  if (!siglo) return antes ? -Number(m[0]) : Number(m[0]);
  const n = /\d/.test(m[1]) ? Number(m[1]) : romano(m[1].toUpperCase());
  return antes ? -n * 100 + 50 : n * 100 - 50;
}
const EPOCAS = [[500, 'antigua'], [1500, 'media'], [1800, 'moderna'], [1900, 'xix'], [1950, 'xx1'], [2000, 'xx2'], [Infinity, 'xxi']];
const epoca = (l) => { const a = anioDe(l.escrito); return a === null ? '' : EPOCAS.find(([tope]) => a < tope)[1]; };

function tono({ color }) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, luz = (max + min) / 2;
  if (luz < .16) return ['negro', luz];
  if (d < .12 || luz > .88) return luz > .5 ? ['claro', luz] : ['negro', luz];
  const h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  return h < 18 || h >= 335 ? ['rojo', (h + 25) % 360] : h < 68 ? ['amarillo', h] : h < 170 ? ['verde', h] : h < 255 ? ['azul', h] : ['morado', h];
}
export const TONOS = ['claro', 'amarillo', 'rojo', 'morado', 'azul', 'verde', 'negro'];
export const tonoDe = (l) => tono(l)[0];
/** Claridad con que se percibe un color, de 0 a 1. */
const claridad = ({ color }) => [.299, .587, .114].reduce((s, peso, i) => s + peso * parseInt(color.slice(1 + i * 2, 3 + i * 2), 16) / 255, 0);
const franja = (l) => { const c = claridad(l); return c < .3 ? 'negro' : c < .62 ? 'medio' : 'claro'; };
/** Órdenes de color sugeridos. `propio` usa la secuencia que elige la persona. */
export const RECETAS = {
  degradado: TONOS,
  arcoiris: ['rojo', 'amarillo', 'verde', 'azul', 'morado', 'claro', 'negro'],
  calidos: ['amarillo', 'rojo', 'claro', 'verde', 'azul', 'morado', 'negro'],
  columnas: ['rojo', 'amarillo', 'verde', 'azul', 'morado', 'negro', 'claro'],
  noche: null, contraste: null, propio: null,
};
/** Una receta guardada puede venir incompleta: se completa con los tonos que falten. */
export function limpiarReceta(r) {
  const orden = [...new Set(Array.isArray(r?.orden) ? r.orden : [])].filter((x) => TONOS.includes(x));
  return { id: Object.hasOwn(RECETAS, r?.id ?? '') ? r.id : 'degradado', orden: orden.length ? [...orden, ...TONOS.filter((x) => !orden.includes(x))] : null };
}
/** Ordena por color y reparte: [los libros de cada repisa]. */
function porColor(base, repisas, { id, orden }) {
  if (id === 'noche') return repartir(base.sort((a, b) => claridad(a) - claridad(b)), repisas, franja);
  if (id === 'contraste') { // uno oscuro, uno claro
    const ls = base.sort((a, b) => claridad(a) - claridad(b)), mitad = Math.ceil(ls.length / 2);
    return repartir(ls.slice(0, mitad).flatMap((l, i) => [l, ls[mitad + i]]).filter(Boolean), repisas, () => '');
  }
  const tonos = (id === 'propio' ? orden : RECETAS[id]) ?? TONOS, ls = base.sort((a, b) => tonos.indexOf(tono(a)[0]) - tonos.indexOf(tono(b)[0]) || tono(a)[1] - tono(b)[1]);
  // En columnas, cada repisa recorre todos los colores: así el mismo color queda a la misma altura del ancho.
  return id === 'columnas' ? repisas.map((_, r) => ls.filter((_, i) => i % repisas.length === r)) : repartir(ls, repisas, tonoDe);
}

/** Repisas con nombre, sus libros a la vista y el ancho que hoy ocupa la más llena. Lo guardado atrás no se toca. */
function leerLibrero(libros, idioma) {
  const vista = libros.filter((l) => l.posicion !== 'atras' && !l.fuera), repisas = agrupar(libros.filter((l) => l.estante), 'estante', idioma).map((g) => g.clave);
  const deRepisa = (r) => vista.filter((l) => l.estante === r);
  return { vista, repisas, deRepisa, ancho: Math.max(0, ...repisas.map((r) => suma(deRepisa(r).filter((l) => !l.posicion)))) };
}

/** Reparte una secuencia en repisas parejas, evitando cortar un mismo tema en dos. */
function repartir(orden, repisas, clave) {
  const n = orden.length, k = repisas.length, acum = [0], meta = suma(orden) / k || 1, claves = orden.map(clave);
  for (const l of orden) acum.push(acum.at(-1) + medidas(l).grosor);
  let costo = [0, ...Array(n).fill(Infinity)];
  const desde = [];
  for (let r = 0; r < k; r++) {
    const nuevo = Array(n + 1).fill(Infinity), de = Array(n + 1).fill(0);
    for (let j = 0; j <= n; j++) {
      const corte = j > 0 && j < n && claves[j] === claves[j - 1] ? .08 : 0;
      for (let i = 0; i <= j; i++) {
        const c = costo[i] + ((acum[j] - acum[i]) / meta - 1) ** 2 + corte;
        if (c < nuevo[j]) { nuevo[j] = c; de[j] = i; }
      }
    }
    costo = nuevo; desde.push(de);
  }
  const partes = [];
  for (let r = k - 1, j = n; r >= 0; r--) { const i = desde[r][j]; partes.unshift(orden.slice(i, j)); j = i; }
  return partes;
}

/** De pie mientras quepan; lo que sobra se acuesta encima, cerca de sus vecinos. */
function acomodar(ls, estante, ancho) {
  const echados = new Map(), centros = [1 / 6, .5, 5 / 6].map((c) => c * ls.length);
  let total = suma(ls);
  for (let v = 0; total > ancho && echados.size < Math.min(18, ls.length - 1); v++) {
    const i = ls.map((_, j) => j).filter((j) => !echados.has(j)).sort((a, b) => Math.abs(a - centros[v % 3]) - Math.abs(b - centros[v % 3]))[0];
    echados.set(i, ['izquierda', 'centro', 'derecha'][v % 3]);
    total -= medidas(ls[i]).grosor;
  }
  return ls.map((l, i) => ({ ...l, estante, posicion: echados.get(i) ?? '' }));
}

/** Junta a cada autor en la repisa donde ya tiene más libros, sin mover nada más. */
function reunir(libros, { vista, ancho }) {
  let lista = [...libros];
  const autores = Map.groupBy(vista.filter((l) => conAutor(l) && l.estante), (l) => normalizar(l.autor));
  for (const suyos of autores.values()) {
    const carga = (r) => suma(lista.filter((l) => l.estante === r));
    // En un empate gana la repisa con más espacio.
    const porRepisa = [...Map.groupBy(suyos, (l) => l.estante)].sort((a, b) => b[1].length - a[1].length || carga(a[0]) - carga(b[0]));
    const [destino, quedan] = porRepisa[0];
    const ancla = (quedan.findLast((l) => !l.posicion) ?? quedan.at(-1)).id;
    for (const l of porRepisa.slice(1).flatMap(([, ls]) => ls).reverse()) {
      lista = lista.filter((x) => x.id !== l.id);
      const parados = lista.filter((x) => x.estante === destino && !x.posicion), i = lista.findIndex((x) => x.id === ancla);
      const cabe = suma(parados) + medidas(l).grosor <= ancho + .3;
      const tercio = Math.min(2, Math.floor(parados.findIndex((x) => x.id === ancla) / parados.length * 3));
      lista.splice(i + 1, 0, { ...l, estante: destino, posicion: cabe ? '' : ['izquierda', 'centro', 'derecha'][Math.max(0, tercio)] });
    }
  }
  return lista;
}

export const IDEAS = ['reunir', 'genero', 'autor', 'epoca', 'color', 'lectura'];
const CLAVES = { genero: (l) => l.genero, autor: (l) => (normalizar(l.autor)[0] ?? '').toUpperCase(), epoca, color: tonoDe, lectura: (l) => l.estado };

/** Devuelve { libros, movidos, repisas: [{ nombre, libros, temas, llegan }] }, o null si esa idea no aplica. */
export function proponer(libros, idea, idioma = 'es', receta = { id: 'degradado' }) {
  const librero = leerLibrero(libros, idioma), { vista, repisas, ancho } = librero;
  if (!repisas.length || vista.length < 2) return null;
  const clave = idea === 'color' && ['noche', 'contraste'].includes(receta.id) ? franja : CLAVES[idea];
  let nuevos;
  if (idea === 'reunir') nuevos = reunir(libros, librero);
  else {
    if (new Set(vista.map(idea === 'autor' ? (l) => normalizar(l.autor) : CLAVES[idea])).size < 2) return null;
    const base = porAutor(vista, idioma);
    // Las categorías parten por donde ya están: así se mueven menos libros.
    const lugar = new Map(agrupar(vista, 'genero', idioma).map((g) => [g.clave, g.libros.reduce((s, l) => s + repisas.indexOf(l.estante), 0) / g.libros.length]));
    const por = {
      genero: (a, b) => !a.genero - !b.genero || lugar.get(a.genero) - lugar.get(b.genero) || a.genero.localeCompare(b.genero, idioma),
      autor: () => 0,
      epoca: (a, b) => (anioDe(a.escrito) ?? 9999) - (anioDe(b.escrito) ?? 9999),
      lectura: (a, b) => ['leyendo', 'pendiente', '', 'leido'].indexOf(a.estado) - ['leyendo', 'pendiente', '', 'leido'].indexOf(b.estado),
    }[idea];
    const partes = idea === 'color' ? porColor(base, repisas, receta) : repartir(base.sort(por), repisas, clave);
    nuevos = [...partes.flatMap((ls, i) => acomodar(ls, repisas[i], ancho)), ...libros.filter((l) => l.posicion === 'atras' || l.fuera)];
  }
  return resumir(libros, nuevos, clave, idioma);
}

/** Compara el librero de hoy con otro orden de los mismos libros. */
export function resumir(libros, nuevos, clave, idioma = 'es') {
  const { deRepisa } = leerLibrero(libros, idioma), { repisas } = leerLibrero([...libros, ...nuevos], idioma), porTema = clave ?? CLAVES.genero;
  const antes = new Map(libros.map((l) => [l.id, l.estante]));
  const detalle = repisas.map((nombre) => {
    const ls = nuevos.filter((l) => l.estante === nombre && l.posicion !== 'atras');
    const temas = [...Map.groupBy(ls, porTema)].map(([t, x]) => [t, x.length]);
    if (!clave) temas.sort((a, b) => b[1] - a[1]);
    return { nombre, libros: ls, temas: temas.map(([t]) => t), llegan: ls.filter((l) => antes.get(l.id) !== nombre).map((l) => ({ libro: l, desde: antes.get(l.id) })), eran: deRepisa(nombre).length };
  });
  return { libros: nuevos, temaDe: new Map(nuevos.map((l) => [l.id, porTema(l)])), movidos: detalle.reduce((s, r) => s + r.llegan.length, 0), repisas: detalle };
}

/** Lleva a los libros actuales el lugar y el orden de una propuesta. */
export function aplicarOrden(libros, orden) {
  const lugar = new Map(orden.map((l, i) => [l.id, [i, l]]));
  return [...libros].sort((a, b) => (lugar.get(a.id)?.[0] ?? Infinity) - (lugar.get(b.id)?.[0] ?? Infinity) || 0)
    .map((l) => { const p = lugar.get(l.id)?.[1]; return p ? { ...l, estante: p.estante, posicion: p.posicion } : l; });
}

/** Lo que llama la atención del librero de hoy. */
export function observar(libros, idioma = 'es') {
  const { vista, repisas, deRepisa } = leerLibrero(libros, idioma), ubicados = vista.filter((l) => l.estante);
  const dispersos = [...Map.groupBy(ubicados.filter(conAutor), (l) => normalizar(l.autor)).values()]
    .map((ls) => ({ autor: ls[0].autor, libros: ls.length, repisas: repisas.filter((r) => ls.some((l) => l.estante === r)) }))
    .filter((d) => d.repisas.length > 1).sort((a, b) => b.repisas.length - a.repisas.length || b.libros - a.libros);
  const ediciones = [];
  for (const l of libros) { const g = ediciones.find((e) => esMismoLibro(e[0], l)); if (g) g.push(l); else ediciones.push([l]); }
  const carga = repisas.map((nombre) => ({ nombre, libros: deRepisa(nombre).length, ancho: suma(deRepisa(nombre)) })).sort((a, b) => b.ancho - a.ancho);
  return {
    dispersos, repetidos: ediciones.filter((e) => e.length > 1),
    llena: carga.length > 1 && carga[0].ancho > carga.at(-1).ancho * 1.4 ? [carga[0], carga.at(-1)] : null,
    sinRepisa: vista.length - ubicados.length,
  };
}
