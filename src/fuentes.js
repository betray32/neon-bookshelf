/** id, nombre, país, tipo y dirección. Todas publican su canal abierto (RSS). `mezcla`: también habla de otros temas. */
const f = (id, nombre, pais, tipo, url, mezcla = false) => ({ id, nombre, pais, tipo, url, mezcla });
export const FUENTES = [
  f('queleo', 'Qué Leo', 'Chile', 'novedades', 'https://queleochile.cl/feed/?post_type=product'),
  f('santiago', 'Revista Santiago', 'Chile', 'revistas', 'https://revistasantiago.cl/feed/', true),
  f('palabra', 'Palabra Pública', 'Chile', 'revistas', 'https://palabrapublica.uchile.cl/feed/', true),
  f('cineylit', 'Cine y Literatura', 'Chile', 'blogs', 'https://www.cineyliteratura.cl/feed/', true),
  f('ojo', 'Ojo en Tinta', 'Chile', 'blogs', 'https://ojoentinta.com/feed/'),
  f('loque', 'Lo que leímos', 'Chile', 'blogs', 'https://loqueleimos.com/feed/'),
  f('culto', 'Culto, La Tercera', 'Chile', 'revistas', 'https://www.latercera.com/arc/outboundfeeds/rss/category/culto/?outputType=xml', true),
  f('lafuente', 'Fundación La Fuente', 'Chile', 'blogs', 'https://www.fundacionlafuente.cl/feed/'),
  f('cajanegra', 'Caja Negra', 'Argentina', 'editoriales', 'https://cajanegraeditora.com.ar/feed/'),
  f('otraparte', 'Otra Parte', 'Argentina', 'revistas', 'https://www.revistaotraparte.com/feed/', true),
  f('clarin', 'Clarín Cultura', 'Argentina', 'revistas', 'https://www.clarin.com/rss/cultura/', true),
  f('letraslibres', 'Letras Libres', 'México', 'revistas', 'https://letraslibres.com/feed/', true),
  f('tierra', 'Tierra Adentro', 'México', 'revistas', 'https://tierraadentro.fondodeculturaeconomica.com/feed/', true),
  f('nexos', 'Nexos Cultura', 'México', 'revistas', 'https://cultura.nexos.com.mx/feed/', true),
  f('tiempo', 'El Tiempo Cultura', 'Colombia', 'revistas', 'https://www.eltiempo.com/rss/cultura_musica-y-libros.xml', true),
  f('brecha', 'Brecha', 'Uruguay', 'revistas', 'https://brecha.com.uy/feed/', true),
  f('lalt', 'Latin American Literature Today', 'Latinoamérica', 'revistas', 'https://latinamericanliteraturetoday.org/es/feed/'),
  f('impedimenta', 'Impedimenta', 'España', 'editoriales', 'https://impedimenta.es/feed/'),
  f('acantilado', 'Acantilado', 'España', 'editoriales', 'https://www.acantilado.es/feed/'),
  f('atalanta', 'Atalanta', 'España', 'editoriales', 'https://www.edicionesatalanta.com/feed/'),
  f('espuma', 'Páginas de Espuma', 'España', 'editoriales', 'https://paginasdeespuma.com/feed/'),
  f('capitan', 'Capitán Swing', 'España', 'editoriales', 'https://capitanswing.com/feed/'),
  f('felguera', 'La Felguera', 'España', 'editoriales', 'https://www.lafelguera.net/feed/'),
  f('zenda', 'Zenda', 'España', 'revistas', 'https://www.zendalibros.com/feed/', true),
  f('babelia', 'Babelia, El País', 'España', 'revistas', 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/babelia/portada', true),
  f('estandarte', 'Estandarte', 'España', 'blogs', 'https://www.estandarte.com/rss'),
  f('monolito', 'Dentro del Monolito', 'España', 'blogs', 'https://dentrodelmonolito.com/feed/'),
  f('evaristo', 'Evaristo Cultural', 'Argentina', 'blogs', 'https://evaristocultural.com.ar/feed/'),
];
export const TIPOS = ['novedades', 'editoriales', 'revistas', 'blogs'];

const SOBRE_LIBROS = /\b(libro|novela|cuento|relato|poe(ma|s[ií]a|ta)|literat|liter[aá]ri|escrit(or|ora|ura)|autor[ae]?s?\b|editorial|ensayo|lectur|lector|leer|narrativ|narrador|bibliotec|librer[ií]a|traduc|rese[ñn]a|cr[ií]tica|feria del libro|premio nobel|cervantes)/i;
export const hablaDeLibros = (n) => SOBRE_LIBROS.test(`${n.titulo} ${n.resumen}`);

// Apellidos tan comunes que solos no bastan para saber de quién se habla.
const COMUNES = new Set(['García', 'Márquez', 'Vargas', 'Benítez', 'Ortega', 'Jiménez', 'Hunter', 'Nichols', 'Gibson', 'Cabeza', 'Iniciados', 'Anónimo', 'Autores', 'Collins', 'Campbell', 'Jackson', 'Clarke', 'Montes', 'Aurelio', 'Hermanos', 'Hopkins', 'Matthews', 'Bradley', 'Navarro', 'Cervantes', 'Mistral']);
/** Autores de la lista que aparecen en la noticia: por nombre completo o por un apellido poco común. */
export function autoresEn(n, autores) {
  const apellidos = new Set();
  const texto = ` ${`${n.titulo} ${n.resumen} ${n.temas.join(' ')}`.replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return autores.filter((a) => {
    const limpio = a.replace(/\(.*?\)|\sy\s.*$/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), apellido = limpio.split(' ').at(-1);
    return !!limpio && (limpio.includes(' ') && texto.includes(` ${limpio} `) || apellido.length >= 5 && !COMUNES.has(apellido) && /^\p{Lu}/u.test(apellido) && texto.includes(` ${apellido} `)) && !apellidos.has(apellido) && apellidos.add(apellido);
  });
}
