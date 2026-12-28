import { h, segmento } from './dom.js';
import { FUENTES, TIPOS, autoresEn, hablaDeLibros } from './fuentes.js';
import { di, local, t } from './textos.js';

const DIA = 864e5;
const cuando = (iso) => { if (!iso) return ''; const d = Math.floor((Date.now() - new Date(iso)) / DIA); return d <= 0 ? di('hoy', 'today') : d === 1 ? di('ayer', 'yesterday') : d < 7 ? di(`hace ${d} días`, `${d} days ago`) : new Date(iso).toLocaleDateString(local(), { day: 'numeric', month: 'long', year: d > 300 ? 'numeric' : undefined }); };

export function panelNoticias({ api, libros, avisar, tambien = [] }) {
  const zona = h('div', { className: 'n-zona' }), autores = [...new Set([...libros.map((l) => l.autor), ...tambien])].filter((a) => a && !/^(an[oó]nimo|varios)/i.test(a));
  const deId = new Map(FUENTES.map((f) => [f.id, f])), paises = [...new Set(FUENTES.map((f) => f.pais))];
  let datos = null, tipo = 'todas', pais = '', q = '', solo = localStorage.getItem('noticias-mezcla') !== 'si', cuantas = 30;
  const abrir = async (url) => { const r = await api.abrirEnlace(url); if (r?.error) avisar(t('n_sinEnlace')); };
  const cargar = async (forzar) => {
    zona.replaceChildren(h('p', { className: 'n-espera', role: 'status' }, forzar || !datos ? di('Leyendo editoriales, revistas y blogs…', 'Reading publishers, magazines and blogs…') : ''));
    const r = await api.noticias(forzar);
    if (r?.error || !r?.noticias.length) { zona.replaceChildren(h('div', { className: 'n-espera' }, h('p', {}, di('No se pudieron leer las noticias. Revisa tu conexión.', 'The news could not be loaded. Check your connection.')), h('button', { onclick: () => cargar(true) }, di('Intentar de nuevo', 'Try again')))); return; }
    // Una misma noticia puede venir dos veces; lo muy antiguo no es noticia.
    const vistas = new Set();
    datos = { ...r, noticias: r.noticias.filter((n) => { const k = n.enlace; return !vistas.has(k) && vistas.add(k) && (!n.fecha || Date.now() - new Date(n.fecha) < 400 * DIA); }).map((n) => ({ ...n, f: deId.get(n.fuente), autores: autoresEn(n, autores) })).filter((n) => n.f).sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '')) };
    if (r.sinRed) avisar(di('Sin conexión: ves lo último que se guardó.', 'Offline: this is the last saved version.'));
    pintar();
  };
  const nota = (n, grande) => h('button', { className: `n-nota${grande ? ' grande' : ''}`, onclick: () => abrir(n.enlace) },
    n.foto ? h('img', { src: `/noticia/${n.foto}`, alt: '', loading: 'lazy', onerror: (e) => e.target.remove() }) : '',
    h('span', { className: 'n-texto' }, h('small', {}, `${n.f.nombre}, ${n.f.pais}${n.fecha ? ` · ${cuando(n.fecha)}` : ''}`), h('b', {}, n.titulo), n.resumen.length > 40 && n.resumen !== n.titulo && !n.resumen.startsWith('Formato:') ? h('span', { className: 'n-resumen' }, n.resumen) : '', n.autores.length ? h('span', { className: 'n-autor' }, `${di('Menciona a', 'Mentions')} ${n.autores.slice(0, 2).join(di(' y ', ' and '))}`) : ''));
  const lista = h('div', { className: 'n-lista' });
  function filtrar() {
    const busca = q.trim().toLowerCase();
    return datos.noticias.filter((n) => (tipo === 'todas' || tipo === 'parati' ? tipo === 'todas' || n.autores.length : n.f.tipo === tipo) && (!pais || n.f.pais === pais) && (!solo || !n.f.mezcla || n.autores.length || hablaDeLibros(n)) && (!busca || `${n.titulo} ${n.resumen} ${n.f.nombre}`.toLowerCase().includes(busca)));
  }
  function pintarLista() {
    const ns = filtrar();
    // Que una sola fuente no llene la portada: se intercalan dentro de las más recientes.
    const porFuente = new Map(), orden = ns.map((n, i) => { const k = porFuente.get(n.fuente) ?? 0; porFuente.set(n.fuente, k + 1); return [i + k * 7, n]; }).sort((a, b) => a[0] - b[0]).map(([, n]) => n);
    const conFoto = orden.findIndex((n) => n.foto && (n.autores.length || hablaDeLibros(n))), primera = conFoto >= 0 && conFoto < 12 ? orden.splice(conFoto, 1)[0] : orden.shift();
    lista.replaceChildren(...(primera ? [nota(primera, true), ...orden.slice(0, cuantas).map((n) => nota(n))] : [h('p', { className: 'n-espera' }, tipo === 'parati' ? di('Hoy nadie menciona a tus autores. Vuelve mañana.', 'Nobody mentions your authors today. Come back tomorrow.') : di('No hay noticias con ese filtro.', 'No stories match that filter.'))]),
      orden.length > cuantas ? h('button', { className: 'n-mas', onclick: () => { cuantas += 30; pintarLista(); } }, di(`Ver más, quedan ${orden.length - cuantas}`, `See more, ${orden.length - cuantas} left`)) : '');
  }
  function pintar() {
    const leidas = FUENTES.filter((f) => datos.estados[f.id]), caidas = FUENTES.filter((f) => !datos.estados[f.id]), paraTi = datos.noticias.filter((n) => n.autores.length).length;
    zona.replaceChildren(
      h('div', { className: 'd-mando' }, segmento('noticias', t('noticias'), [['todas', di('Todo', 'All')], ['parati', di(`Tus autores (${paraTi})`, `Your authors (${paraTi})`)], ...TIPOS.map((x) => [x, { novedades: di('Libros nuevos', 'New books'), editoriales: di('Editoriales', 'Publishers'), revistas: di('Revistas y diarios', 'Magazines and papers'), blogs: di('Blogs', 'Blogs') }[x]])], tipo, (x) => { tipo = x; cuantas = 30; pintar(); zona.querySelector(`[data-foco=noticias-${x}]`)?.focus(); }),
        h('select', { 'aria-label': di('País', 'Country'), onchange: (e) => { pais = e.target.value; pintarLista(); } }, h('option', { value: '' }, di('Todos los países', 'All countries')), paises.map((p) => h('option', { value: p, selected: p === pais }, p))),
        h('input', { type: 'search', placeholder: di('Buscar en las noticias', 'Search the news'), 'aria-label': di('Buscar en las noticias', 'Search the news'), value: q, oninput: (e) => { q = e.target.value; pintarLista(); } }),
        h('label', { className: 'n-check' }, h('input', { type: 'checkbox', checked: solo, onchange: (e) => { solo = e.target.checked; localStorage.setItem('noticias-mezcla', solo ? 'no' : 'si'); pintarLista(); } }), di('Solo sobre libros', 'Books only'))),
      lista,
      h('footer', { className: 'n-pie' }, h('p', { className: 'nota' }, di(`Actualizado a las ${new Date(datos.hora).toLocaleTimeString(local(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}. ${leidas.length} de ${FUENTES.length} fuentes respondieron${caidas.length ? `; no contestaron ${caidas.map((f) => f.nombre).join(', ')}` : ''}. Se revisan de nuevo cada media hora, cuando abres esta sección.`, `Updated at ${new Date(datos.hora).toLocaleTimeString(local(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}. ${leidas.length} of ${FUENTES.length} sources answered${caidas.length ? `; no answer from ${caidas.map((f) => f.nombre).join(', ')}` : ''}. They are checked again every half hour, when you open this section. Stories are in Spanish.`)), h('button', { onclick: () => cargar(true) }, di('Actualizar ahora', 'Refresh now'))));
    pintarLista();
  }
  cargar(false);
  return zona;
}
