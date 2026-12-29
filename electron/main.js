import { readFileSync, watch } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { access, copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BrowserWindow, Menu, app, dialog, ipcMain, nativeImage, net, protocol, session, shell, systemPreferences } from 'electron';
import { esBusqueda } from '../src/catalogos.js';
import { esPortada } from '../src/inventario.js';
import { guardar, leer } from './almacen.js';
import { buscarLibros, buscarLugar, buscarRadios, clima, esNoticia, foto, lugarPorConexion, noticias, tapa } from './red.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(RAIZ, 'dist');
const ORIGEN = 'app://biblioteca';
const ARCHIVO = 'inventario.json', PORTADAS = 'portadas';

// Permite probar sin tocar los datos reales.
if (process.env.BIBLIOTECA_PRUEBA) app.setPath('userData', join(process.env.BIBLIOTECA_PRUEBA, 'config'));
app.commandLine.appendSwitch('force_high_performance_gpu');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// Valores propios de esta edición (package.json); sin ellos se usan los del sistema.
const { biblioteca: propios = {} } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'));
if (propios.idioma) app.commandLine.appendSwitch('lang', [propios.idioma, propios.region].filter(Boolean).join('-'));

let ventana, carpeta, vigia;
const existe = (r) => access(r).then(() => true, () => false);
const rutaConfig = () => join(app.getPath('userData'), 'config.json');
const ruta = () => join(carpeta, ARCHIVO);

// Una portada de 1.800 px reducida de golpe por la ventana queda con dientes de sierra. Aquí se achica suave y se recuerda mientras la app está abierta.
const ANCHOS = new Set([220, 420]), miniaturas = new Map();
async function miniatura(ruta, ancho) {
  const clave = `${ancho} ${ruta}`;
  if (miniaturas.has(clave)) return miniaturas.get(clave);
  const original = await readFile(ruta), img = nativeImage.createFromBuffer(original);
  const chica = img.isEmpty() || img.getSize().width <= ancho ? original : img.resize({ width: ancho, quality: 'best' }).toJPEG(90);
  miniaturas.set(clave, chica);
  return chica;
}

/** Lleva las portadas a otra carpeta sin reemplazar las que ya estén ahí. */
async function copiarPortadas(desde, hasta) {
  if (await existe(join(desde, PORTADAS))) await cp(join(desde, PORTADAS), join(hasta, PORTADAS), { recursive: true, force: false });
}

async function prepararDatos() {
  let elegida;
  try { elegida = JSON.parse(await readFile(rutaConfig(), 'utf8')).carpeta; } catch { /* primera vez */ }
  const predeterminada = process.env.BIBLIOTECA_PRUEBA ? join(process.env.BIBLIOTECA_PRUEBA, 'datos') : join(app.getPath('documents'), app.getName());
  carpeta = elegida ?? predeterminada;
  // Si la carpeta elegida no está disponible (nube sin montar), no se siembra nada: se mostraría un inventario viejo.
  if (!elegida && !await existe(ruta())) {
    await mkdir(carpeta, { recursive: true });
    await copiarPortadas(join(RAIZ, 'semilla'), carpeta);
    await copyFile(join(RAIZ, 'semilla', ARCHIVO), ruta());
  }
  vigilar();
}

function vigilar() {
  vigia?.close();
  let espera;
  try {
    vigia = watch(carpeta, (_, nombre) => {
      if (nombre && nombre !== ARCHIVO) return;
      clearTimeout(espera);
      espera = setTimeout(() => ventana?.webContents.send('inventario:cambio'), 250);
    });
    vigia.on('error', () => {});
  } catch { /* sin aviso automático; se relee al volver a la ventana */ }
}

function responder(canal, fn) {
  ipcMain.handle(canal, async (evento, ...args) => {
    if (!evento.senderFrame?.url.startsWith(`${ORIGEN}/`)) return { error: 'archivo' };
    try {
      return await fn(...args);
    } catch (e) {
      console.error(e);
      return { error: 'archivo' };
    }
  });
}

responder('inventario:leer', async () => {
  if (!await existe(carpeta)) return { error: 'sinCarpeta' };
  return leer(ruta());
});
// Una escritura a la vez: así la comprobación de versión siempre es válida.
let cola = Promise.resolve();
responder('inventario:guardar', (libros, version) => {
  const turno = cola.then(async () => await guardar(ruta(), libros, version) ?? { error: 'conflicto' });
  cola = turno.catch(() => {});
  return turno;
});
responder('portada:guardar', async (bytes) => {
  const jpg = Buffer.from(bytes);
  if (jpg.length > 3e6 || jpg.readUInt16BE(0) !== 0xffd8) return { error: 'malaPortada' };
  const nombre = `${randomUUID()}.jpg`;
  await mkdir(join(carpeta, PORTADAS), { recursive: true });
  await writeFile(join(carpeta, PORTADAS, nombre), jpg);
  return { nombre };
});
// Solo buscadores conocidos o noticias ya leídas, y siempre en el navegador del sistema.
responder('enlace:abrir', async (url) => { if (!esNoticia(url) && !esBusqueda(url)) return { error: 'enlace' }; await shell.openExternal(url); return {}; });
responder('noticias:leer', (forzar) => noticias(forzar === true));
responder('clima:leer', clima);
responder('clima:buscar', buscarLugar);
responder('clima:conexion', lugarPorConexion);
responder('libros:buscar', buscarLibros);
responder('radios:buscar', buscarRadios);
// La cámara solo se pide al tocar «Leer código»; la imagen no sale del computador.
responder('camara:permitir', async () => ({ si: process.platform !== 'darwin' || await systemPreferences.askForMediaAccess('camera') }));
// Cortar, copiar y pegar desde el menú del botón derecho, sobre el campo que tiene el foco.
responder('texto:editar', async (accion) => { if (['cut', 'copy', 'paste', 'selectAll'].includes(accion)) ventana?.webContents[accion](); return {}; });
responder('carpeta:actual', async () => ({ carpeta }));
responder('carpeta:abrir', async () => ({ error: await shell.openPath(carpeta) ? 'archivo' : undefined }));
responder('carpeta:elegir', async () => {
  const { canceled, filePaths: [nueva] } = await dialog.showOpenDialog(ventana, { defaultPath: carpeta, properties: ['openDirectory', 'createDirectory'] });
  if (canceled || !nueva || nueva === carpeta) return { cancelado: true };
  const destino = join(nueva, ARCHIVO);
  if (await existe(destino)) await leer(destino); // valida antes de cambiar
  else {
    await copiarPortadas(carpeta, nueva);
    await copyFile(ruta(), destino);
  }
  await mkdir(dirname(rutaConfig()), { recursive: true });
  await writeFile(rutaConfig(), JSON.stringify({ carpeta: nueva }));
  carpeta = nueva;
  vigilar();
  return { carpeta };
});

let saliendo = false;
app.on('before-quit', () => { saliendo = true; });
function abrirVentana() {
  ventana = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 620, show: false,
    backgroundColor: '#020617', autoHideMenuBar: true, icon: join(RAIZ, 'recursos', 'icon.png'),
    webPreferences: { preload: join(RAIZ, 'electron', 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, additionalArguments: [`--region=${propios.region ?? app.getLocaleCountryCode()}`] },
  });
  ventana.once('ready-to-show', () => { if (!process.env.BIBLIOTECA_PRUEBA) ventana.maximize(); ventana.show(); });
  // Antes de cerrar, la app guarda lo que se estaba escribiendo. Si no contesta en 2 segundos, se cierra igual.
  const esta = ventana;
  let lista = false, esperando = null;
  const oir = (canal, fn) => { const f = (e, ...a) => { if (e.sender === esta.webContents) fn(...a); }; ipcMain.on(canal, f); esta.once('closed', () => ipcMain.off(canal, f)); };
  const cerrar = async () => { clearTimeout(esperando); await Promise.race([cola, new Promise((r) => { setTimeout(r, 2000); })]); lista = true; if (saliendo) app.quit(); else if (!esta.isDestroyed()) esta.close(); };
  oir('app:pregunta', () => clearTimeout(esperando));
  oir('app:cerrada', (si) => { clearTimeout(esperando); esperando = null; if (si) cerrar(); else saliendo = false; });
  esta.on('close', (e) => { if (lista || esta.webContents.isCrashed()) return; e.preventDefault(); if (esperando) return; esperando = setTimeout(cerrar, 2000); esta.webContents.send('app:cerrar'); });
  ventana.on('closed', () => { ventana = null; });
  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ventana.webContents.on('will-navigate', (e) => e.preventDefault());
  ventana.loadURL(`${ORIGEN}/index.html`);
}

if (!process.env.BIBLIOTECA_PRUEBA && !app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (ventana) { if (ventana.isMinimized()) ventana.restore(); ventana.focus(); } });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.whenReady().then(async () => {
    if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
    protocol.handle('app', (pedido) => {
      const camino = decodeURIComponent(new URL(pedido.url).pathname), portada = camino.startsWith(`/${PORTADAS}/`) && camino.slice(PORTADAS.length + 2);
      if (portada) {
        if (!esPortada(portada)) return new Response('', { status: 404 });
        const ancho = Number(new URL(pedido.url).searchParams.get('ancho')), ruta = join(carpeta, PORTADAS, portada);
        return (ANCHOS.has(ancho) ? miniatura(ruta, ancho) : readFile(ruta)).then((b) => new Response(b, { headers: { 'Content-Type': 'image/jpeg' } }), () => new Response('', { status: 404 }));
      }
      const remota = [['/noticia/', foto], ['/tapa/', tapa]].find(([p]) => camino.startsWith(p));
      if (remota) return remota[1](camino.slice(remota[0].length)).then((f) => (f ? new Response(f.cuerpo, { headers: { 'Content-Type': f.tipo, 'Cache-Control': 'max-age=86400' } }) : new Response('', { status: 404 })), () => new Response('', { status: 404 }));
      const archivo = normalize(join(DIST, camino));
      if (!archivo.startsWith(DIST + sep)) return new Response('', { status: 404 });
      return net.fetch(pathToFileURL(archivo).href);
    });
    // Nada más que lo que la app usa: video para leer códigos, pantalla completa y mantener la pantalla encendida.
    const permitido = (permiso, origen, tipos) => String(origen).startsWith(ORIGEN) && (permiso === 'media' ? !(tipos ?? []).includes('audio') : ['fullscreen', 'screen-wake-lock'].includes(permiso));
    session.defaultSession.setPermissionRequestHandler((_, permiso, listo, d) => listo(permitido(permiso, d.requestingUrl, d.mediaTypes)));
    session.defaultSession.setPermissionCheckHandler((_, permiso, origen, d) => permitido(permiso, origen, [d.mediaType]));
    await prepararDatos();
    abrirVentana();
    app.on('activate', () => { if (!ventana) abrirVentana(); });
  }).catch((e) => { dialog.showErrorBox(app.getName(), String(e?.message ?? e)); app.quit(); });
}
