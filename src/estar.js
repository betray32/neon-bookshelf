import { reunir } from './autores.js';
import { animo, cielo, icono, luna } from './clima.js';
import { conservarFoco, espera as enEspera, h } from './dom.js';
import { semilla } from './inventario.js';
import { pintarPaisaje } from './paisajes.js';
import { paisDe, vidaDe } from './panel-autores.js';
import { radio } from './radio.js';
import { temasDe } from './recomendar.js';
import { di, local } from './textos.js';

const FONDOS = [['cielo', 'Cielo', 'Sky'], ['lluvia', 'Ventana con lluvia', 'Rainy window'], ['portadas', 'Mis portadas', 'My covers'], ['librero', 'Mi librero', 'My bookcase'], ['foto', 'Una foto mía', 'My photo']];
const lugar = () => { try { return JSON.parse(localStorage.getItem('lugar')); } catch { return null; } };
const horaDe = (s) => Number(s.slice(11, 13)) + Number(s.slice(14, 16)) / 60;
const HORA = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
/** La foto elegida se guarda reducida y solo en este computador. */
async function achicar(archivo) {
  const img = await createImageBitmap(archivo), e = Math.min(1, 1920 / Math.max(img.width, img.height)), c = h('canvas', { width: Math.round(img.width * e), height: Math.round(img.height * e) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8);
}

/** Pantalla para dejar la app abierta: hora, clima, radio, tu lectura y un fondo tranquilo. */
export function abrirEstar({ api, avisar, obtener, cambiar, abrirLibro, abrirAutor, abrirClima, escena, alCerrar }) {
  const fluida = document.body.classList.contains('fluida'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clima = null, fondo = localStorage.getItem('fondo') ?? 'cielo', paisaje = null, deriva = 0, vuelta = 0, abierto = true, espera = 0, despierta = null, ultimoToque = 0;
  const atras = h('div', { className: 'e-fondo', 'aria-hidden': 'true' }), reloj = h('time', { className: 'e-hora' }), fecha = h('p', { className: 'e-fecha' }), tiempo = h('div', { className: 'e-clima' }), tarjetas = h('div', { className: 'e-tarjetas' }), pie = h('div', { className: 'e-pie' }), emisoras = h('div', { className: 'e-emisoras', hidden: true });
  const el = h('section', { className: 'estar', 'aria-label': di('Modo Estar', 'Ambient mode'), tabindex: '-1' }, atras, h('div', { className: 'e-principal' }, reloj, fecha, tiempo), tarjetas, emisoras, pie);

  /* ---------- Hora y clima ---------- */
  let pintado = '';
  const marcar = () => { const d = new Date(), clave = `${d.toDateString()} ${momento()[0]}`; if (clave !== pintado && !tarjetas.contains(document.activeElement)) pintarTarjetas(); reloj.textContent = d.toLocaleTimeString(local(), HORA); fecha.textContent = d.toLocaleDateString(local(), { weekday: 'long', day: 'numeric', month: 'long' }); };
  const ahora = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  const sol = () => (clima ? [horaDe(clima.daily.sunrise[0]), horaDe(clima.daily.sunset[0])] : [7, 19.5]);
  const momento = () => { const [s, p] = sol(), dia = ahora() >= s && ahora() <= p; return animo({ codigo: clima?.current.weather_code ?? 1, dia, temp: clima?.current.temperature_2m ?? 18 }); };
  async function leerClima() {
    const l = lugar();
    if (!l) { tiempo.replaceChildren(h('button', { onclick: () => { cerrar(); abrirClima(); } }, di('Elegir mi ciudad para ver el clima', 'Choose my city to see the weather'))); return; }
    const c = await api.clima(l).catch(() => null);
    if (!abierto) return;
    if (!c || c.error) { if (!clima) tiempo.replaceChildren(h('p', {}, di('Sin conexión con el clima', 'Weather unavailable'))); return; }
    clima = c;
    const a = c.current, [, nombre, dibujo] = cielo(a.weather_code);
    tiempo.replaceChildren(icono(dibujo, a.is_day === 1, 54), h('strong', {}, `${Math.round(a.temperature_2m)}°`), h('p', {}, h('span', {}, `${nombre}, ${l.nombre}`), h('small', {}, di(`Entre ${Math.round(c.daily.temperature_2m_min[0])}° y ${Math.round(c.daily.temperature_2m_max[0])}°`, `${Math.round(c.daily.temperature_2m_min[0])}° to ${Math.round(c.daily.temperature_2m_max[0])}°`))));
    paisaje?.otra(); pintarTarjetas();
  }

  /* ---------- Lectura y autores ---------- */
  const portada = (l) => h('button', { className: 'e-tapa', 'aria-label': l.titulo, style: { background: l.color, color: l.tinta }, onclick: () => { cerrar(); abrirLibro(l.id); } }, l.portada ? h('img', { src: `/portadas/${l.portada}`, alt: '' }) : h('span', {}, l.titulo));
  const parche = async (id, p) => { await cambiar(id, p); if (abierto) pintarTarjetas(); };
  function pintarTarjetas() {
    pintado = `${new Date().toDateString()} ${momento()[0]}`; // al anochecer o cambiar el día se vuelve a elegir
    const libros = obtener(), leyendo = libros.filter((l) => l.estado === 'leyendo'), [tema, porque] = momento(), hoy = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
    const libres = libros.filter((l) => !['leido', 'leyendo'].includes(l.estado) && l.gusto !== 'no'), delTema = libres.filter((l) => temasDe(l).slice(0, 2).some((x) => x.id === tema)), entre = delTema.length ? delTema : libres, sugerido = entre.length ? [...entre].sort((a, b) => semilla(a.id + hoy) - semilla(b.id + hoy))[vuelta % entre.length] : null;
    const autores = reunir(libros).filter((a) => a.vida && (a.mios.length || !libros.length)), autor = autores[semilla(`dia${hoy}`) % (autores.length || 1)];
    const lee = leyendo[0];
    tarjetas.replaceChildren(...[
      lee && h('article', {}, h('h3', {}, di('Sigue leyendo', 'Keep reading')), h('div', { className: 'e-libro' }, portada(lee), h('div', {}, h('b', {}, lee.titulo), h('span', {}, lee.autor), h('label', {}, di('Voy en la página', 'I’m on page'), h('input', { type: 'number', min: '1', max: '9999', value: lee.pagina ?? '', 'data-foco': 'pagina', onchange: (e) => parche(lee.id, { pagina: Number(e.target.value) || null }) })), h('button', { onclick: async () => { await parche(lee.id, { estado: 'leido', pagina: null }); avisar(di(`«${lee.titulo}» quedó como leído`, `“${lee.titulo}” marked as read`)); } }, di('Lo terminé', 'Finished')))),
        leyendo.length > 1 && h('div', { className: 'd-tapas' }, leyendo.slice(1, 5).map((l) => portada(l)))),
      sugerido && h('article', {}, h('h3', {}, lee ? di('Y después', 'And then') : di('Para este momento', 'For right now')), h('p', { className: 'nota' }, delTema.length ? porque : di('Uno de los tuyos, elegido para hoy.', 'One of yours, picked for today.')), h('div', { className: 'e-libro' }, portada(sugerido), h('div', {}, h('b', {}, sugerido.titulo), h('span', {}, sugerido.autor), h('div', { className: 'pie' }, h('button', { onclick: () => parche(sugerido.id, { estado: 'leyendo' }) }, di('Empezar', 'Start')), entre.length > 1 && h('button', { className: 'texto', 'data-foco': 'otro', onclick: () => { vuelta++; pintarTarjetas(); tarjetas.querySelector('[data-foco=otro]')?.focus(); } }, di('Otro', 'Another')))))),
      autor && h('article', {}, h('h3', {}, di('Autor del día', 'Author of the day')), h('div', { className: 'e-autor' }, h('b', {}, autor.nombre), h('span', {}, [paisDe(autor), vidaDe(autor)].filter(Boolean).join(', ')), h('p', {}, autor.clave || autor.vida), h('button', { className: 'texto', onclick: () => { cerrar(); abrirAutor(autor.nombre); } }, di('Conocer su vida y sus libros', 'See their life and books')))),
    ].filter(Boolean));
  }

  /* ---------- Radio ---------- */
  const fila = (e, propia) => h('div', { className: `e-fila${e.url === radio.actual.url ? ' elegida' : ''}` }, h('button', { className: 'texto', onclick: () => radio.tocar(e) }, h('b', {}, e.nombre), h('span', {}, di(e.es, e.en) ?? '')), propia && h('button', { className: 'icono texto', 'aria-label': di(`Quitar ${e.nombre}`, `Remove ${e.nombre}`), onclick: () => radio.quitar(e) }, '×'));
  const hallazgos = h('div', { role: 'status' }), listaRadios = h('div');
  const pintarRadios = () => listaRadios.replaceChildren(...radio.propias.map((e) => fila(e, true)), ...radio.todas().slice(radio.propias.length).map((e) => fila(e)));
  const campoRadio = h('input', { type: 'search', placeholder: di('Buscar otra radio', 'Find another station'), 'aria-label': di('Buscar otra radio', 'Find another station') });
  emisoras.append(h('div', { className: 'ventana-barra' }, h('h3', {}, di('Radios de Chile', 'Stations from Chile')), h('button', { className: 'texto', onclick: () => abrirEmisoras(false) }, di('Cerrar', 'Close'))), h('form', { onsubmit: async (e) => {
    e.preventDefault();
    const q = campoRadio.value.trim();
    if (q.length < 2) { hallazgos.replaceChildren(); return; }
    hallazgos.replaceChildren(enEspera(di('Buscando…', 'Searching…'), true));
    const r = await api.buscarRadios(q);
    hallazgos.replaceChildren(...(Array.isArray(r) && r.length ? r.map((x) => h('div', { className: 'e-fila' }, h('button', { className: 'texto', onclick: () => { const nueva = { nombre: x.nombre, es: x.detalle, en: x.detalle, url: x.url }; radio.guardar(nueva); hallazgos.replaceChildren(); campoRadio.value = ''; radio.tocar(nueva); } }, h('b', {}, x.nombre), h('span', {}, x.detalle)))) : [h('p', { className: 'nota' }, r?.error ? di('No se pudo buscar. Revisa tu conexión.', 'The search failed. Check your connection.') : di('Ninguna radio con ese nombre.', 'No station by that name.'))]));
  } }, campoRadio, h('button', { type: 'submit' }, di('Buscar', 'Search'))), hallazgos, listaRadios);
  const abrirEmisoras = (si) => { emisoras.hidden = !si; botonLista.setAttribute('aria-expanded', String(si)); if (si) { const libre = innerHeight - boton.parentElement.getBoundingClientRect().top + 10; emisoras.style.bottom = `${libre}px`; emisoras.style.maxHeight = `${Math.min(560, innerHeight - libre - 16)}px`; pintarRadios(); listaRadios.querySelector('.elegida')?.scrollIntoView({ block: 'center' }); campoRadio.focus(); } else botonLista.focus(); };
  const boton = h('button', { className: 'e-tocar', onclick: () => radio.alternar() }), botonLista = h('button', { className: 'texto e-suena', 'aria-expanded': 'false', onclick: () => abrirEmisoras(emisoras.hidden) });
  const pintarRadio = () => {
    const nombres = { apagada: di('Radio apagada', 'Radio off'), conectando: di('Conectando…', 'Connecting…'), sonando: di('En vivo', 'Live'), error: di('No respondió. Prueba otra.', 'No answer. Try another.') };
    boton.textContent = radio.encendida ? '❚❚' : '▶'; boton.setAttribute('aria-label', radio.encendida ? di('Pausar la radio', 'Pause the radio') : di('Encender la radio', 'Play the radio'));
    botonLista.replaceChildren(h('b', {}, radio.actual.nombre), h('span', {}, nombres[radio.estado])); el.classList.toggle('suena', radio.estado === 'sonando');
    if (!emisoras.hidden) pintarRadios();
  };

  /* ---------- Fondo ---------- */
  const archivo = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    const f = archivo.files[0]; archivo.value = '';
    if (!f) return;
    try { localStorage.setItem('fondo-foto', await achicar(f)); usarFondo('foto'); } catch { avisar(di('No se pudo usar esa foto. Prueba con otra más liviana.', 'That photo could not be used. Try a smaller one.')); }
  } });
  const conTapa = obtener().filter((l) => l.portada), disponibles = FONDOS.filter(([id]) => (id !== 'portadas' || conTapa.length >= 12) && (id !== 'librero' || (escena && obtener().length)));
  function usarFondo(id) {
    if (!disponibles.some(([x]) => x === id)) id = 'cielo';
    if (id === 'foto' && !localStorage.getItem('fondo-foto')) { selector.value = fondo; archivo.click(); return; }
    fondo = id; selector.value = id; localStorage.setItem('fondo', id); otraFoto.hidden = id !== 'foto';
    paisaje?.parar(); paisaje = null; clearInterval(deriva); el.dataset.fondo = id;
    escena?.pausar(id !== 'librero');
    if (id === 'cielo' || id === 'lluvia') {
      const lienzo = h('canvas'); atras.replaceChildren(lienzo);
      paisaje = pintarPaisaje(lienzo, () => { const [sale, pone] = sol(); return { modo: fondo, hora: ahora(), sale, pone, tiempo: clima ? cielo(clima.current.weather_code)[2] : 'parcial', luna: luna(new Date()) }; }, { fluida, quieto });
    } else if (id === 'portadas') {
      const mezcla = [...conTapa].sort((a, b) => semilla(a.id) - semilla(b.id)).slice(0, fluida ? 28 : 48);
      atras.replaceChildren(h('div', { className: 'e-mosaico' }, [...mezcla, ...mezcla].map((l) => h('img', { src: `/portadas/${l.portada}`, alt: '' }))));
    } else if (id === 'foto') atras.replaceChildren(h('img', { className: 'e-foto', src: localStorage.getItem('fondo-foto'), alt: '' }));
    else {
      atras.replaceChildren(); escena.inicio();
      if (!fluida && !quieto) { let k = 0; deriva = setInterval(() => escena.desplazar(Math.floor(k++ / 14) % 2 ? -.5 : .5, 0), 1600); }
    }
  }
  const selector = h('select', { 'aria-label': di('Fondo', 'Background'), onchange: (e) => usarFondo(e.target.value) }, disponibles.map(([id, es, en]) => h('option', { value: id }, di(es, en)))), otraFoto = h('button', { className: 'texto', onclick: () => archivo.click() }, di('Cambiar foto', 'Change photo'));

  /* ---------- Controles, reposo y salida ---------- */
  const pantalla = h('button', { className: 'texto', onclick: () => (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen().catch(() => {})) });
  const nombrarPantalla = () => { pantalla.textContent = document.fullscreenElement ? di('Salir de pantalla completa', 'Exit full screen') : di('Pantalla completa', 'Full screen'); };
  const vigilia = h('input', { type: 'checkbox', checked: localStorage.getItem('despierta') === 'si', onchange: (e) => { localStorage.setItem('despierta', e.target.checked ? 'si' : 'no'); desvelar(); } });
  async function desvelar() { await despierta?.release().catch(() => {}); despierta = null; if (abierto && vigilia.checked && document.visibilityState === 'visible') despierta = await navigator.wakeLock?.request('screen').catch(() => null); if (!abierto) despierta?.release().catch(() => {}); }
  const mover = () => { if (Date.now() - ultimoToque < 200) return; ultimoToque = Date.now(); el.classList.remove('reposo'); clearTimeout(espera); espera = setTimeout(() => { if (emisoras.hidden && !el.querySelector('input:focus, select:focus')) el.classList.add('reposo'); }, 12e3); };
  const teclas = (e) => {
    mover();
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && e.target.closest?.('select')) { e.stopImmediatePropagation(); return; } // cierra la lista
    if (e.key === 'Escape') { e.stopImmediatePropagation(); if (!emisoras.hidden) abrirEmisoras(false); else if (!document.fullscreenElement) cerrar(); return; }
    e.stopImmediatePropagation(); // el librero de atrás no debe reaccionar
    if (e.target.closest?.('input, select, button') || e.metaKey || e.ctrlKey) return;
    if (e.key === ' ') { e.preventDefault(); radio.alternar(); } else if (e.key === 'ArrowRight') radio.saltar(1); else if (e.key === 'ArrowLeft') radio.saltar(-1);
  };
  function cerrar() {
    if (!abierto) return;
    abierto = false;
    clearInterval(segundero); clearInterval(cadaRato); clearInterval(deriva); clearTimeout(espera); paisaje?.parar(); desvelar();
    radio.removeEventListener('cambio', pintarRadio); removeEventListener('keydown', teclas, true); document.removeEventListener('fullscreenchange', nombrarPantalla); document.removeEventListener('visibilitychange', desvelar);
    if (document.fullscreenElement) document.exitFullscreen();
    app.inert = false; document.body.classList.remove('estando'); el.remove(); escena?.pausar(false); alCerrar();
  }
  pie.append(h('div', { className: 'e-radio' }, boton, botonLista, h('div', { className: 'e-saltos' }, h('button', { className: 'icono texto', 'aria-label': di('Radio anterior', 'Previous station'), onclick: () => radio.saltar(-1) }, '‹'), h('button', { className: 'icono texto', 'aria-label': di('Radio siguiente', 'Next station'), onclick: () => radio.saltar(1) }, '›')),
    h('input', { type: 'range', min: '0', max: '1', step: '.02', value: String(radio.volumen), 'aria-label': di('Volumen', 'Volume'), oninput: (e) => radio.subir(Number(e.target.value)) })),
  h('div', { className: 'e-opciones' }, h('label', {}, h('span', {}, di('Fondo', 'Background')), selector), otraFoto, archivo, h('label', { className: 'n-check' }, vigilia, di('No apagar la pantalla', 'Keep screen on')), pantalla, h('button', { onclick: cerrar }, di('Volver a la biblioteca', 'Back to the library'))));
  const app = document.getElementById('app');
  app.inert = true; document.body.classList.add('estando'); document.body.append(el); conservarFoco(el);
  addEventListener('keydown', teclas, true); el.addEventListener('pointermove', mover); el.addEventListener('pointerdown', mover); document.addEventListener('fullscreenchange', nombrarPantalla); document.addEventListener('visibilitychange', desvelar); radio.addEventListener('cambio', pintarRadio);
  const segundero = setInterval(marcar, 1000), cadaRato = setInterval(leerClima, 30 * 60e3);
  marcar(); nombrarPantalla(); pintarRadio(); usarFondo(fondo); pintarTarjetas(); leerClima(); desvelar(); mover(); el.focus();
  return { cerrar };
}
