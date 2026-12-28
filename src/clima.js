import { espera, h, urlTapa } from './dom.js';
import { icono as dibujo } from './iconos.js';
import { temasDe } from './recomendar.js';
import { di, local } from './textos.js';

// Códigos WMO que usa Open-Meteo: [hasta, nombre, dibujo].
const CIELO = [[0, 'Despejado', 'sol'], [1, 'Casi despejado', 'sol'], [2, 'Parcialmente nublado', 'parcial'], [3, 'Nublado', 'nube'], [48, 'Niebla', 'niebla'], [57, 'Llovizna', 'lluvia'], [67, 'Lluvia', 'lluvia'], [77, 'Nieve', 'nieve'], [82, 'Chubascos', 'lluvia'], [86, 'Chubascos de nieve', 'nieve'], [99, 'Tormenta', 'tormenta']];
const INGLES = ['Clear', 'Mostly clear', 'Partly cloudy', 'Cloudy', 'Fog', 'Drizzle', 'Rain', 'Snow', 'Showers', 'Snow showers', 'Thunderstorm'];
export const cielo = (c) => { const i = CIELO.findIndex(([hasta]) => c <= hasta), [hasta, nombre, dibujo] = CIELO.at(i); return [hasta, di(nombre, INGLES.at(i)), dibujo]; };
/** Fase de la luna: 0 nueva, .5 llena. Aproximada, con error de unas horas. */
export const luna = (fecha) => { const x = ((+fecha - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1; return x < 0 ? x + 1 : x; };
const FASES = ['Luna nueva', 'Creciente', 'Cuarto creciente', 'Gibosa creciente', 'Luna llena', 'Gibosa menguante', 'Cuarto menguante', 'Menguante'];
const PHASES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
export const nombreLuna = (f) => di(FASES, PHASES)[Math.round(f * 8) % 8];
const uv = (x) => di(['bajo', 'moderado', 'alto', 'muy alto', 'extremo'], ['low', 'moderate', 'high', 'very high', 'extreme'])[x < 3 ? 0 : x < 6 ? 1 : x < 8 ? 2 : x < 11 ? 3 : 4];
const aqi = (x) => di(['bueno', 'regular', 'malo para grupos sensibles', 'malo', 'muy malo'], ['good', 'moderate', 'unhealthy for sensitive groups', 'unhealthy', 'very unhealthy'])[x <= 50 ? 0 : x <= 100 ? 1 : x <= 150 ? 2 : x <= 200 ? 3 : 4];
const rumbo = (g) => di(['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'], ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'])[Math.round(g / 45) % 8];
/** Qué tema de la biblioteca acompaña este tiempo, y por qué. */
export function animo({ codigo, dia, temp }) {
  const que = cielo(codigo)[2];
  if (que === 'tormenta') return ['cosmico', di('Con tormenta, el horror cósmico se lee solo.', 'With a storm outside, cosmic horror reads itself.')];
  if (que === 'lluvia') return ['gotico', di('La lluvia pide casas viejas y secretos.', 'Rain calls for old houses and secrets.')];
  if (que === 'niebla') return ['simbolo', di('La niebla va bien con lo que se insinúa.', 'Fog suits whatever is only hinted at.')];
  if (que === 'nieve') return ['culpa', di('Nieve afuera: hora de los rusos.', 'Snow outside: time for the Russians.')];
  if (!dia) return ['conciencia', di('Noche tranquila, buena para leer hacia adentro.', 'A quiet night, good for reading inwards.')];
  if (temp >= 28) return ['aventura', di('Con este calor, mejor el mar de otros.', 'In this heat, better someone else’s sea.')];
  if (que === 'nube') return ['amor', di('Cielo gris y té: buen rato para una historia de amor.', 'Grey sky and tea: a good time for a love story.')];
  return ['vivir', di('Día claro para ideas claras.', 'A clear day for clear ideas.')];
}
const NS = 'http://www.w3.org/2000/svg';
const S = (e, p, ...hs) => { const x = document.createElementNS(NS, e); for (const [k, v] of Object.entries(p)) x.setAttribute(k, v); x.append(...hs); return x; };
export function icono(que, dia = true, lado = 40) {
  const g = S('svg', { viewBox: '0 0 48 48', width: lado, height: lado, 'aria-hidden': 'true', class: 'c-icono' }), astro = (x, y, r) => (dia ? S('circle', { cx: x, cy: y, r, class: 'c-sol' }) : S('path', { d: `M${x + r * .5} ${y - r}a${r} ${r} 0 1 0 ${r * .55} ${r * 1.45}a${r * .8} ${r * .8} 0 0 1 ${-r * .55} ${-r * 1.45}z`, class: 'c-luna' }));
  const nube = () => S('path', { d: 'M14 34a8 8 0 0 1 .6-16A11 11 0 0 1 35.5 20.5A7 7 0 0 1 35 34z', class: 'c-nube' });
  if (que === 'sol') { g.append(astro(24, 24, 10)); if (dia) for (let i = 0; i < 8; i++) g.append(S('line', { x1: 24, y1: 6, x2: 24, y2: 10, transform: `rotate(${i * 45} 24 24)`, class: 'c-rayo' })); return g; }
  if (que === 'parcial') g.append(astro(32, 16, 8));
  g.append(nube());
  if (que === 'lluvia' || que === 'tormenta') for (const x of [18, 25, 32]) g.append(S('line', { x1: x, y1: 37, x2: x - 2, y2: 43, class: 'c-gota' }));
  if (que === 'tormenta') g.append(S('path', { d: 'M26 24l-6 9h5l-2 8 8-11h-5l3-6z', class: 'c-sol' }));
  if (que === 'nieve') for (const x of [17, 25, 33]) g.append(S('circle', { cx: x, cy: 40, r: 1.8, class: 'c-copo' }));
  if (que === 'niebla') for (const y of [38, 43]) g.append(S('line', { x1: 12, y1: y, x2: 36, y2: y, class: 'c-gota' }));
  return g;
}
const curvo = (ps) => ps.reduce((d, [x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = ps[i - 1], m = (a + x) / 2; return `${d}C${m} ${b} ${m} ${y} ${x} ${y}`; }, '');
const leerLugar = () => { try { return JSON.parse(localStorage.getItem('lugar')); } catch { return null; } };

export function panelClima({ api, libros, abrirLibro }) {
  const zona = h('div', { className: 'c-zona' });
  let lugar = leerLugar(), pedido = 0;
  const usar = (l) => { lugar = l; localStorage.setItem('lugar', JSON.stringify(l)); cargar(); };

  function elegir(aviso) {
    pedido++;
    const lista = h('div', { className: 'c-lugares', role: 'status' }), campo = h('input', { type: 'search', placeholder: di('Escribe tu ciudad', 'Type your city'), 'aria-label': di('Ciudad', 'City'), autocomplete: 'off' });
    const buscar = async (e) => { e.preventDefault(); if (campo.value.trim().length < 2) return; lista.replaceChildren(espera(di('Buscando…', 'Searching…'), true)); const r = await api.buscarLugar(campo.value.trim()); lista.replaceChildren(...(r?.error ? [di('No se pudo buscar. Revisa tu conexión.', 'The search failed. Check your connection.')] : r.length ? r.map((l) => h('button', { onclick: () => usar(l) }, h('b', {}, l.nombre), h('span', {}, [l.region, l.pais].filter(Boolean).join(', ')))) : [di('No encontré esa ciudad. Prueba con el nombre completo.', 'City not found. Try its full name.')])); };
    zona.replaceChildren(h('div', { className: 'c-elegir' }, dibujo('clima'), h('h3', {}, di('¿Desde dónde lees?', 'Where do you read from?')), aviso ? h('p', { className: 'error' }, aviso) : '',
      h('form', { onsubmit: buscar }, campo, h('button', { className: 'primario', type: 'submit' }, di('Buscar', 'Search'))), lista,
      h('p', {}, di('O deja que la app lo estime según tu conexión a internet.', 'Or let the app estimate it from your internet connection.')),
      h('button', { onclick: async (e) => { e.target.disabled = true; lista.replaceChildren(espera(di('Estimando…', 'Estimating…'), true)); const r = await api.lugarPorConexion(); if (r?.error) { e.target.disabled = false; lista.replaceChildren(di('No se pudo estimar. Busca tu ciudad por nombre.', 'It could not be estimated. Search your city by name.')); } else usar(r); } }, di('Usar mi ubicación aproximada', 'Use my approximate location')),
      h('p', { className: 'nota' }, di('La estimación la hace ipwho.is a partir de tu dirección de internet: suele acertar en la ciudad, no en la calle. El clima se pide a Open-Meteo con coordenadas redondeadas a 1 km. Tu lugar queda guardado solo en este computador.', 'ipwho.is makes the estimate from your internet address: it usually gets the city right, not the street. The weather comes from Open-Meteo with coordinates rounded to 1 km. Your place is stored only on this computer.')),
      lugar ? h('button', { className: 'texto', onclick: cargar }, di('Volver al clima', 'Back to the weather')) : ''));
    campo.focus();
  }

  async function cargar() {
    const yo = ++pedido;
    zona.replaceChildren(espera(di(`Mirando el cielo de ${lugar.nombre}…`, `Looking at the sky over ${lugar.nombre}…`)));
    const c = await api.clima(lugar);
    if (yo !== pedido) return;
    if (c?.error) { zona.replaceChildren(h('div', { className: 'n-espera' }, h('p', {}, di('No se pudo leer el clima. Revisa tu conexión.', 'The weather could not be loaded. Check your connection.')), h('button', { onclick: cargar }, di('Intentar de nuevo', 'Try again')))); return; }
    pintar(c);
  }

  function pintar(c) {
    const a = c.current, [, nombre, dibujo] = cielo(a.weather_code), d = c.daily, desde = Math.max(0, c.hourly.time.findIndex((x) => x.slice(0, 13) === a.time.slice(0, 13))), horas = c.hourly.time.slice(desde, desde + 25).map((x, i) => ({ hora: x.slice(11, 16), temp: c.hourly.temperature_2m[desde + i], lluvia: c.hourly.precipitation_probability[desde + i] ?? 0 }));
    const g = (x) => `${Math.round(x)}°`, fase = luna(new Date()), [tema, porque] = animo({ codigo: a.weather_code, dia: a.is_day === 1, temp: a.temperature_2m });
    const ts = horas.map((x) => x.temp), min = Math.min(...ts), max = Math.max(...ts), W = 960, x = (i) => 20 + i / (horas.length - 1) * (W - 40), y = (v) => 96 - (v - min) / Math.max(1, max - min) * 62, ps = horas.map((o, i) => [x(i), y(o.temp)]);
    const llueve = horas.some((o) => o.lluvia > 0), cursor = S('g', { class: 'c-cursor', visibility: 'hidden' }), dato = h('p', { className: 'nota', 'aria-live': 'off' }, di('Pasa el cursor para ver cada hora.', 'Hover to see each hour.'));
    const grafico = S('svg', { viewBox: `0 0 ${W} ${llueve ? 196 : 140}`, class: 'c-grafico', role: 'img', 'aria-label': di(`Próximas 24 horas: entre ${g(min)} y ${g(max)}, lluvia hasta ${Math.max(...horas.map((o) => o.lluvia))}%`, `Next 24 hours: ${g(min)} to ${g(max)}, rain up to ${Math.max(...horas.map((o) => o.lluvia))}%`) },
      S('path', { d: `${curvo(ps)}L${x(horas.length - 1)} 112L${x(0)} 112Z`, class: 'c-area' }), S('path', { d: curvo(ps), class: 'c-linea' }),
      ...horas.flatMap((o, i) => [...(llueve ? [S('rect', { x: x(i) - 11, y: 168 - o.lluvia * .38, width: 22, height: Math.max(1, o.lluvia * .38), rx: 3, class: 'c-barra' })] : []), ...(i % 3 ? [] : [S('text', { x: x(i), y: y(o.temp) - 10 }, g(o.temp)), S('text', { x: x(i), y: llueve ? 188 : 132, class: 'suave' }, o.hora)])]), cursor);
    grafico.addEventListener('pointermove', (e) => { const b = grafico.getBoundingClientRect(), i = Math.min(horas.length - 1, Math.max(0, Math.round(((e.clientX - b.left) / b.width * W - 20) / (W - 40) * (horas.length - 1)))), o = horas[i]; cursor.setAttribute('visibility', 'visible'); cursor.replaceChildren(S('line', { x1: x(i), x2: x(i), y1: 14, y2: llueve ? 168 : 112 }), S('circle', { cx: x(i), cy: y(o.temp), r: 5 })); dato.textContent = di(`${o.hora}: ${g(o.temp)}, ${o.lluvia}% de probabilidad de lluvia`, `${o.hora}: ${g(o.temp)}, ${o.lluvia}% chance of rain`); });
    grafico.addEventListener('pointerleave', () => cursor.setAttribute('visibility', 'hidden'));
    const lo = Math.min(...d.temperature_2m_min), hi = Math.max(...d.temperature_2m_max), pos = (v) => (v - lo) / Math.max(1, hi - lo) * 100;
    const delTema = { libros: libros.filter((l) => temasDe(l).slice(0, 2).some((x) => x.id === tema)) }, hoy = Math.floor(Date.now() / 864e5), sugeridos = [0, 1, 2].map((i) => delTema.libros[(hoy + i * 5) % (delTema.libros.length || 1)]).filter((l, i, v) => l && v.indexOf(l) === i);
    const horaLocal = new Date().toLocaleTimeString(local(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: c.timezone }), dur = (new Date(d.sunset[0]) - new Date(d.sunrise[0])) / 6e4;
    const coord = (v, p, n) => `${Math.abs(v).toFixed(2)}° ${v < 0 ? n : p}`;
    zona.replaceChildren(
      h('header', { className: 'c-ahora' }, icono(dibujo, a.is_day === 1, 124), h('div', {}, h('p', { className: 'c-lugar' }, [lugar.nombre, !lugar.region.includes(lugar.nombre) && lugar.region, lugar.pais].filter((v, i, xs) => v && xs.indexOf(v) === i).join(', '), lugar.aproximado ? di(' (aproximado)', ' (approximate)') : ''), h('strong', {}, g(a.temperature_2m)), h('p', {}, di(`${nombre}. Se siente como ${g(a.apparent_temperature)}; hoy entre ${g(d.temperature_2m_min[0])} y ${g(d.temperature_2m_max[0])}.`, `${nombre}. Feels like ${g(a.apparent_temperature)}; today ${g(d.temperature_2m_min[0])} to ${g(d.temperature_2m_max[0])}.`))),
        sugeridos.length > 0 && h('div', { className: 'c-leer' }, h('h4', {}, di('Para leer con este tiempo', 'To read in this weather')), h('p', {}, porque), h('div', { className: 'd-tapas' }, sugeridos.map((l) => h('button', { className: 'd-tapa', title: l.titulo, 'aria-label': l.titulo, onclick: () => abrirLibro(l.id) }, l.portada ? h('img', { src: urlTapa(l.portada, 220), alt: '' }) : h('span', {}, l.titulo)))))),
      h('section', {}, h('h3', {}, di('Próximas 24 horas', 'Next 24 hours')), h('p', { className: 'd-leyenda' }, h('span', {}, h('i', { className: 'c-l1' }), di('Temperatura', 'Temperature')), llueve ? h('span', {}, h('i', { className: 'c-l2' }), di('Probabilidad de lluvia', 'Chance of rain')) : h('span', {}, di('Sin lluvia prevista', 'No rain expected'))), grafico, dato),
      h('div', { className: 'd-dos' },
        h('section', {}, h('h3', {}, di('La semana', 'The week')), h('div', { className: 'c-semana' }, d.time.map((f, i) => h('div', {}, h('b', {}, i ? new Date(`${f}T12:00`).toLocaleDateString(local(), { weekday: 'long' }) : di('hoy', 'today')), icono(cielo(d.weather_code[i])[2], true, 30), h('span', { className: 'c-prob' }, `${d.precipitation_probability_max[i] ?? 0}%`), h('span', {}, g(d.temperature_2m_min[i])), h('div', { className: 'c-rango' }, h('i', { style: { left: `${pos(d.temperature_2m_min[i])}%`, right: `${100 - pos(d.temperature_2m_max[i])}%` } })), h('span', {}, g(d.temperature_2m_max[i])))))),
        h('section', {}, h('h3', {}, di('Tu lugar ahora', 'Your place now')), h('table', {}, h('tbody', {}, [
          [di('Hora local', 'Local time'), `${horaLocal} (${c.timezone.replace(/_/g, ' ')})`], [di('Coordenadas', 'Coordinates'), `${coord(lugar.lat, 'N', 'S')}, ${coord(lugar.lon, 'E', di('O', 'W'))}`], [di('Altitud', 'Elevation'), `${Math.round(c.elevation)} m`],
          [di('Sol', 'Sun'), di(`sale ${d.sunrise[0].slice(11)}, se pone ${d.sunset[0].slice(11)} (${Math.floor(dur / 60)} h ${Math.round(dur % 60)} min)`, `rises ${d.sunrise[0].slice(11)}, sets ${d.sunset[0].slice(11)} (${Math.floor(dur / 60)} h ${Math.round(dur % 60)} min)`)], [di('Luna', 'Moon'), di(`${nombreLuna(fase)}, ${Math.round((1 - Math.cos(2 * Math.PI * fase)) * 50)}% iluminada`, `${nombreLuna(fase)}, ${Math.round((1 - Math.cos(2 * Math.PI * fase)) * 50)}% lit`)],
          [di('Viento', 'Wind'), di(`${Math.round(a.wind_speed_10m)} km/h desde el ${rumbo(a.wind_direction_10m)}`, `${Math.round(a.wind_speed_10m)} km/h from the ${rumbo(a.wind_direction_10m)}`)], [di('Humedad', 'Humidity'), `${a.relative_humidity_2m}%`], [di('Presión', 'Pressure'), `${Math.round(a.surface_pressure)} hPa`], [di('Índice UV máximo', 'Peak UV index'), `${Math.round(d.uv_index_max[0])}, ${uv(d.uv_index_max[0])}`],
          c.aire?.us_aqi != null && [di('Calidad del aire', 'Air quality'), `${Math.round(c.aire.us_aqi)}, ${aqi(c.aire.us_aqi)} (PM2,5: ${Math.round(c.aire.pm2_5)} µg/m³)`]].filter(Boolean).map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', { className: 'monto' }, v))))))),
      h('footer', { className: 'n-pie' }, h('p', { className: 'nota' }, di('Datos de Open-Meteo. La calidad del aire usa la escala de Estados Unidos y es un modelo, no una estación cercana.', 'Data from Open-Meteo. Air quality uses the US scale and comes from a model, not a nearby station.')), h('button', { onclick: () => elegir() }, di('Cambiar de lugar', 'Change place')), h('button', { onclick: cargar }, di('Actualizar', 'Refresh'))));
  }
  if (lugar) cargar(); else elegir();
  return zona;
}
