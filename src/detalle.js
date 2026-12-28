// Datos que se deducen de la biblioteca para ampliar la ficha de un libro y la página de un autor. Sin DOM ni red.
import { perfilDe } from './autores.js';
import { normalizar } from './inventario.js';
import { anioDe } from './organizar.js';
import { temasDe } from './recomendar.js';

/** Obra colectiva o sin firma: no tiene página de autor. */
export const conPagina = (autor) => !!autor && !/^(an[oó]nimo|varios|anonymous|various)/i.test(autor);

// «Obra de 1955–1972» o «En español, 1999» no dicen cuándo se escribió este libro.
const VAGA = /obra de|relatos de|d[ée]cadas? de|en espa[ñn]ol|works? from|in spanish/i, APROX = /siglo|century|hacia|circa|\bc\. ?\d|\?|aprox/i;
const memoria = new WeakMap();
const temas = (l) => { if (!memoria.has(l)) memoria.set(l, temasDe(l)); return memoria.get(l); };

/** Edad que cumplía el autor el año del libro. Nula si falta un dato, la fecha es aproximada o el resultado no es creíble. */
export function edadAl({ nace, muere } = {}, escrito) {
  const texto = String(escrito ?? ''), a = anioDe(texto);
  if (nace == null || a == null || (muere != null && a > muere) || VAGA.test(texto) || APROX.test(texto)) return null;
  const edad = a - nace;
  return edad >= 12 && edad <= 100 ? edad : null;
}
/** Años que pasaron desde que se escribió. */
export function haceCuanto(escrito, hoy = new Date().getFullYear()) {
  const texto = String(escrito ?? ''), a = anioDe(texto);
  if (a == null || a > hoy || VAGA.test(texto)) return null;
  const n = hoy - a, vago = APROX.test(texto) || n >= 1000;
  return { anios: vago && n >= 200 ? Math.round(n / 100) * 100 : n, vago };
}

const unaVez = (libros, vistos = new Set()) => libros.filter((l) => { const k = normalizar(l.titulo); return !vistos.has(k) && vistos.add(k); });
const mismoAutor = (a, b) => { const p = perfilDe(a); return p ? perfilDe(b) === p : normalizar(a) === normalizar(b); };

/** Otros títulos del mismo autor en la biblioteca, del más antiguo al más nuevo. */
export function delMismoAutor(l, libros) {
  if (!conPagina(l.autor)) return [];
  return unaVez(libros.filter((x) => x.id !== l.id && mismoAutor(l.autor, x.autor)), new Set([normalizar(l.titulo)])).sort((a, b) => (anioDe(a.escrito) ?? 3000) - (anioDe(b.escrito) ?? 3000));
}
/** Libros de otros autores que comparten temas con este; el tema más fuerte cuenta más. Uno por autor. */
export function afines(l, libros, cuantos = 4) {
  const mios = new Map(temas(l).map((x) => [x.id, x.peso]));
  if (!mios.size) return [];
  const puntos = libros.filter((x) => x.id !== l.id && !(l.autor && mismoAutor(l.autor, x.autor)) && normalizar(x.titulo) !== normalizar(l.titulo))
    .map((x) => { const ts = temas(x), comun = ts.reduce((s, y) => s + (mios.get(y.id) ?? 0) * y.peso, 0), largo = (v) => Math.hypot(...v); return [x, ts.length ? comun / (largo([...mios.values()]) * largo(ts.map((y) => y.peso))) : 0]; })
    .filter(([, n]) => n > .5).sort((a, b) => b[1] - a[1]);
  const autores = new Set();
  return unaVez(puntos.map(([x]) => x)).filter((x) => { const k = perfilDe(x.autor)?.nombre ?? normalizar(x.autor); return !k || (!autores.has(k) && autores.add(k)); }).slice(0, cuantos);
}

/** Autores vivos y ya adultos al mismo tiempo que `a`, primero los de la biblioteca y con quienes más años compartió. */
export function contemporaneos(a, todos, cuantos = 8, hoy = new Date().getFullYear()) {
  if (a.nace == null) return [];
  const fin = (x) => x.muere ?? Math.min(hoy, x.nace + 90), juntos = (x) => Math.min(fin(a), fin(x)) - Math.max(a.nace, x.nace) - 18;
  return todos.filter((x) => x.nombre !== a.nombre && x.nace != null && juntos(x) >= 10)
    .sort((x, y) => (y.mios.length > 0) - (x.mios.length > 0) || juntos(y) - juntos(x)).slice(0, cuantos);
}

/** Días que faltan para un día y mes, contando desde `hoy` (0 si es hoy). */
export function faltanDias([dia, mes], hoy = new Date()) {
  const base = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  for (let y = hoy.getFullYear(); ; y++) { const f = new Date(Date.UTC(y, mes - 1, dia)); if (f.getUTCMonth() === mes - 1 && f >= base) return Math.round((f - base) / 864e5); }
}
/** Nacimientos y muertes con día conocido, del más próximo al más lejano. */
export function efemerides(autores, hoy = new Date()) {
  return autores.flatMap((a) => [['nace', a.dato?.n], ['muere', a.dato?.m]].filter(([, d]) => d?.[0]).map(([tipo, d]) => ({ a, tipo, dia: d[0], mes: d[1], faltan: faltanDias(d, hoy) }))).sort((x, y) => x.faltan - y.faltan || (y.a.mios.length > 0) - (x.a.mios.length > 0));
}
/** Edad al morir. Exacta solo si se conocen el día de nacimiento y el de muerte. */
export function edadFinal(a) {
  if (a.nace == null || a.muere == null || a.nace <= 1200) return null;
  const n = a.dato?.n, m = a.dato?.m, exacta = !!(n?.[0] && m?.[0]);
  return { anios: a.muere - a.nace - (exacta && (m[1] < n[1] || (m[1] === n[1] && m[0] < n[0])) ? 1 : 0), exacta };
}
/** Vida y obra en una sola línea: nacimiento, hitos, libros y muerte. */
export function lineaDeVida(a, libroDe) {
  const edad = (n) => (a.nace == null || (a.muere != null && n > a.muere) || n < a.nace ? null : n - a.nace), exacta = a.nace == null || a.nace > 1200;
  const final = a.dato?.h?.find(([anio, texto]) => anio === a.muere && texto.startsWith('Muere')); // cuenta cómo murió: reemplaza al paso genérico
  const cosas = [
    ...(a.nace != null ? [{ tipo: 'nace', anio: a.nace, dato: a.dato?.n, orden: 0 }] : []),
    ...(a.dato?.h ?? []).filter((x) => x !== final).map(([anio, texto]) => ({ tipo: 'hito', anio, texto, orden: 1 })),
    ...a.obras.map((o) => ({ tipo: 'obra', anio: o.anio, obra: o, libro: libroDe(o), orden: 2 })),
    ...(a.muere != null ? [{ tipo: 'muere', anio: a.muere, dato: a.dato?.m, texto: final?.[1], orden: 3 }] : []),
  ];
  return cosas.map((x) => ({ ...x, edad: x.tipo === 'nace' || !exacta ? null : x.tipo === 'muere' ? edadFinal(a)?.anios ?? null : edad(x.anio) })).sort((x, y) => x.anio - y.anio || x.orden - y.orden);
}
