import { readFileSync, watch } from 'node:fs';
import { access, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BrowserWindow, Menu, app, dialog, ipcMain, net, protocol, shell } from 'electron';
import { guardar, leer } from './almacen.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(RAIZ, 'dist');
const ORIGEN = 'app://biblioteca';
const ARCHIVO = 'inventario.json';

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

async function prepararDatos() {
  let elegida;
  try { elegida = JSON.parse(await readFile(rutaConfig(), 'utf8')).carpeta; } catch { /* primera vez */ }
  const predeterminada = process.env.BIBLIOTECA_PRUEBA ? join(process.env.BIBLIOTECA_PRUEBA, 'datos') : join(app.getPath('documents'), app.getName());
  carpeta = elegida ?? predeterminada;
  // Si la carpeta elegida no está disponible (nube sin montar), no se siembra nada: se mostraría un inventario viejo.
  if (!elegida && !await existe(ruta())) {
    await mkdir(carpeta, { recursive: true });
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
responder('carpeta:actual', async () => ({ carpeta }));
responder('carpeta:abrir', async () => ({ error: await shell.openPath(carpeta) ? 'archivo' : undefined }));
responder('carpeta:elegir', async () => {
  const { canceled, filePaths: [nueva] } = await dialog.showOpenDialog(ventana, { defaultPath: carpeta, properties: ['openDirectory', 'createDirectory'] });
  if (canceled || !nueva || nueva === carpeta) return { cancelado: true };
  const destino = join(nueva, ARCHIVO);
  if (await existe(destino)) await leer(destino); // valida antes de cambiar
  else await copyFile(ruta(), destino);
  await mkdir(dirname(rutaConfig()), { recursive: true });
  await writeFile(rutaConfig(), JSON.stringify({ carpeta: nueva }));
  carpeta = nueva;
  vigilar();
  return { carpeta };
});

function abrirVentana() {
  ventana = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 620, show: false,
    backgroundColor: '#020617', autoHideMenuBar: true, icon: join(RAIZ, 'recursos', 'icon.png'),
    webPreferences: { preload: join(RAIZ, 'electron', 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, additionalArguments: [`--region=${propios.region ?? app.getLocaleCountryCode()}`] },
  });
  ventana.once('ready-to-show', () => { if (!process.env.BIBLIOTECA_PRUEBA) ventana.maximize(); ventana.show(); });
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
      const archivo = normalize(join(DIST, decodeURIComponent(new URL(pedido.url).pathname)));
      if (!archivo.startsWith(DIST + sep)) return new Response('', { status: 404 });
      return net.fetch(pathToFileURL(archivo).href);
    });
    await prepararDatos();
    abrirVentana();
    app.on('activate', () => { if (!ventana) abrirVentana(); });
  }).catch((e) => { dialog.showErrorBox(app.getName(), String(e?.message ?? e)); app.quit(); });
}
