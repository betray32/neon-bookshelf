// Lógica pura del inventario (sin DOM ni red).

export const TEXTOS_LIBRO = ['titulo', 'autor', 'editorial', 'anio', 'genero', 'estante', 'escrito', 'descripcion', 'momento', 'biografia', 'notas'];
export const TEXTOS_LARGOS = ['descripcion', 'momento', 'biografia', 'notas'];
/** De pie, acostado sobre los demás en una de tres pilas, o guardado en la fila de atrás. */
export const POSICIONES = ['', 'izquierda', 'centro', 'derecha', 'atras'];
/** Por qué un libro no está en el estante; solo vale si no tiene repisa. */
export const FUERA = ['', 'vender', 'rotacion', 'prestado', 'regalar', 'sinuso'];
export const esPortada = (v) => /^[\w-]{1,80}\.jpg$/.test(v);
export const ESTADOS = ['', 'pendiente', 'leyendo', 'leido'];
export const COLORES = ['#23477a', '#5a7da2', '#7b2f3c', '#2f5d50', '#cb9d45', '#4a2a7c', '#dad3cb', '#1b1b20'];

export const normalizar = (s) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function semilla(s) {
  let n = 2166136261;
  for (const c of String(s)) n = Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0;
  // Mezcla final: sin ella, textos parecidos dan números parecidos.
  n = Math.imul(n ^ (n >>> 15), 2246822507) >>> 0;
  return (n ^ (n >>> 13)) >>> 0;
}

/** Medidas del libro en el librero; el alto varía un poco para que la fila se vea natural. */
export function medidas(l) {
  const s = semilla(l.id);
  return { grosor: .13 + l.grosor * .085 + (s % 7) * .006, alto: 2.08 + ((s >>> 4) % 9) * .055, s };
}

/**
 * Cuánto engrosar los libros de pie de cada repisa para que llene el librero, como en casa: el grosor anotado es aproximado.
 * Devuelve id -> factor. Una repisa a medio llenar queda como está.
 */
export function holguras(libros, tope = 21) {
  const filas = new Map(), r = new Map();
  for (const l of libros) if (l.estante && !l.posicion) filas.set(l.estante, [...(filas.get(l.estante) ?? []), l]);
  const anchos = new Map([...filas].map(([k, ls]) => [k, ls.reduce((s, l) => s + medidas(l).grosor + .012, 0)]));
  const lleno = Math.max(0, ...[...anchos.values()].filter((a) => a <= tope));
  for (const [k, ls] of filas) {
    const f = Math.floor((lleno - ls.length * .012) / (anchos.get(k) - ls.length * .012) * 100) / 100;
    if (f > 1.01 && f <= 1.5) for (const l of ls) r.set(l.id, f);
  }
  return r;
}

const texto = (v, max = 300) => (['string', 'number'].includes(typeof v) ? String(v).trim().slice(0, max) : '');
const esHex = (v) => /^#[0-9a-f]{6}$/i.test(v);

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b;
}
export const contraste = (a, b) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
};
export const tintaPara = (fondo) => (contraste(fondo, '#fbf6ec') >= contraste(fondo, '#0a1020') ? '#fbf6ec' : '#0a1020');

const CONOCIDOS = new Set([...TEXTOS_LIBRO, 'id', 'portada', 'posicion', 'estado', 'color', 'tinta', 'grosor', 'estrellas', 'gusto', 'fechaCompra', 'precio', 'temas', 'pagina', 'isbn', 'fuera', '__proto__']);
export function limpiarLibro(l) {
  const id = texto(l?.id) || crypto.randomUUID();
  const libro = { id };
  for (const c of TEXTOS_LIBRO) libro[c] = texto(l?.[c], TEXTOS_LARGOS.includes(c) ? 3000 : 300);
  libro.portada = esPortada(l?.portada) ? l.portada : '';
  libro.posicion = libro.estante && POSICIONES.includes(l?.posicion) ? l.posicion : '';
  libro.estado = ESTADOS.includes(l?.estado) ? l.estado : '';
  libro.color = esHex(l?.color) ? l.color.toLowerCase() : COLORES[semilla(libro.titulo) % COLORES.length];
  libro.tinta = esHex(l?.tinta) && contraste(l.tinta, libro.color) >= 3 ? l.tinta.toLowerCase() : tintaPara(libro.color);
  libro.grosor = Number(l?.grosor) >= 1 && Number(l.grosor) <= 5 ? Number(l.grosor) : 2 + semilla(id) % 3;
  libro.estrellas = Math.min(5, Math.max(0, Math.round(Number(l?.estrellas) || 0)));
  libro.gusto = ['si', 'no'].includes(l?.gusto) ? l.gusto : '';
  libro.fechaCompra = esFecha(l?.fechaCompra) ? l.fechaCompra : '';
  libro.precio = typeof l?.precio === 'number' && Number.isFinite(l.precio) && l.precio >= 0 ? l.precio : null;
  // Solo se escriben si existen, para no tocar los libros que no los usan.
  const temas = Array.isArray(l?.temas) ? [...new Set(l.temas)].filter((x) => /^[a-z]{3,20}$/.test(x)).slice(0, 5) : null, pagina = Math.round(Number(l?.pagina));
  if (temas) libro.temas = temas;
  if (pagina > 0 && pagina < 1e4) libro.pagina = pagina;
  if (/^(97[89]\d{10}|\d{9}[\dX])$/.test(l?.isbn ?? '')) libro.isbn = l.isbn;
  if (!libro.estante && l?.fuera && FUERA.includes(l.fuera)) libro.fuera = l.fuera;
  // Lo que escribió una versión más nueva se conserva tal cual.
  for (const c of Object.keys(l ?? {})) if (!CONOCIDOS.has(c) && l[c] !== undefined) libro[c] = l[c];
  return libro;
}

/** Desde 1900: un año a medio escribir (0002, 0202) no es una fecha de compra. */
export function esFecha(f) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f ?? '') || f < '1900') return false;
  const d = new Date(`${f}T00:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().startsWith(f);
}

export function limpiarInventario(d) {
  const vistos = new Set();
  return {
    libros: (Array.isArray(d?.libros) ? d.libros : []).map(limpiarLibro).filter((l) => l.titulo).map((l) => {
      if (vistos.has(l.id)) l.id = crypto.randomUUID();
      vistos.add(l.id);
      return l;
    }),
  };
}

/** Pone en `actual` solo lo que se cambió entre `antes` y `despues`, para no pisar lo que llegó de otro equipo. */
export function fusionar(actual, antes, despues) {
  const claves = new Set([...Object.keys(antes), ...Object.keys(despues)]), igual = (c) => JSON.stringify(antes[c]) === JSON.stringify(despues[c]);
  return { ...actual, ...Object.fromEntries([...claves].filter((c) => !igual(c)).map((c) => [c, despues[c]])) };
}

/** Mismo título y autores compatibles ("Woolf" y "Virginia Woolf" cuentan como el mismo). */
export function esMismoLibro(a, b) {
  if (!a.titulo || normalizar(a.titulo) !== normalizar(b.titulo)) return false;
  const x = normalizar(a.autor).split(' ').filter(Boolean);
  const y = normalizar(b.autor).split(' ').filter(Boolean);
  if (!x.length || !y.length) return true;
  const [corto, largo] = x.length <= y.length ? [x, y] : [y, x];
  return corto.every((p) => largo.includes(p));
}
export const buscarRepetido = (libro, libros) => libros.find((l) => esMismoLibro(l, libro));

/** Hasta una letra cambiada, sobrante o faltante. */
function casiIgual(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}

const PESOS = { titulo: 6, autor: 5, genero: 3, editorial: 2, estante: 2, anio: 2, escrito: 1, descripcion: 1, notas: 1 };

/** Busca en todos los campos, sin tildes y tolerando un error por palabra. Ordena por relevancia. */
export function buscar(libros, consulta) {
  const palabras = normalizar(consulta).split(' ').filter(Boolean);
  if (!palabras.length) return libros;
  const puntuar = (l, tolerar) => {
    let total = 0;
    for (const p of palabras) {
      let mejor = 0;
      for (const [campo, peso] of Object.entries(PESOS)) {
        const t = normalizar(l[campo]);
        if (!t) continue;
        const ps = t.split(' ');
        if (ps.includes(p)) mejor = Math.max(mejor, peso * 1.5);
        else if (ps.some((x) => x.startsWith(p))) mejor = Math.max(mejor, peso * 1.2);
        else if (p.length > 2 && t.includes(p)) mejor = Math.max(mejor, peso);
        else if (tolerar && peso > 1 && p.length > 3 && ps.some((x) => casiIgual(x, p) || casiIgual(x.slice(0, p.length), p))) mejor = Math.max(mejor, peso * .5);
      }
      if (!mejor) return 0;
      total += mejor;
    }
    return total + (normalizar(l.titulo).startsWith(palabras.join(' ')) ? 5 : 0);
  };
  const ordenar = (tolerar) => libros.map((l) => [puntuar(l, tolerar), l]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).map(([, l]) => l);
  const exactos = ordenar(false);
  return exactos.length ? exactos : ordenar(true);
}

/** Dentro de una categoría u otro grupo: por autor y luego por título. La repisa conserva su orden físico. */
export const porAutor = (libros, idioma = 'es') => [...libros].sort((a, b) => !a.autor - !b.autor || a.autor.localeCompare(b.autor, idioma) || a.titulo.localeCompare(b.titulo, idioma, { numeric: true }));

/** Mueve un libro junto a otro (o encima de los de pie, en la pila `encima`) y adopta su repisa. */
export function moverLibro(libros, id, { id: junto, despues, encima }) {
  const ref = libros.find((l) => l.id === junto), libro = libros.find((l) => l.id === id);
  if (!ref || !libro || ref === libro) return libros;
  const otros = libros.filter((l) => l.id !== id), pila = ref.posicion === 'atras' ? '' : encima, posicion = pila || ref.posicion;
  // Sobre una pila que ya existe queda arriba de todo: las pilas se listan de arriba hacia abajo.
  const tope = pila ? otros.findIndex((l) => l.estante === ref.estante && l.posicion === pila) : -1;
  const i = tope >= 0 ? tope : otros.indexOf(ref) + (despues ? 1 : 0);
  return otros.toSpliced(i, 0, { ...libro, estante: ref.estante, posicion, fuera: ref.fuera });
}
/** Cambia de repisa: queda al final de la nueva. */
export function cambiarRepisa(libros, id, estante, fuera) {
  const libro = libros.find((l) => l.id === id), otros = libros.filter((l) => l.id !== id);
  const i = otros.findLastIndex((l) => l.estante === estante && (estante || (l.fuera ?? '') === (fuera ?? '')));
  return otros.toSpliced(i < 0 ? otros.length : i + 1, 0, { ...libro, estante, posicion: '', fuera: estante ? undefined : fuera || undefined });
}

/** Los que están fuera forman un grupo por motivo; su clave empieza con un signo que ninguna repisa usa. */
const claveDe = (l, por) => (por === 'estante' && !l.estante && l.fuera ? `\0${l.fuera}` : l[por]);
export const motivoDe = (clave) => (String(clave)[0] === '\0' ? clave.slice(1) : '');
export const AGRUPACIONES = ['estante', 'genero', 'autor', 'estado', 'estrellas'];
export function agrupar(libros, por, idioma = 'es') {
  const vacio = (v) => v === '' || v === 0 || !!motivoDe(v);
  const orden = por === 'estado' ? (a, b) => ESTADOS.indexOf(a) - ESTADOS.indexOf(b)
    : por === 'estrellas' ? (a, b) => b - a
      : (a, b) => a.localeCompare(b, idioma, { numeric: true, sensitivity: 'base' });
  return [...Map.groupBy(libros, (l) => claveDe(l, por))].sort(([a], [b]) => vacio(a) - vacio(b) || orden(a, b))
    .map(([clave, ls]) => ({ clave, libros: ls }));
}

/** "$12.990" son doce mil en pesos chilenos; "12.99" son doce con noventa y nueve en dólares. */
export function leerPrecio(entrada, decimales) {
  const s = String(entrada ?? '').replace(/[^\d.,-]/g, '');
  if (!s) return String(entrada ?? '').trim() ? NaN : null;
  if (s.includes('-') || !/\d/.test(s)) return NaN;
  if (!decimales) return /[.,]\d{1,2}$/.test(s) && !/^\d{1,3}([.,]\d{3})+$/.test(s) ? NaN : Number(s.replace(/[.,]/g, ''));
  const m = s.match(/^(.*?)[.,](\d{1,2})$/);
  return m ? Number(`${m[1].replace(/[.,]/g, '') || 0}.${m[2]}`) : Number(s.replace(/[.,]/g, ''));
}

export function gastos(libros, anio) {
  const comprados = libros.filter((l) => l.fechaCompra.startsWith(`${anio}-`));
  const conPrecio = comprados.filter((l) => l.precio !== null);
  const meses = Array.from({ length: 12 }, () => ({ total: 0, cantidad: 0 }));
  const generos = new Map();
  for (const l of conPrecio) {
    const m = meses[Number(l.fechaCompra.slice(5, 7)) - 1];
    m.total += l.precio;
    m.cantidad++;
    generos.set(l.genero, (generos.get(l.genero) ?? 0) + l.precio);
  }
  const total = conPrecio.reduce((s, l) => s + l.precio, 0);
  return {
    total, comprados: comprados.length, sinPrecio: comprados.length - conPrecio.length,
    promedio: conPrecio.length ? total / conPrecio.length : 0, meses,
    generos: [...generos].sort((a, b) => b[1] - a[1]),
  };
}
export const aniosDeCompra = (libros) => [...new Set(libros.map((l) => l.fechaCompra.slice(0, 4)).filter(Boolean))].sort().reverse();

export function aCSV(filas) {
  // El apóstrofo inicial evita que una planilla interprete el texto como fórmula.
  const celda = (s) => `"${String(s ?? '').replace(/^(?=[=+\-@\t\r])/, "'").replaceAll('"', '""')}"`;
  return '\ufeff' + filas.map((f) => f.map(celda).join(',')).join('\r\n');
}
