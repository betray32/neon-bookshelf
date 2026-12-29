const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('biblioteca', {
  region: process.argv.find((a) => a.startsWith('--region='))?.slice(9) ?? '',
  leer: () => ipcRenderer.invoke('inventario:leer'),
  guardar: (libros, version) => ipcRenderer.invoke('inventario:guardar', libros, version),
  guardarPortada: (bytes) => ipcRenderer.invoke('portada:guardar', bytes),
  alCambiar: (fn) => { ipcRenderer.on('inventario:cambio', () => fn()); },
  /** `fn` termina lo pendiente y devuelve si se puede cerrar; avisa si mientras tanto le pregunta algo a la persona. */
  alCerrarVentana: (fn) => { ipcRenderer.on('app:cerrar', async () => { let si = true; try { si = await fn(() => ipcRenderer.send('app:pregunta')); } catch { /* se cierra igual */ } ipcRenderer.send('app:cerrada', si !== false); }); },
  abrirEnlace: (url) => ipcRenderer.invoke('enlace:abrir', url),
  noticias: (forzar) => ipcRenderer.invoke('noticias:leer', forzar),
  clima: (lugar) => ipcRenderer.invoke('clima:leer', lugar),
  buscarLugar: (q) => ipcRenderer.invoke('clima:buscar', q),
  lugarPorConexion: () => ipcRenderer.invoke('clima:conexion'),
  buscarLibros: (q, opciones) => ipcRenderer.invoke('libros:buscar', q, opciones),
  buscarRadios: (q) => ipcRenderer.invoke('radios:buscar', q),
  editarTexto: (accion) => ipcRenderer.invoke('texto:editar', accion),
  permitirCamara: () => ipcRenderer.invoke('camara:permitir'),
  carpeta: () => ipcRenderer.invoke('carpeta:actual'),
  abrirCarpeta: () => ipcRenderer.invoke('carpeta:abrir'),
  elegirCarpeta: () => ipcRenderer.invoke('carpeta:elegir'),
});
