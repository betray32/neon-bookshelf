// Lo que sale a internet pasa por aquí: noticias (RSS), clima, y las búsquedas de libros y radios que la persona escribe.
// La única otra conexión es la señal de la radio, que suena directo desde la emisora.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { app, net } from 'electron';
import { leerISBN } from '../src/catalogos.js';
import { autorLegible, claveEditorial, contarEditoriales, editorialConocida, entreVistas, unir } from '../src/ediciones.js';
import { FUENTES } from '../src/fuentes.js';
import { leerFeed } from '../src/rss.js';

const FRESCO = 30 * 60e3, enlaces = new Set(), imagenes = new Map();
const pedir = async (url, tope, espera = 12e3) => {
  const r = await net.fetch(url, { signal: AbortSignal.timeout(espera), credentials: 'omit', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; lector RSS)' } });
  if (!r.ok || !(r.url || url).startsWith('https:')) throw new Error(`${r.status}`);
  const partes = []; let largo = 0;
  for await (const p of r.body) { largo += p.length; if (largo > tope) throw new Error('muy grande'); partes.push(p); }
  return { cuerpo: Buffer.concat(partes), tipo: r.headers.get('content-type') ?? '' };
};
const json = async (url, espera) => JSON.parse((await pedir(url, 1e6, espera)).cuerpo.toString('utf8'));

/* ---------- Noticias ---------- */
let guardadas = null, enCurso = null;
const archivo = () => join(app.getPath('userData'), 'noticias.json');
const registrar = (d) => { for (const n of d.noticias) { enlaces.add(n.enlace); if (n.foto) imagenes.set(n.foto, n.imagen); } return d; };
export const esNoticia = (url) => enlaces.has(url);

export async function noticias(forzar = false) {
  if (!guardadas) try { guardadas = registrar(JSON.parse(await readFile(archivo(), 'utf8'))); } catch { /* primera vez */ }
  if (guardadas && !forzar && Date.now() - guardadas.hora < FRESCO) return guardadas;
  return enCurso ??= traer().finally(() => { enCurso = null; });
}
async function traer() {
  const estados = {}, previas = Map.groupBy(guardadas?.noticias ?? [], (n) => n.fuente);
  const listas = await Promise.all(FUENTES.map(async (f) => {
    try {
      const { cuerpo } = await pedir(f.url, 3e6), codificacion = cuerpo.subarray(0, 200).toString('latin1').match(/encoding=["']([\w-]+)/i)?.[1] ?? 'utf-8';
      const ns = leerFeed(new TextDecoder(codificacion).decode(cuerpo)).map((n) => ({ ...n, fuente: f.id, foto: n.imagen && createHash('sha1').update(n.imagen).digest('hex') }));
      if (!ns.length) throw new Error('vacío');
      estados[f.id] = true;
      return ns;
    } catch { estados[f.id] = false; return previas.get(f.id) ?? []; } // conserva lo último que se leyó
  }));
  const alguna = Object.values(estados).some(Boolean);
  const d = registrar({ hora: alguna ? Date.now() : guardadas?.hora ?? 0, estados, noticias: listas.flat(), sinRed: !alguna });
  if (alguna) { guardadas = d; await writeFile(archivo(), JSON.stringify(d)).catch(() => {}); }
  return d;
}
/** Solo sirve imágenes que vinieron en una noticia ya leída. */
export async function foto(id) {
  const url = imagenes.get(id);
  if (!url) return null;
  const { cuerpo, tipo } = await pedir(url, 6e6);
  return /^image\/(jpeg|png|webp|gif|avif)/.test(tipo) ? { cuerpo, tipo } : null;
}

/* ---------- Clima ---------- */
const grado = (n) => { const x = Number(n); if (!Number.isFinite(x) || Math.abs(x) > 180) throw new Error('coordenada'); return x.toFixed(2); }; // ~1 km: basta para el clima
export async function buscarLugar(q) {
  const r = await json(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=es&name=${encodeURIComponent(String(q).slice(0, 80))}`);
  return (r.results ?? []).map((x) => ({ nombre: x.name, region: x.admin1 ?? '', pais: x.country ?? '', lat: x.latitude, lon: x.longitude }));
}
/** Aproximada: la estima un servicio a partir de la conexión. Solo se consulta si la persona lo pide. */
export async function lugarPorConexion() {
  const r = await json('https://ipwho.is/?fields=success,city,region,country,latitude,longitude');
  if (!r.success) throw new Error('sin lugar');
  return { nombre: r.city, region: r.region, pais: r.country, lat: r.latitude, lon: r.longitude, aproximado: true };
}
export async function clima({ lat, lon }) {
  const p = `latitude=${grado(lat)}&longitude=${grado(lon)}&timezone=auto`;
  const [c, aire] = await Promise.all([
    json(`https://api.open-meteo.com/v1/forecast?${p}&forecast_days=7&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,cloud_cover&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max`),
    json(`https://air-quality-api.open-meteo.com/v1/air-quality?${p}&current=pm2_5,pm10,us_aqi`).catch(() => null),
  ]);
  return { ...c, aire: aire?.current ?? null, hora: Date.now() };
}

/* ---------- Libros: Open Library, catálogo abierto y sin cuenta ---------- */
const primero = (x) => (Array.isArray(x) ? x[0] : x) ?? '', PAGINA = 12;
async function enOpenLibrary(q, isbn, desde) {
  if (isbn) {
    const x = (await json(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&jscmd=data&format=json`))[`ISBN:${isbn}`];
    if (!x) return { libros: [], total: 0 };
    return { total: 1, libros: [{ titulo: x.title, autor: (x.authors ?? []).map((a) => a.name).slice(0, 2).join(' y '), editorial: editorialConocida(primero(x.publishers)?.name), anio: String(x.publish_date ?? '').match(/\d{4}/)?.[0] ?? '', isbn, tapa: x.cover?.medium?.match(/\/id\/(\d+)-/)?.[1] ?? '' }] };
  }
  const campos = 'key,title,author_name,author_alternative_name,cover_i,editions,editions.key,editions.title,editions.publisher,editions.isbn,editions.cover_i,editions.publish_date';
  const { docs = [], numFound = 0 } = await json(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=${PAGINA}&offset=${desde}&lang=${app.getLocale().slice(0, 2)}&fields=${campos}`, 25e3);
  const libros = docs.map((d) => { const e = primero(d.editions?.docs) || {}; return { titulo: e.title ?? d.title, autor: autorLegible(d.author_name, d.author_alternative_name), editorial: editorialConocida(primero(e.publisher)), anio: String(primero(e.publish_date)).match(/\d{4}/)?.[0] ?? '', isbn: (e.isbn ?? []).map(leerISBN).find((x) => x.length === 13) ?? '', tapa: String(e.cover_i ?? d.cover_i ?? '') }; }).filter((x) => x.titulo);
  return { libros, total: numFound };
}
// Lo encontrado se guarda en este computador, para buscarlo también sin conexión.
const VISTAS = 5000, archivoVistas = () => join(app.getPath('userData'), 'ediciones.json');
let vistas = null, escribiendo = Promise.resolve();
const leerVistas = async () => { vistas ??= await readFile(archivoVistas(), 'utf8').then(JSON.parse).then((x) => (Array.isArray(x) ? x : [])).catch(() => []); return vistas; };
async function recordar(libros) {
  if (!libros.length) return;
  vistas = unir(libros, await leerVistas()).slice(0, VISTAS);
  escribiendo = escribiendo.then(() => writeFile(archivoVistas(), JSON.stringify(vistas))).catch(console.error);
}
/** Sin conexión devuelve lo ya encontrado antes. Las editoriales salen de los propios resultados. */
export async function buscarLibros(consulta, { desde = 0, editoriales = [] } = {}) {
  const q = String(consulta).trim().slice(0, 120), isbn = leerISBN(q), inicio = Math.min(2000, Math.max(0, Math.trunc(Number(desde)) || 0));
  const filtro = new Set((Array.isArray(editoriales) ? editoriales : []).slice(0, 12).map((e) => claveEditorial(String(e).slice(0, 120))));
  const r = await enOpenLibrary(q, isbn, inicio).catch((e) => { console.error(e); return null; });
  if (!r) { const libros = inicio ? [] : entreVistas(await leerVistas(), q); return { libros, total: libros.length, sigue: null, editoriales: [], sinRed: true }; }
  const libros = unir(r.libros);
  await recordar(libros);
  const sigue = !isbn && inicio + PAGINA < Math.min(r.total, 2000) ? inicio + PAGINA : null, elegidos = filtro.size ? libros.filter((x) => filtro.has(claveEditorial(x.editorial))) : libros;
  return { libros: elegidos, total: filtro.size ? elegidos.length : r.total, sigue, editoriales: contarEditoriales(libros) };
}
export async function tapa(id) {
  if (!/^\d{1,12}$/.test(id)) return null;
  const { cuerpo, tipo } = await pedir(`https://covers.openlibrary.org/b/id/${id}-L.jpg?default=false`, 4e6);
  return /^image\/(jpeg|png|webp)/.test(tipo) ? { cuerpo, tipo } : null;
}

/* ---------- Radios: directorio abierto radio-browser.info ---------- */
export async function buscarRadios(consulta) {
  const q = encodeURIComponent(String(consulta).trim().slice(0, 60)), base = 'https://de1.api.radio-browser.info/json/stations/search?hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=25';
  const [deChile, resto] = await Promise.all([json(`${base}&countrycode=CL&name=${q}`), json(`${base}&name=${q}`).catch(() => [])]), vistas = new Set();
  return [...deChile, ...resto].map((x) => ({ nombre: String(x.name).trim().slice(0, 60), url: x.url_resolved || x.url, hls: x.hls, detalle: [x.countrycode, String(x.tags ?? '').split(',').filter(Boolean).slice(0, 2).join(', ')].filter(Boolean).join(' · ').slice(0, 60) }))
    .filter((x) => x.nombre && /^https:\/\//.test(x.url) && !x.hls && !vistas.has(x.url) && vistas.add(x.url)).slice(0, 12).map(({ nombre, url, detalle }) => ({ nombre, url, detalle }));
}
