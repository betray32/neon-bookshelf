// Lógica de la biblioteca de autores: perfiles incluidos en la app más los que salen de tus propias fichas.
import datos from './autores-datos.js';
import { esMismoLibro, normalizar } from './inventario.js';

const palabras = (s) => normalizar(s).split(' ').filter(Boolean);
const anio = (x) => (x ? Number(x) : null);
export const AUTORES = datos.split('\n').map((f) => {
  const [nombre, nace, muere, pais, temas, obras, inicio, cerca, vida, clave] = f.split('|');
  return { nombre, nace: anio(nace), muere: anio(muere), pais, temas: temas.split(','), cerca: cerca.split(';').filter(Boolean), vida, clave,
    obras: obras.split(';').map((o) => { const [, titulo, a] = o.match(/^(.+) \((-?\d+)\)$/); return { titulo, anio: Number(a) }; }), inicio: Number(inicio) - 1 };
});
const APELLIDO = new Map();
for (const a of AUTORES) { const p = palabras(a.nombre).at(-1); APELLIDO.set(p, [...APELLIDO.get(p) ?? [], a]); }

/** Encuentra el perfil aunque el nombre venga distinto: «Dostoyevski», «Lev Tolstói», «Franz Kafka y otros». */
const PLANO = (s) => normalizar(s).replace(/y/g, 'i').replace(/kh|ch|h/g, 'j').replace(/oe/g, 'oie').replace(/ff?$/g, 'v').replace(/(.)\1/g, '$1').replace(/i+$/, '');
/** Otra ortografía del mismo apellido. Solo vale si apunta a una única persona. */
function parecido(suyas) {
  if (suyas.at(-1).length < 6) return null;
  const hallados = AUTORES.filter((a) => { const ps = palabras(a.nombre); return (suyas.length === 1 || ps[0][0] === suyas[0][0]) && PLANO(ps.at(-1)) === PLANO(suyas.at(-1)); });
  return hallados.length === 1 ? hallados[0] : null;
}
const memoria = new Map();
export function perfilDe(nombre) {
  if (!nombre) return null;
  if (memoria.has(nombre)) return memoria.get(nombre);
  const suyas = palabras(nombre.replace(/\s+(y otros|\(ed\.\))$/i, ''));
  let hallado = AUTORES.find((a) => normalizar(a.nombre) === suyas.join(' '));
  if (!hallado && suyas.length && !/ (y|and|&) /i.test(nombre.replace(/ y otros$/i, ''))) {
    const candidatos = suyas.flatMap((p) => APELLIDO.get(p) ?? []);
    hallado = candidatos.find((a) => {
      const ps = palabras(a.nombre), [corto, largo] = suyas.length <= ps.length ? [suyas, ps] : [ps, suyas];
      if (corto.length === 1) return ps.length === 1 || candidatos.length === 1; // solo el apellido: vale si no hay otro igual
      return corto.every((p) => largo.some((q) => q === p || ((p.length === 1 || q.length === 1) && p[0] === q[0])));
    }) ?? parecido(suyas) ?? null;
  }
  memoria.set(nombre, hallado ?? null);
  return hallado ?? null;
}

/** ¿Esta obra ya está en la biblioteca? Acepta «Guerra y paz, vol. II» y títulos con subtítulo. */
export function tengo(titulo, autor, libros) {
  const n = normalizar(titulo), a = perfilDe(autor);
  return libros.find((l) => {
    if (esMismoLibro({ titulo, autor }, l)) return true;
    if (a ? perfilDe(l.autor) !== a : normalizar(l.autor) !== normalizar(autor)) return false;
    const m = normalizar(l.titulo);
    return m === n || (n.length > 4 && (m.startsWith(`${n} `) || m.includes(` ${n} `) || m.endsWith(` ${n}`)));
  });
}

/** Todos los autores: los de la biblioteca primero en datos propios, y los demás para descubrir. */
export function reunir(libros) {
  const mapa = new Map(AUTORES.map((a) => [a, { ...a, perfil: a, mios: [] }])), sueltos = new Map();
  for (const l of libros) {
    if (!l.autor || /^(an[oó]nimo|varios)/i.test(l.autor)) continue;
    const p = perfilDe(l.autor);
    if (p) { mapa.get(p).mios.push(l); continue; }
    const k = normalizar(l.autor), x = sueltos.get(k) ?? { nombre: l.autor, nace: null, muere: null, pais: '', temas: [], cerca: [], vida: '', clave: '', obras: [], inicio: -1, mios: [] };
    x.mios.push(l);
    if (!x.vida && l.biografia) {
      x.vida = l.biografia;
      const fechas = l.biografia.match(/\((?:hacia )?(\d{3,4})\s*[–-]\s*(\d{3,4})\)/), nacio = l.biografia.match(/nacid[oa][^.]{0,40}? en (?:[^.]{0,40}? en )?(1[5-9]\d\d|20\d\d)/);
      if (fechas) { x.nace = Number(fechas[1]); x.muere = Number(fechas[2]); } else if (nacio) x.nace = Number(nacio[1]);
    }
    sueltos.set(k, x);
  }
  return [...mapa.values(), ...sueltos.values()].map((a) => ({ ...a, faltan: a.obras.filter((o) => !tengo(o.titulo, a.nombre, a.mios)) }));
}
