const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('biblioteca', {
  region: process.argv.find((a) => a.startsWith('--region='))?.slice(9) ?? '',
  leer: () => ipcRenderer.invoke('inventario:leer'),
  guardar: (libros, version) => ipcRenderer.invoke('inventario:guardar', libros, version),
  guardarPortada: (bytes) => ipcRenderer.invoke('portada:guardar', bytes),
  alCambiar: (fn) => { ipcRenderer.on('inventario:cambio', () => fn()); },
  carpeta: () => ipcRenderer.invoke('carpeta:actual'),
  abrirCarpeta: () => ipcRenderer.invoke('carpeta:abrir'),
  elegirCarpeta: () => ipcRenderer.invoke('carpeta:elegir'),
});
