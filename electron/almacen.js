import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { limpiarInventario } from '../src/inventario.js';

const huella = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);

export async function leer(ruta) {
  let crudo;
  try {
    crudo = await readFile(ruta, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return { libros: [], version: 'vacio' };
    throw e;
  }
  const datos = JSON.parse(crudo.replace(/^\ufeff/, ''));
  if (!Array.isArray(datos?.libros)) throw new Error('El archivo no es un inventario');
  return { ...limpiarInventario(datos), version: huella(crudo) };
}

/** Devuelve null si el archivo cambió desde `version`, para no pisar esos cambios. */
export async function guardar(ruta, libros, version) {
  const actual = await leer(ruta);
  if (actual.version !== version) return null;
  // Lo demás del archivo, de una versión más nueva, se deja como está.
  const { libros: _, ...resto } = version === 'vacio' ? {} : JSON.parse((await readFile(ruta, 'utf8')).replace(/^\ufeff/, ''));
  const crudo = JSON.stringify({ ...limpiarInventario({ libros }), ...resto }, null, 2) + '\n';
  await mkdir(dirname(ruta), { recursive: true });
  if (version !== 'vacio') await copyFile(ruta, ruta.replace(/\.json$/, '.anterior.json'));
  await writeFile(`${ruta}.tmp`, crudo);
  await rename(`${ruta}.tmp`, ruta);
  return leer(ruta);
}
