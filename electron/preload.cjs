const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('biblioteca', {
  region: process.argv.find((a) => a.startsWith('--region='))?.slice(9) ?? '',
  leer: () => ipcRenderer.invoke('inventario:leer'),
  guardar: (libros, version) => ipcRenderer.invoke('inventario:guardar', libros, version),
  guardarPortada: (bytes) => ipcRenderer.invoke('portada:guardar', bytes),
  alCambiar: (fn) => { ipcRenderer.on('inventario:cambio', () => fn()); },
  abrirEnlace: (url) => ipcRenderer.invoke('enlace:abrir', url),
  noticias: (forzar) => ipcRenderer.invoke('noticias:leer', forzar),
  clima: (lugar) => ipcRenderer.invoke('clima:leer', lugar),
  buscarLugar: (q) => ipcRenderer.invoke('clima:buscar', q),
  lugarPorConexion: () => ipcRenderer.invoke('clima:conexion'),
  buscarLibros: (q) => ipcRenderer.invoke('libros:buscar', q),
  buscarRadios: (q) => ipcRenderer.invoke('radios:buscar', q),
  permitirCamara: () => ipcRenderer.invoke('camara:permitir'),
  carpeta: () => ipcRenderer.invoke('carpeta:actual'),
  abrirCarpeta: () => ipcRenderer.invoke('carpeta:abrir'),
  elegirCarpeta: () => ipcRenderer.invoke('carpeta:elegir'),
});
