const n = (uno, varios) => (c) => `${c} ${c === 1 ? uno : varios}`;

export const TEXTOS = {
  es: {
    libros: n('libro', 'libros'), cargando: (a, b) => `Ordenando ${a} de ${b} libros`, saltar: 'Haz clic para entrar',
    titulo: 'Título', autor: 'Autor', editorial: 'Editorial', anio: 'Año de edición', genero: 'Categoría', estante: 'Repisa', descripcion: 'Descripción', notas: 'Mis notas',
    escrito: 'Cuándo se escribió', momento: 'En qué estaba el autor', biografia: 'Sobre el autor',
    portada: 'Portada', elegirPortada: 'Elegir imagen', quitarPortada: 'Quitar portada', malaPortada: 'No se pudo usar esa imagen. Prueba con un JPG o PNG.',
    posicion: 'Cómo está en la repisa', posicion_: 'De pie', posicion_izquierda: 'Acostado, a la izquierda', posicion_centro: 'Acostado, al centro', posicion_derecha: 'Acostado, a la derecha', posicion_atras: 'Guardado en la fila de atrás', filaAtras: (r) => `${r}, atrás`,
    vista_organizar: 'Organizar', organizarTitulo: 'Organizar el librero', organizarTexto: 'Aquí puedes probar otros órdenes sin mover nada.', ordenActual: 'Como está ahora', ordenReal: 'Tu librero real', ordenActual_texto: 'El orden que tienes en casa. Se queda así mientras no digas lo contrario.', simulaciones: 'Simulaciones', simulaciones_texto: 'Toca una para verla en el librero. Ninguna cambia tu orden.', viendoSimulacion: (x) => `Estás viendo una simulación: ${x}.`, nadaCambio: 'Tu orden sigue igual.', dejarIgual: 'Dejarlo como está ahora', organizarVacio: 'Indica la repisa de tus libros y aquí verás ideas para ordenarlos.',
    idea_reunir: 'Juntar cada autor', idea_reunir_texto: 'Lleva a los autores separados a la repisa donde ya tienen más libros. El resto no se toca.',
    idea_mio: 'Volver a mi orden', idea_mio_texto: 'El que tenías antes de usar una de estas ideas. Queda guardado aquí.',
    idea_genero: 'Por categoría', idea_genero_texto: 'Cada tema junto, partiendo por la repisa donde hoy tiene más libros.',
    idea_autor: 'Por autor, de la A a la Z', idea_autor_texto: 'Lo más fácil para encontrar un libro si recuerdas quién lo escribió.',
    idea_epoca: 'Por época', idea_epoca_texto: 'Un recorrido desde lo más antiguo hasta lo más nuevo, según cuándo se escribió.',
    idea_color: 'Por color', idea_color_texto: 'Lomos en degradado. Se ve muy bien, pero separa autores y temas.',
    idea_lectura: 'Por lectura', idea_lectura_texto: 'Lo que lees y lo pendiente arriba; lo ya leído al final.',
    cambian: (c) => (c === 0 ? 'Ninguno cambia de repisa' : c === 1 ? '1 cambia de repisa' : `${c} cambian de repisa`), quedaria: 'Cómo quedaría', llegan: (c) => (c === 1 ? 'Llega 1 libro' : `Llegan ${c} libros`), desde: (r) => (r ? `desde ${r}` : 'sin repisa hoy'), ordenFinal: 'Orden final, de izquierda a derecha',
    entre: (a, b) => `De la ${a} a la ${b}`, yMas: (c) => ` y ${c} más`, ahoraEn: (r) => (r ? `Hoy está en ${r}` : 'Hoy no tiene repisa'),
    aplicarOrden: 'Ya lo ordené así', descargarPasos: 'Descargar los pasos', ordenAplicado: 'El librero ya tiene el nuevo orden. El tuyo quedó guardado.', ordenRecuperado: 'Recuperaste tu orden', loQueNoto: 'Lo que noto en tu librero',
    notaDisperso: (a, r) => `${a} está repartido en ${r.length} repisas: ${r.join(', ')}.`, notaDispersos: (c) => (c === 1 ? 'Otro autor también está en más de una repisa.' : `Otros ${c} autores también están en más de una repisa.`),
    notaLlena: (a, x, b, y) => `${a} es la más cargada (${x} libros) y ${b} la que tiene más espacio (${y}).`, notaRepetido: (t, c, r) => `Tienes «${t}» ${c} veces${r.length ? `, en ${r.join(' y ')}` : ''}.`, notaSinRepisa: (c) => (c === 1 ? 'Un libro no tiene repisa.' : `${c} libros no tienen repisa.`),
    epoca_antigua: 'Antigüedad', epoca_media: 'Edad Media', epoca_moderna: 'Siglos XVI a XVIII', epoca_xix: 'Siglo XIX', epoca_xx1: '1900 a 1949', epoca_xx2: '1950 a 1999', epoca_xxi: 'Desde 2000', epoca_: 'Sin fecha',
    tono_claro: 'Claros', tono_amarillo: 'Amarillos', tono_rojo: 'Rojos', tono_morado: 'Morados', tono_azul: 'Azules', tono_verde: 'Verdes', tono_negro: 'Oscuros',
    estado: 'Lectura', estrellas: 'Mi puntaje', gusto: '¿Me gustó?', color: 'Color', grosor: 'Grosor', fechaCompra: 'Fecha de compra', precio: 'Precio',
    estado_: 'Sin marcar', estado_pendiente: 'Por leer', estado_leyendo: 'Leyendo', estado_leido: 'Leído',
    si: 'Me gustó', no: 'No me gustó', estrella: n('estrella', 'estrellas'), sinEstrellas: 'Sin puntaje',
    agregar: 'Agregar libro', nuevo: 'Nuevo libro', editar: 'Editar', editarLibro: 'Editar libro', guardar: 'Guardar libro', cancelar: 'Cancelar', cerrar: 'Cerrar', eliminar: 'Eliminar', deshacer: 'Deshacer',
    anterior: 'Libro anterior', siguiente: 'Libro siguiente', girar: 'Arrastra el libro para girarlo',
    buscar: 'Busca un título, autor, tema…', borrarBusqueda: 'Borrar búsqueda', resultados: (c) => (c === 1 ? '1 resultado' : `${c} resultados`),
    vista: 'Vista', vista_lomos: 'Lomos', vista_portadas: 'Portadas',
    agrupar: 'Agrupar por', grupo_estante: 'Repisa', grupo_genero: 'Categoría', grupo_autor: 'Autor', grupo_estado: 'Lectura', grupo_estrellas: 'Puntaje',
    sin_estante: 'Fuera del estante', fuera_vender: 'Para vender', fuera_rotacion: 'En rotación', fuera_prestado: 'Prestado', fuera_regalar: 'Para regalar', fuera_sinuso: 'Sin uso', sin_genero: 'Sin categoría', sin_autor: 'Sin autor',
    lista: 'Lista', gastos: 'Gastos', ajustes: 'Ajustes', graficos: 'Gráficos', graficos_alta: 'Alta', graficos_media: 'Media', graficos_fluida: 'Fluida', graficosTexto: 'Si se ve lento, elige Media o Fluida. Fluida quita sombras y resplandor, y baja la nitidez. Solo cambia en este computador.', detectar: 'Detectar mi equipo', midiendo: 'Midiendo tu equipo…', graficosDetectados: (n, e) => `Gráficos en ${n}, lo más fluido y vistoso para ${e || 'este equipo'}`, idioma: 'Idioma', mas: 'Acercar', menos: 'Alejar', inicio: 'Ver todo',
    ayuda: 'Rueda para recorrer, Ctrl + rueda para acercar, arrastra para moverte',
    ayudaRepisa: 'Mantén presionado un libro y arrástralo para moverlo; con clic derecho ves más opciones', movido: (t, r) => (r ? `«${t}» ahora está en ${r}` : `«${t}» cambió de lugar`),
    faltaTitulo: 'Escribe el título para guardar el libro.', malPrecio: 'Revisa el precio: usa solo números, por ejemplo 12990.', malPrecioDecimal: 'Revisa el precio: usa números, por ejemplo 12.99.',
    vacioTitulo: 'Tu primera repisa está lista', vacioTexto: 'Agrega un libro y aparecerá aquí. Solo necesitas el título.', nada: 'Ningún libro coincide con la búsqueda.',
    guardado: (t) => `«${t}» guardado`, eliminado: (t) => `«${t}» eliminado`,
    repetido: (t) => `«${t}» ya está en tu biblioteca. ¿Agregar otro ejemplar?`, salir: '¿Cerrar sin guardar?',
    conflicto: 'El inventario cambió por otro lado. Ya cargamos la versión actual: inténtalo de nuevo.', archivo: 'No se pudo leer o guardar el archivo del inventario.', sinCarpeta: 'La carpeta de tus datos no está disponible. Elige otra en Ajustes.',
    sinGPU: 'Este equipo no pudo iniciar los gráficos 3D. Puedes usar la lista.',
    gastoAnio: 'Gasto del año', comprados: 'Libros comprados', promedio: 'Precio promedio', porMes: 'Gasto por mes', porCategoria: 'Gasto por categoría', mes: 'Mes', gasto: 'Gasto', verTabla: 'Ver como tabla',
    sinCompras: 'Aún no hay compras registradas', sinComprasTexto: 'Agrega la fecha de compra y el precio en la ficha de un libro y aquí verás cuánto gastaste cada año.',
    faltanPrecios: (c) => (c === 1 ? 'Un libro comprado este año no tiene precio y no suma al total.' : `${c} libros comprados este año no tienen precio y no suman al total.`),
    moneda: 'Moneda de los precios', carpeta: 'Carpeta de tus datos', carpetaTexto: 'Elige una carpeta de OneDrive, iCloud o Dropbox para ver los mismos libros en todos tus equipos.', abrirCarpeta: 'Abrir carpeta', cambiarCarpeta: 'Cambiar carpeta', carpetaLista: 'Carpeta de datos actualizada', descargar: 'Exportar a Excel (CSV)',
    descubrir: 'Descubrir', noticias: 'Noticias', clima: 'Clima', juegos: 'Juegos', autores: 'Autores', estar: 'Estar', radio: 'Radio', pagina: 'Voy en la página', secciones: 'Secciones', n_sinEnlace: 'No se pudo abrir la noticia.',
    d_sinEnlace: 'No se pudo abrir la página.',
    generos: ['Novela', 'Cuentos', 'Poesía', 'Terror', 'Ciencia ficción', 'Fantasía', 'Policial', 'Ensayo', 'Filosofía', 'Historia', 'Biografía', 'Arte', 'Música'],
  },
  en: {
    libros: n('book', 'books'), cargando: (a, b) => `Shelving ${a} of ${b} books`, saltar: 'Click to enter',
    titulo: 'Title', autor: 'Author', editorial: 'Publisher', anio: 'Edition year', genero: 'Category', estante: 'Shelf', descripcion: 'Description', notas: 'My notes',
    escrito: 'When it was written', momento: 'The author at the time', biografia: 'About the author',
    portada: 'Cover', elegirPortada: 'Choose image', quitarPortada: 'Remove cover', malaPortada: 'That image could not be used. Try a JPG or PNG.',
    posicion: 'Place on the shelf', posicion_: 'Upright', posicion_izquierda: 'Lying down, left', posicion_centro: 'Lying down, center', posicion_derecha: 'Lying down, right', posicion_atras: 'Stored in the back row', filaAtras: (r) => `${r}, back row`,
    vista_organizar: 'Organize', organizarTitulo: 'Organize the bookcase', organizarTexto: 'Try other arrangements here without moving anything.', ordenActual: 'As it is now', ordenReal: 'Your real bookcase', ordenActual_texto: 'The order you have at home. It stays this way unless you say otherwise.', simulaciones: 'Simulations', simulaciones_texto: 'Tap one to see it on the bookcase. None of them changes your order.', viendoSimulacion: (x) => `You are looking at a simulation: ${x}.`, nadaCambio: 'Your order is unchanged.', dejarIgual: 'Leave it as it is now', organizarVacio: 'Set the shelf of your books and you will see ideas for arranging them here.',
    idea_reunir: 'Bring each author together', idea_reunir_texto: 'Takes scattered authors to the shelf where they already have the most books. Everything else stays.',
    idea_mio: 'Back to my order', idea_mio_texto: 'The one you had before using one of these ideas. It is kept here.',
    idea_genero: 'By category', idea_genero_texto: 'Each topic together, starting from the shelf that already holds most of it.',
    idea_autor: 'By author, A to Z', idea_autor_texto: 'The easiest way to find a book if you remember who wrote it.',
    idea_epoca: 'By period', idea_epoca_texto: 'A walk from the oldest to the newest, by when each book was written.',
    idea_color: 'By color', idea_color_texto: 'Spines in a gradient. It looks great, but it separates authors and topics.',
    idea_lectura: 'By reading status', idea_lectura_texto: 'What you are reading and what is next on top; finished books last.',
    cambian: (c) => (c === 0 ? 'None change shelf' : c === 1 ? '1 changes shelf' : `${c} change shelf`), quedaria: 'How it would look', llegan: (c) => (c === 1 ? '1 book arrives' : `${c} books arrive`), desde: (r) => (r ? `from ${r}` : 'no shelf today'), ordenFinal: 'Final order, left to right',
    entre: (a, b) => `${a} to ${b}`, yMas: (c) => ` and ${c} more`, ahoraEn: (r) => (r ? `Now on ${r}` : 'No shelf today'),
    aplicarOrden: 'I arranged it this way', descargarPasos: 'Download the steps', ordenAplicado: 'The bookcase has its new order. Yours is saved.', ordenRecuperado: 'Your order is back', loQueNoto: 'What stands out in your bookcase',
    notaDisperso: (a, r) => `${a} is spread over ${r.length} shelves: ${r.join(', ')}.`, notaDispersos: (c) => (c === 1 ? 'One more author is on more than one shelf.' : `${c} more authors are on more than one shelf.`),
    notaLlena: (a, x, b, y) => `${a} is the fullest (${x} books) and ${b} has the most room (${y}).`, notaRepetido: (t, c, r) => `You have ${c} copies of “${t}”${r.length ? `, on ${r.join(' and ')}` : ''}.`, notaSinRepisa: (c) => (c === 1 ? 'One book has no shelf.' : `${c} books have no shelf.`),
    epoca_antigua: 'Antiquity', epoca_media: 'Middle Ages', epoca_moderna: '16th to 18th century', epoca_xix: '19th century', epoca_xx1: '1900 to 1949', epoca_xx2: '1950 to 1999', epoca_xxi: 'Since 2000', epoca_: 'No date',
    tono_claro: 'Light', tono_amarillo: 'Yellow', tono_rojo: 'Red', tono_morado: 'Purple', tono_azul: 'Blue', tono_verde: 'Green', tono_negro: 'Dark',
    estado: 'Reading', estrellas: 'My rating', gusto: 'Did I like it?', color: 'Color', grosor: 'Thickness', fechaCompra: 'Purchase date', precio: 'Price',
    estado_: 'Not set', estado_pendiente: 'To read', estado_leyendo: 'Reading', estado_leido: 'Read',
    si: 'Liked it', no: 'Didn’t like it', estrella: n('star', 'stars'), sinEstrellas: 'Not rated',
    agregar: 'Add book', nuevo: 'New book', editar: 'Edit', editarLibro: 'Edit book', guardar: 'Save book', cancelar: 'Cancel', cerrar: 'Close', eliminar: 'Delete', deshacer: 'Undo',
    anterior: 'Previous book', siguiente: 'Next book', girar: 'Drag the book to turn it',
    buscar: 'Search a title, author, topic…', borrarBusqueda: 'Clear search', resultados: (c) => (c === 1 ? '1 result' : `${c} results`),
    vista: 'View', vista_lomos: 'Spines', vista_portadas: 'Covers',
    agrupar: 'Group by', grupo_estante: 'Shelf', grupo_genero: 'Category', grupo_autor: 'Author', grupo_estado: 'Reading', grupo_estrellas: 'Rating',
    sin_estante: 'Off the shelf', fuera_vender: 'For sale', fuera_rotacion: 'In rotation', fuera_prestado: 'Lent out', fuera_regalar: 'To give away', fuera_sinuso: 'Unused', sin_genero: 'No category', sin_autor: 'No author',
    lista: 'List', gastos: 'Spending', ajustes: 'Settings', graficos: 'Graphics', graficos_alta: 'High', graficos_media: 'Medium', graficos_fluida: 'Smooth', graficosTexto: 'If it feels slow, choose Medium or Smooth. Smooth removes shadows and glow, and lowers sharpness. It only changes on this computer.', detectar: 'Detect my computer', midiendo: 'Measuring your computer…', graficosDetectados: (n, e) => `Graphics set to ${n}, the best smooth option for ${e || 'this computer'}`, idioma: 'Language', mas: 'Zoom in', menos: 'Zoom out', inicio: 'See all',
    ayuda: 'Scroll to browse, Ctrl + scroll to zoom, drag to move',
    ayudaRepisa: 'Press and hold a book to drag it; right-click for more options', movido: (t, r) => (r ? `“${t}” is now on ${r}` : `“${t}” was moved`),
    faltaTitulo: 'Enter a title to save the book.', malPrecio: 'Check the price: use digits only, for example 12990.', malPrecioDecimal: 'Check the price: use numbers, for example 12.99.',
    vacioTitulo: 'Your first shelf is ready', vacioTexto: 'Add a book and it will appear here. You only need the title.', nada: 'No books match your search.',
    guardado: (t) => `“${t}” saved`, eliminado: (t) => `“${t}” deleted`,
    repetido: (t) => `“${t}” is already in your library. Add another copy?`, salir: 'Close without saving?',
    conflicto: 'The inventory changed elsewhere. The current version is loaded: try again.', archivo: 'Could not read or save the inventory file.', sinCarpeta: 'Your data folder is not available. Choose another one in Settings.',
    sinGPU: 'This computer could not start 3D graphics. You can use the list.',
    gastoAnio: 'Spent this year', comprados: 'Books bought', promedio: 'Average price', porMes: 'Spending by month', porCategoria: 'Spending by category', mes: 'Month', gasto: 'Spent', verTabla: 'View as table',
    sinCompras: 'No purchases recorded yet', sinComprasTexto: 'Add a purchase date and price to a book and you will see your yearly spending here.',
    faltanPrecios: (c) => (c === 1 ? 'One book bought this year has no price and is not in the total.' : `${c} books bought this year have no price and are not in the total.`),
    moneda: 'Currency for prices', carpeta: 'Your data folder', carpetaTexto: 'Choose a OneDrive, iCloud or Dropbox folder to see the same books on all your computers.', abrirCarpeta: 'Open folder', cambiarCarpeta: 'Change folder', carpetaLista: 'Data folder updated', descargar: 'Export to Excel (CSV)',
    descubrir: 'Discover', noticias: 'News', clima: 'Weather', juegos: 'Games', autores: 'Authors', estar: 'Ambient', radio: 'Radio', pagina: 'I’m on page', secciones: 'Sections', n_sinEnlace: 'The story could not be opened.',
    d_sinEnlace: 'The page could not be opened.',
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
/** Para textos que viven junto a su pantalla: español e inglés, en ese orden. */
export const di = (es, en) => (idioma === 'en' ? en : es);
export const local = () => di('es-CL', 'en-US');
export function elegirIdioma(i) {
  idioma = IDIOMAS.includes(i) ? i : 'es';
  document.documentElement.lang = idioma;
  localStorage.setItem('idioma', idioma);
}
export const idiomaInicial = () => localStorage.getItem('idioma') ?? (__IDIOMA__ || (navigator.language.startsWith('es') ? 'es' : 'en'));
/** Dónde está un libro: su repisa, o por qué está fuera del estante. */
export const lugarDe = (l) => l.estante || (l.fuera ? t(`fuera_${l.fuera}`) : t('sin_estante'));
