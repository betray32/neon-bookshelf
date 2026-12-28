// Lee RSS y Atom sin DOM: sirve en el proceso principal y en las pruebas. Devuelve solo texto plano.
const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü', iquest: '¿', iexcl: '¡', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', hellip: '…' };
const letra = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
const entidades = (s) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (todo, x, d, n) => (x ? letra(parseInt(x, 16)) : d ? letra(Number(d)) : ENTIDADES[n] ?? todo));
const sinCdata = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
const plano = (s) => entidades(entidades(sinCdata(s)).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const campo = (x, ...nombres) => { for (const n of nombres) { const m = x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i')); if (m?.[1].trim()) return m[1]; } return ''; };
const segura = (url) => { try { const u = new URL(entidades(url.trim())); return u.protocol === 'https:' && !u.username ? u.href : ''; } catch { return ''; } };
const recortar = (s, n) => { if (s.length <= n) return s; const corte = s.lastIndexOf(' ', n); return `${s.slice(0, corte > 0 ? corte : n)}…`; };
// Solo el pie completo que agrega WordPress; «La entrada» también es una palabra corriente.
const PIE = /\s*(?:The post|La entrada) (?:(?![.!?…] (?:The post|La entrada) ).)*?(?:(?:first )?appeared(?: first)? on|(?:se publicó|apareció|aparece) (?:primero|por primera vez) en) [^]*$/;

export function leerFeed(xml, tope = 12) {
  return (xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) ?? []).slice(0, tope).map((x) => {
    const cuerpo = campo(x, 'description', 'summary') || campo(x, 'content:encoded', 'content'), fecha = new Date(plano(campo(x, 'pubDate', 'published', 'dc:date', 'updated')));
    const enlace = segura(sinCdata(campo(x, 'link'))) || segura(x.match(/<link[^>]*\bhref=["']([^"']+)["']/i)?.[1] ?? '');
    const imagen = x.match(/<(?:media:content|media:thumbnail|enclosure)[^>]*\burl=["']([^"']+\.(?:jpe?g|png|webp)[^"']*)["']/i)?.[1] ?? entidades(sinCdata(campo(x, 'content:encoded', 'description', 'content'))).match(/<img[^>]*\bsrc=["']([^"']+)["']/i)?.[1] ?? '';
    return { titulo: plano(campo(x, 'title')).replace(/\s*>$/, ''), enlace, fecha: Number.isNaN(+fecha) ? null : fecha.toISOString(), resumen: recortar(plano(cuerpo).replace(PIE, ''), 260), imagen: segura(imagen), temas: [...x.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map((m) => plano(m[1])).slice(0, 8) };
  }).filter((n) => n.titulo && n.enlace);
}
