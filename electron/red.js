// Todo lo que sale a internet pasa por aquí: noticias (RSS) y clima. No se envía nada de la biblioteca.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { app, net } from 'electron';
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
const json = async (url) => JSON.parse((await pedir(url, 1e6)).cuerpo.toString('utf8'));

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
