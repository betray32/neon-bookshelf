// Análisis y recomendaciones sin conexión ni IA: puntajes por autor, categoría, palabras y época.
import { AUTORES, perfilDe, tengo } from './autores.js';
import { normalizar } from './inventario.js';

/** id: [nombre, name, una frase, a phrase]. */
export const GUSTOS = {
  ocultismo: ['Magia y esoterismo', 'Magic and the occult', 'Lo escondido y quienes juraron conocerlo.', 'What is hidden, and those who swore they knew it.'],
  simbolo: ['Símbolo, tarot y sueños', 'Symbols, tarot and dreams', 'Imágenes que dicen más que su dibujo.', 'Images that say more than they show.'],
  oriente: ['Sabiduría de Oriente', 'Eastern wisdom', 'Vacío, meditación y caminos largos.', 'Emptiness, meditation and long paths.'],
  muerte: ['La muerte y el más allá', 'Death and beyond', 'Lo que se va y lo que quizá sigue.', 'What leaves, and what may go on.'],
  mito: ['Mitos y epopeyas', 'Myths and epics', 'Dioses, héroes y relatos fundadores.', 'Gods, heroes and founding tales.'],
  vivir: ['El arte de vivir', 'The art of living', 'Ideas para usar un día cualquiera.', 'Ideas to use on any given day.'],
  cosmico: ['Horror cósmico', 'Cosmic horror', 'Un universo que ni nos mira.', 'A universe that never looks our way.'],
  gotico: ['Gótico y terror', 'Gothic and horror', 'Casas cerradas, monstruos y fantasmas.', 'Closed houses, monsters and ghosts.'],
  conciencia: ['Memoria y conciencia', 'Memory and mind', 'Lo que pasa por dentro.', 'What goes on inside.'],
  culpa: ['Culpa y redención', 'Guilt and redemption', 'Decisiones que no dejan dormir.', 'Choices that keep you awake.'],
  amor: ['Amor y libertad', 'Love and freedom', 'Querer, y lo que cuesta.', 'Loving, and what it costs.'],
  aventura: ['Aventura y viaje', 'Adventure and travel', 'Salir de casa y volver distinto.', 'Leaving home and coming back changed.'],
  infancia: ['Infancia y maravilla', 'Childhood and wonder', 'El mundo visto por primera vez.', 'The world seen for the first time.'],
  poder: ['Poder y sociedad', 'Power and society', 'Quién manda, y quién paga.', 'Who rules, and who pays.'],
  futuro: ['Ciencia ficción', 'Science fiction', 'Mañanas posibles para mirar hoy.', 'Possible tomorrows to look at today.'],
  america: ['América Latina', 'Latin America', 'Voces del continente.', 'Voices of the continent.'],
  musica: ['Música y arte', 'Music and art', 'Lo que suena entre las páginas.', 'What sounds between the pages.'],
  japon: ['Japón', 'Japan', 'Silencio, extrañeza y belleza breve.', 'Silence, strangeness and brief beauty.'],
  misterio: ['Crimen y misterio', 'Crime and mystery', 'Pistas, sospechas y verdades incómodas.', 'Clues, suspicion and awkward truths.'],
  ciencia: ['Ciencia y naturaleza', 'Science and nature', 'Asombro con método.', 'Wonder with a method.'],
  historia: ['Historia', 'History', 'El pasado con personas adentro.', 'The past, with people in it.'],
};
export const IDS = Object.keys(GUSTOS);

const GENEROS = [
  [/tarot/, { simbolo: 3, ocultismo: 1.5 }], [/esoteris|ocult|magia|occult|magic/, { ocultismo: 3.2 }], [/espiritual|budis|yoga|taois|spiritual|budd/, { oriente: 2.4, vivir: 1 }], [/psicolog|psycholog/, { simbolo: 1.4, vivir: 2, conciencia: 1 }],
  [/filosof|philosoph|ensayo|essay|autoayuda|self help/, { vivir: 2.6 }], [/epica|mitolog|epic|myth/, { mito: 3.2 }], [/terror|horror|gotic/, { gotico: 2.6, cosmico: .8 }], [/ciencia ficcion|science fiction|distop|dystop|sci fi/, { futuro: 3.4 }],
  [/fantasia|fantasy/, { infancia: 1, mito: 1.4, aventura: 1.8 }], [/infantil|juvenil|child|young/, { infancia: 3.2 }], [/musica|music|arte?$|art /, { musica: 3.4 }], [/misterio|policial|crimen|thriller|crime|myster|suspenso|negra/, { misterio: 3 }],
  [/romant|romance|amor/, { amor: 3 }], [/aventura|adventure|viaje|travel/, { aventura: 3 }], [/historia|history|biograf|biograph|memorias/, { historia: 3 }], [/^ciencia$|divulgacion|naturaleza|^science$|nature/, { ciencia: 3 }], [/politica|sociolog|politic|economia/, { poder: 3 }],
];
/** Raíces de palabras, en español e inglés. Cada una suma una sola vez por libro. */
// Son comienzos de palabra; con guion bajo al final, la palabra entera («mar», no «marido»). Con guion bajo al medio, una frase: por separado, «más», «del» o «casa» no dicen nada del tema.
const PISTAS = {
  ocultismo: 'ocult esoter alquim hermet magia mago cabal teosof espiritis medium druid grimor invocac ritual magic occult alchem',
  simbolo: 'simbol arquetip tarot arcano inconsciente sueno onir jung individuac archetyp unconscious dream',
  oriente: 'buda budis tibet india indio hindu yoga tao zen upanish sanscr karma vacuidad medita china gita veda buddh',
  muerte: 'muert morir difunto mas_alla ultratumba inmortal funera suicid duelo moribund agoni infierno death afterlife mortal',
  mito: 'mito mitic mitolog dios dioses diosa heroe epopeya epic leyenda troya olimp ramayana odise myth legend hero',
  vivir: 'estoic etica virtud felicidad sabidur filosof consejo serenidad aprender sentido stoic virtue wisdom meditaciones',
  cosmico: 'cosmic cthulhu primigen arcaic lovecraft abismo innombrable eldritch weird_tales horror_cosmico dimension',
  gotico: 'vampir fantasma castillo monstruo embrujad maldic terror espectr gotic siniestr aparec sangr licantrop posesion pesadill ghost haunted monster vampire',
  conciencia: 'memoria conciencia monologo_interior recuerdo flujo identidad percepc tiempo soledad introspec memory consciousness stream',
  culpa: 'culpa crimen pecado redenc castigo arrepent remordim perdon confes condena guilt redemption tentac',
  amor: 'amor enamor matrimonio pasion amante adulter boda romance deseo cortej love_ marriage lovers seduc',
  aventura: 'aventur viaje mar_ naufrag isla expedic explorad tesoro barco marin pirata capitan ballena travesia adventure voyage island treasure',
  infancia: 'nino nina infancia hadas cuento_popular animal escuela bruja maravill huerfan adolescen child fairy wonder orphan',
  poder: 'poder guerra revoluc dictad politic clase_social pobre injust esclav totalitar imperio burgues militar gobierno censura power war_ revolution society',
  futuro: 'futur robot androide planeta extraterr nave espaci distop maquina_del_tiempo tecnolog alienig galax inteligencia_artificial future android space dystop',
  america: 'chile argentin mexic colomb peru urugu nicarag latinoamer buenos_aires santiago caribe boom modernismo andes macondo lima',
  musica: 'music compositor piano opera sinfon jazz orquest melod partitura debussy ravel wagner composer',
  japon: 'japon tokio kioto samurai haiku japan osaka',
  misterio: 'detective asesin investig misterio sospech enigma conspir policia murder clue leyenda_urbana',
  ciencia: 'cientif fisica matemat biolog evoluc neuro cerebro astronom experimento scientist physics',
  historia: 'siglo histor cronica imperio romano medieval guerra civil napoleon revolucion francesa',
};
const RAICES = Object.entries(PISTAS).map(([id, s]) => [id, new RegExp(`(?:^| )(?:${s.split(' ').map((p) => p.replace(/_$/, '(?= |$)').replaceAll('_', ' ')).join('|')})`, 'g')]);

/** Puntaje de cada tema para un libro. `sinAutor` ignora los perfiles (sirve para medir). */
export function puntuar(l, { sinAutor = false } = {}) {
  const p = Object.fromEntries(IDS.map((k) => [k, 0])), a = sinAutor ? null : perfilDe(l.autor);
  a?.temas.forEach((x, i) => { p[x] += [3, 2.2, 1.5][i] ?? 1; });
  const g = normalizar(l.genero);
  for (const [re, suma] of GENEROS) if (g && re.test(g)) for (const [k, v] of Object.entries(suma)) p[k] += v;
  const titulo = normalizar(l.titulo), cuerpo = normalizar(l.descripcion), extra = normalizar(l.biografia);
  for (const [id, re] of RAICES) {
    const cuenta = (t) => new Set(t.match(re) ?? []).size;
    p[id] += Math.min(3, cuenta(titulo) * 1.6) + Math.min(3, cuenta(cuerpo) * .85) + (a ? 0 : Math.min(.9, cuenta(extra) * .45));
  }
  return p;
}
/** Los temas que de verdad pesan en un libro, del más fuerte al más débil. Lo corregido a mano (`l.temas`) manda. */
export function temasDe(l, op) {
  if (l.temas) return l.temas.filter((id) => GUSTOS[id]).map((id, i) => ({ id, peso: 1 - i * .12 }));
  const orden = Object.entries(puntuar(l, op)).filter(([, v]) => v >= 1.4).sort((x, y) => y[1] - x[1]), tope = orden[0]?.[1] ?? 1;
  return orden.filter(([, v]) => v >= tope * .46).slice(0, 4).map(([id, v]) => ({ id, peso: v / tope }));
}

const aprecio = (l) => (l.gusto === 'no' ? .15 : 1) * (l.gusto === 'si' ? 1.6 : 1) * (l.estrellas ? .4 + l.estrellas * .3 : 1) * (l.estado === 'leyendo' ? 1.3 : 1);

/** Cuánto pesa cada tema en la biblioteca, con más voz para lo que gustó. `gustos`: elegidos a mano. */
export function perfilar(libros, { gustos = [] } = {}) {
  const peso = Object.fromEntries(IDS.map((k) => [k, 0])), mios = Object.fromEntries(IDS.map((k) => [k, []])), deLibro = new Map();
  for (const l of libros) {
    const ts = temasDe(l), v = aprecio(l);
    deLibro.set(l.id, ts);
    for (const { id, peso: q } of ts) { peso[id] += q * v; mios[id].push(l); }
  }
  // Con pocos libros, lo que la persona dijo que le gusta pesa más que lo que hay.
  const voz = gustos.length ? Math.max(1, 12 / Math.max(3, libros.length)) * Math.max(1, libros.length * .12) : 0;
  for (const g of gustos) peso[g] += voz;
  const tope = Math.max(1e-6, ...Object.values(peso));
  for (const k of IDS) peso[k] /= tope;
  const temas = IDS.map((id) => ({ id, peso: peso[id], libros: mios[id], elegido: gustos.includes(id) })).filter((x) => x.peso > 0).sort((a, b) => b.peso - a.peso);
  return { temas, peso, deLibro, sinTema: libros.filter((l) => !deLibro.get(l.id).length) };
}

/** Obras del catálogo incluido que calzan con el perfil, una por autor y sin repetir lo que ya está. */
export function recomendar(libros, perfil, { tema = null, cuantos = 12, vistos = new Set() } = {}) {
  const presentes = new Map(), rechazo = new Map();
  for (const l of libros) { const a = perfilDe(l.autor); if (!a) continue; presentes.set(a, [...presentes.get(a) ?? [], l]); rechazo.set(a, (rechazo.get(a) ?? 0) + (l.gusto === 'no' ? 1 : l.gusto === 'si' ? -1 : 0)); }
  const candidatos = [];
  for (const a of AUTORES) {
    if (tema && !a.temas.includes(tema)) continue;
    if ((rechazo.get(a) ?? 0) > 0) continue;
    const mios = presentes.get(a) ?? [], pesos = [1, .7, .45], calce = a.temas.reduce((s, x, i) => s + perfil.peso[x] * (tema ? (x === tema ? 1.4 : .3) : pesos[i] ?? .3), 0) / 2.15;
    const puente = [...presentes.keys()].filter((b) => b !== a && (a.cerca.includes(b.nombre) || b.cerca.includes(a.nombre)));
    const lazo = Math.min(.55, puente.reduce((s, b) => s + .13 + .03 * presentes.get(b).length, 0)), fiel = mios.length ? Math.min(.32, .1 + mios.length * .06) : 0;
    const orden = [a.obras[a.inicio], ...a.obras.filter((_, i) => i !== a.inicio)], libre = orden.filter((o) => !vistos.has(`${a.nombre}|${o.titulo}`) && !tengo(o.titulo, a.nombre, mios));
    if (!libre.length || calce + lazo + fiel < .12) continue;
    candidatos.push({ autor: a, obra: libre[0], valor: calce + lazo + fiel, mios, puente: puente.sort((x, y) => presentes.get(y).length - presentes.get(x).length), tema: tema ?? [...a.temas].sort((x, y) => perfil.peso[y] - perfil.peso[x])[0] });
  }
  // Variedad: cada autor o tema ya elegido resta un poco a los que se le parecen.
  const salen = [];
  while (salen.length < cuantos && candidatos.length) {
    const nota = (c) => c.valor - salen.reduce((s, x) => s + (x.tema === c.tema && !tema ? .13 : 0) + (x.autor.pais === c.autor.pais ? .03 : 0) + (x.mios.length && c.mios.length ? .05 : 0), 0);
    let mejor = 0;
    for (let i = 1; i < candidatos.length; i++) if (nota(candidatos[i]) > nota(candidatos[mejor])) mejor = i;
    salen.push(...candidatos.splice(mejor, 1));
  }
  const tope = Math.max(1e-6, ...salen.map((c) => c.valor));
  return salen.map((c) => ({ ...c, afinidad: Math.round(55 + 43 * (c.valor / tope)) })).sort((a, b) => b.afinidad - a.afinidad);
}
