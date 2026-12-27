const n = (uno, varios) => (c) => `${c} ${c === 1 ? uno : varios}`;

export const TEXTOS = {
  es: {
    libros: n('libro', 'libros'), cargando: (a, b) => `Ordenando ${a} de ${b} libros`, saltar: 'Haz clic para entrar',
    titulo: 'Título', autor: 'Autor', editorial: 'Editorial', anio: 'Año de edición', genero: 'Categoría', estante: 'Repisa', descripcion: 'Descripción', notas: 'Mis notas',
    estado: 'Lectura', estrellas: 'Mi puntaje', gusto: '¿Me gustó?', color: 'Color', grosor: 'Grosor', fechaCompra: 'Fecha de compra', precio: 'Precio',
    estado_: 'Sin marcar', estado_pendiente: 'Por leer', estado_leyendo: 'Leyendo', estado_leido: 'Leído',
    si: 'Me gustó', no: 'No me gustó', estrella: n('estrella', 'estrellas'), sinEstrellas: 'Sin puntaje',
    agregar: 'Agregar libro', nuevo: 'Nuevo libro', editar: 'Editar', editarLibro: 'Editar libro', guardar: 'Guardar libro', cancelar: 'Cancelar', cerrar: 'Cerrar', eliminar: 'Eliminar', deshacer: 'Deshacer',
    anterior: 'Libro anterior', siguiente: 'Libro siguiente', girar: 'Arrastra el libro para girarlo',
    buscar: 'Busca un título, autor, tema…', borrarBusqueda: 'Borrar búsqueda', resultados: (c) => (c === 1 ? '1 resultado' : `${c} resultados`),
    agrupar: 'Agrupar por', grupo_estante: 'Repisa', grupo_genero: 'Categoría', grupo_autor: 'Autor', grupo_estado: 'Lectura', grupo_estrellas: 'Puntaje',
    sin_estante: 'Sin repisa', sin_genero: 'Sin categoría', sin_autor: 'Sin autor',
    lista: 'Lista', gastos: 'Gastos', ajustes: 'Ajustes', idioma: 'Idioma', mas: 'Acercar', menos: 'Alejar', inicio: 'Ver todo',
    ayuda: 'Rueda para recorrer, Ctrl + rueda para acercar, arrastra para moverte',
    faltaTitulo: 'Escribe el título para guardar el libro.', malPrecio: 'Revisa el precio: usa solo números, por ejemplo 12990.', malPrecioDecimal: 'Revisa el precio: usa números, por ejemplo 12.99.',
    vacioTitulo: 'Tu primera repisa está lista', vacioTexto: 'Agrega un libro y aparecerá aquí. Solo necesitas el título.', nada: 'Ningún libro coincide con la búsqueda.',
    guardado: (t) => `«${t}» guardado`, eliminado: (t) => `«${t}» eliminado`,
    repetido: (t) => `«${t}» ya está en tu biblioteca. ¿Agregar otro ejemplar?`, salir: '¿Cerrar sin guardar los cambios?',
    conflicto: 'El inventario cambió por otro lado. Ya cargamos la versión actual: inténtalo de nuevo.', archivo: 'No se pudo leer o guardar el archivo del inventario.', sinCarpeta: 'La carpeta de tus datos no está disponible. Elige otra en Ajustes.',
    sinGPU: 'Este equipo no pudo iniciar los gráficos 3D. Puedes usar la lista.',
    gastoAnio: 'Gasto del año', comprados: 'Libros comprados', promedio: 'Precio promedio', porMes: 'Gasto por mes', porCategoria: 'Gasto por categoría', mes: 'Mes', gasto: 'Gasto', verTabla: 'Ver como tabla',
    sinCompras: 'Aún no hay compras registradas', sinComprasTexto: 'Agrega la fecha de compra y el precio en la ficha de un libro y aquí verás cuánto gastaste cada año.',
    faltanPrecios: (c) => (c === 1 ? 'Un libro comprado este año no tiene precio y no suma al total.' : `${c} libros comprados este año no tienen precio y no suman al total.`),
    moneda: 'Moneda de los precios', carpeta: 'Carpeta de tus datos', carpetaTexto: 'Elige una carpeta de OneDrive, iCloud o Dropbox para ver los mismos libros en todos tus equipos.', abrirCarpeta: 'Abrir carpeta', cambiarCarpeta: 'Cambiar carpeta', carpetaLista: 'Carpeta de datos actualizada', descargar: 'Exportar a Excel (CSV)',
    generos: ['Novela', 'Cuentos', 'Poesía', 'Terror', 'Ciencia ficción', 'Fantasía', 'Policial', 'Ensayo', 'Filosofía', 'Historia', 'Biografía', 'Arte', 'Música'],
  },
  en: {
    libros: n('book', 'books'), cargando: (a, b) => `Shelving ${a} of ${b} books`, saltar: 'Click to enter',
    titulo: 'Title', autor: 'Author', editorial: 'Publisher', anio: 'Edition year', genero: 'Category', estante: 'Shelf', descripcion: 'Description', notas: 'My notes',
    estado: 'Reading', estrellas: 'My rating', gusto: 'Did I like it?', color: 'Color', grosor: 'Thickness', fechaCompra: 'Purchase date', precio: 'Price',
    estado_: 'Not set', estado_pendiente: 'To read', estado_leyendo: 'Reading', estado_leido: 'Read',
    si: 'Liked it', no: 'Didn’t like it', estrella: n('star', 'stars'), sinEstrellas: 'Not rated',
    agregar: 'Add book', nuevo: 'New book', editar: 'Edit', editarLibro: 'Edit book', guardar: 'Save book', cancelar: 'Cancel', cerrar: 'Close', eliminar: 'Delete', deshacer: 'Undo',
    anterior: 'Previous book', siguiente: 'Next book', girar: 'Drag the book to turn it',
    buscar: 'Search a title, author, topic…', borrarBusqueda: 'Clear search', resultados: (c) => (c === 1 ? '1 result' : `${c} results`),
    agrupar: 'Group by', grupo_estante: 'Shelf', grupo_genero: 'Category', grupo_autor: 'Author', grupo_estado: 'Reading', grupo_estrellas: 'Rating',
    sin_estante: 'No shelf', sin_genero: 'No category', sin_autor: 'No author',
    lista: 'List', gastos: 'Spending', ajustes: 'Settings', idioma: 'Language', mas: 'Zoom in', menos: 'Zoom out', inicio: 'See all',
    ayuda: 'Scroll to browse, Ctrl + scroll to zoom, drag to move',
    faltaTitulo: 'Enter a title to save the book.', malPrecio: 'Check the price: use digits only, for example 12990.', malPrecioDecimal: 'Check the price: use numbers, for example 12.99.',
    vacioTitulo: 'Your first shelf is ready', vacioTexto: 'Add a book and it will appear here. You only need the title.', nada: 'No books match your search.',
    guardado: (t) => `“${t}” saved`, eliminado: (t) => `“${t}” deleted`,
    repetido: (t) => `“${t}” is already in your library. Add another copy?`, salir: 'Close without saving your changes?',
    conflicto: 'The inventory changed elsewhere. The current version is loaded: try again.', archivo: 'Could not read or save the inventory file.', sinCarpeta: 'Your data folder is not available. Choose another one in Settings.',
    sinGPU: 'This computer could not start 3D graphics. You can use the list.',
    gastoAnio: 'Spent this year', comprados: 'Books bought', promedio: 'Average price', porMes: 'Spending by month', porCategoria: 'Spending by category', mes: 'Month', gasto: 'Spent', verTabla: 'View as table',
    sinCompras: 'No purchases recorded yet', sinComprasTexto: 'Add a purchase date and price to a book and you will see your yearly spending here.',
    faltanPrecios: (c) => (c === 1 ? 'One book bought this year has no price and is not in the total.' : `${c} books bought this year have no price and are not in the total.`),
    moneda: 'Currency for prices', carpeta: 'Your data folder', carpetaTexto: 'Choose a OneDrive, iCloud or Dropbox folder to see the same books on all your computers.', abrirCarpeta: 'Open folder', cambiarCarpeta: 'Change folder', carpetaLista: 'Data folder updated', descargar: 'Export to Excel (CSV)',
    generos: ['Novel', 'Short stories', 'Poetry', 'Horror', 'Science fiction', 'Fantasy', 'Crime', 'Essay', 'Philosophy', 'History', 'Biography', 'Art', 'Music'],
  },
};
export const IDIOMAS = Object.keys(TEXTOS);

let idioma = 'es';
export const t = (clave, ...args) => {
  const v = TEXTOS[idioma][clave];
  return typeof v === 'function' ? v(...args) : v;
};
export const idiomaActual = () => idioma;
export function elegirIdioma(i) {
  idioma = IDIOMAS.includes(i) ? i : 'es';
  document.documentElement.lang = idioma;
  localStorage.setItem('idioma', idioma);
}
export const idiomaInicial = () => localStorage.getItem('idioma') ?? (__IDIOMA__ || (navigator.language.startsWith('es') ? 'es' : 'en'));
