import { conSugerencias, equis, espera, h, formatoMoneda, moneda, segmento, usaDecimales, urlTapa } from './dom.js';
import { editorialConocida } from './ediciones.js';
import { COLORES, ESTADOS, FUERA, POSICIONES, buscarRepetido, esMismoLibro, leerPrecio, esFecha, limpiarLibro, normalizar, tintaPara } from './inventario.js';
import { ajustarEsquinas, comoPortada, imagenDe, tomarFoto } from './portada.js';
import { perfilDe } from './autores.js';
import { sobreAutor, sobreLibro } from './catalogos.js';
import { afines, conPagina, delMismoAutor, edadAl, haceCuanto } from './detalle.js';
import { GUSTOS, temasDe } from './recomendar.js';
import { preguntar } from './preguntar.js';
import { di, idiomaActual, lugarDe, t } from './textos.js';

const estrella = () => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', 'M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z');
  s.append(p);
  return s;
};

const opcionesFuera = (l) => FUERA.map((f) => h('option', { value: `fuera-${f}`, 'data-fuera': f, selected: !l.estante && f === (l.fuera ?? '') }, f ? t(`fuera_${f}`) : di('Sin indicar por qué', 'No reason given')));

/** Ficha de lectura: lo personal se cambia aquí mismo y se guarda al instante. */
export function ficha(l, { libros, repisas, cambiar, cambiarRepisa, cambiarPosicion, simulado, lugarReal, yaLoMovi, devolver, editar, cerrar, mover, abrir, abrirAutor, abrirEnlace }) {
  const precioTexto = l.precio === null ? '' : usaDecimales() ? String(l.precio) : formatoMoneda(idiomaActual()).format(l.precio);
  const fallo = h('p', { className: 'fallo', role: 'alert' });
  // Se guardan sin volver a pintar la ficha, para no mover el cursor de quien escribe.
  let pausa, { notas, fechaCompra } = l;
  const guardarNotas = (el) => { clearTimeout(pausa); if (el.value !== notas) { notas = el.value; cambiar({ notas }, true); } };
  /** Con el teclado el navegador avisa en cada cifra: un año a medio escribir espera, y al salir del campo se corrige. */
  const guardarFecha = (el) => {
    if (el.validity.badInput || el.value === fechaCompra) return;
    const mala = el.value && !esFecha(el.value);
    fallo.textContent = mala ? di('Esa fecha no puede ser: el año tiene que ser 1900 o posterior.', 'That date can’t be right: the year must be 1900 or later.') : '';
    if (mala) { el.value = fechaCompra; return; }
    fechaCompra = el.value; cambiar({ fechaCompra }, true);
  };
  const seccion = (titulo, ...hijos) => h('div', { className: 'seccion' }, h('h3', {}, titulo), ...hijos);
  const perfil = perfilDe(l.autor), pagina = conPagina(l.autor), ingles = idiomaActual() === 'en';
  const edad = edadAl(perfil ?? {}, l.escrito), hace = haceCuanto(l.escrito), temas = temasDe(l), suyos = delMismoAutor(l, libros), otros = afines(l, libros);
  const cifra = (n) => n.toLocaleString(idiomaActual()), alAutor = (props, ...hs) => h('button', { onclick: () => abrirAutor(l.autor), ...props }, ...hs);
  const tapas = (ls, foco) => h('div', { className: 'd-tapas' }, ls.map((x) => h('button', { className: 'd-tapa', title: [x.titulo, x.autor].filter(Boolean).join(', '), 'aria-label': [x.titulo, x.autor].filter(Boolean).join(', '), 'data-foco': `${foco}-${x.id}`, style: { background: x.color }, onclick: () => abrir(x.id) }, x.portada ? h('img', { src: urlTapa(x.portada, 220), alt: '', loading: 'lazy' }) : h('span', { className: 'a-lomo' }, x.titulo))));
  const enlaces = (xs, foco) => h('div', { className: 'd-chips' }, xs.map((x) => h('button', { className: 'd-chip', 'data-foco': `${foco}-${x.nombre}`, title: di('Se abre en tu navegador', 'Opens in your browser'), onclick: () => abrirEnlace(x.url) }, x.nombre)));
  return h('article', { className: 'ficha' },
    h('div', { className: 'panel-barra' },
      h('button', { className: 'icono', 'aria-label': t('anterior'), title: t('anterior'), 'data-foco': 'ant', onclick: () => mover(-1) }, '‹'),
      h('button', { className: 'icono', 'aria-label': t('siguiente'), title: t('siguiente'), 'data-foco': 'sig', onclick: () => mover(1) }, '›'),
      h('button', { className: 'derecha', 'data-foco': 'editar', onclick: editar }, t('editar')),
      equis(t('cerrar'), cerrar)),
    h('h2', {}, l.titulo),
    l.autor && h('p', { className: 'autor' }, pagina ? alAutor({ className: 'texto', 'data-foco': 'autor', title: di('Ver la página del autor', 'See the author page') }, l.autor) : l.autor),
    h('p', { className: 'datos' }, [l.genero, l.editorial, l.anio, l.posicion === 'atras' && l.estante ? t('filaAtras', l.estante) : lugarDe(l)].filter(Boolean).map((x) => h('span', {}, x))),
    simulado && h('div', { className: 'solo-app' }, h('p', {}, h('b', {}, di('Estás mirando una simulación.', 'You are looking at a simulation.')), ' ', simulado, '.')),
    l.descripcion && seccion(t('descripcion'), h('p', { className: 'lectura' }, l.descripcion)),
    temas.length > 0 && seccion(di('Temas', 'Themes'), h('ul', { className: 'f-temas' }, temas.map(({ id }) => h('li', {}, h('b', {}, di(...GUSTOS[id])), h('span', {}, di(GUSTOS[id][2], GUSTOS[id][3])))))),
    seccion(t('estrellas'), h('div', { className: 'estrellas', role: 'group', 'aria-label': t('estrellas') }, [1, 2, 3, 4, 5].map((n) =>
      h('button', { className: n <= l.estrellas ? 'llena' : '', 'aria-label': t('estrella', n), 'aria-pressed': String(n === l.estrellas), 'data-foco': `e${n}`, onclick: () => cambiar({ estrellas: n === l.estrellas ? 0 : n }) }, estrella())))),
    seccion(t('gusto'), segmento('gusto', t('gusto'), [['si', t('si')], ['no', t('no')]], l.gusto, (gusto) => cambiar({ gusto }), true)),
    seccion(t('estado'), segmento('estado', t('estado'), ESTADOS.slice(1).map((e) => [e, t(`estado_${e}`)]), l.estado, (estado) => cambiar({ estado }), true),
      l.estado === 'leyendo' && h('label', { className: 'f-pagina' }, t('pagina'), h('input', { type: 'number', min: '1', max: '9999', value: l.pagina ?? '', 'data-foco': 'pagina', onchange: (e) => cambiar({ pagina: Number(e.target.value) || null }) }))),
    l.escrito && seccion(t('escrito'), h('p', { className: 'escrito' }, l.escrito),
      (hace || edad) && h('p', { className: 'nota' }, [hace && (hace.anios ? di(`Hace ${hace.vago ? 'unos ' : ''}${cifra(hace.anios)} ${hace.anios === 1 ? 'año' : 'años'}`, `${hace.vago ? 'About ' : ''}${cifra(hace.anios)} ${hace.anios === 1 ? 'year' : 'years'} ago`) : di('Este año', 'This year')), edad && di(`quien lo escribió cumplía ${edad} ese año`, `the author turned ${edad} that year`)].filter(Boolean).join('; ') + '.')),
    l.momento && seccion(t('momento'), h('p', { className: 'lectura' }, l.momento)),
    (l.biografia || pagina) && seccion(t('biografia'), l.biografia && h('p', { className: 'lectura' }, l.biografia), perfil?.clave && h('p', { className: 'a-clave' }, perfil.clave),
      pagina && alAutor({ className: 'f-autor', 'data-foco': 'pagina-autor' }, h('span', {}, h('b', {}, di('Ver la página del autor', 'See the author page')), h('small', {}, di('Su vida, sus obras en orden y autores cercanos', 'Life, works in order and kindred authors'))), h('i', { 'aria-hidden': 'true' }, '›')),
      pagina && enlaces(sobreAutor(perfil ?? { nombre: l.autor }, { ingles }), 'web-autor')),
    suyos.length > 0 && seccion(di('También tienes de este autor', 'Also yours by this author'), tapas(suyos, 'suyo')),
    otros.length > 0 && seccion(di('Conversa con estos libros tuyos', 'In conversation with these books of yours'), tapas(otros, 'afin')),
    seccion(di('Leer más sobre este libro', 'Read more about this book'), enlaces(sobreLibro(l, { ingles }), 'web-libro')),
    lugarReal && h('div', { className: 'solo-app' }, h('p', {}, h('b', {}, di('Movido solo en la app.', 'Moved in the app only.')), ' ', l.estante && lugarReal === l.estante ? di(`En tu librero real está en otro lugar de ${lugarReal}.`, `In your real bookcase it has another spot on ${lugarReal}.`) : di(`En tu librero real está en: ${lugarReal}.`, `In your real bookcase it is on: ${lugarReal}.`)),
      h('div', { className: 'pie' }, h('button', { 'data-foco': 'devolver', onclick: devolver }, di('Devolver', 'Put back')), h('button', { 'data-foco': 'ya-lo-movi', onclick: yaLoMovi }, di('Ya lo moví de verdad', 'I really moved it')))),
    !simulado && h('div', { className: 'par' },
      h('label', { className: 'campo' }, t('estante'),
        h('select', { 'data-foco': 'estante', onchange: (e) => { const o = e.target.selectedOptions[0]; cambiarRepisa(o.dataset.fuera === undefined ? o.value : '', o.dataset.fuera); } },
          [...new Set([...repisas, l.estante])].filter(Boolean).map((r) => h('option', { value: r, selected: r === l.estante }, r)), h('optgroup', { label: t('sin_estante') }, opcionesFuera(l)))),
      l.estante && h('label', { className: 'campo' }, t('posicion'),
        h('select', { 'data-foco': 'posicion', onchange: (e) => cambiarPosicion(e.target.value) }, POSICIONES.map((p) => h('option', { value: p, selected: p === l.posicion }, t(`posicion_${p}`)))))),
    h('div', { className: 'par' },
      h('label', { className: 'campo' }, t('fechaCompra'),
        h('input', { type: 'date', value: l.fechaCompra, 'data-foco': 'fecha', min: '1900-01-01', max: '9999-12-31', onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); }, onchange: (e) => { if (!e.target.value || esFecha(e.target.value)) guardarFecha(e.target); }, onblur: (e) => guardarFecha(e.target) })),
      h('label', { className: 'campo' }, `${t('precio')} (${moneda()})`,
        h('input', { inputmode: 'decimal', value: precioTexto, 'data-foco': 'precio', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); }, onchange: (e) => {
          const precio = leerPrecio(e.target.value, usaDecimales());
          fallo.textContent = Number.isNaN(precio) ? t(usaDecimales() ? 'malPrecioDecimal' : 'malPrecio') : '';
          if (!Number.isNaN(precio)) cambiar({ precio });
        } }))),
    fallo,
    h('label', { className: 'campo' }, t('notas'), h('textarea', { rows: '3', maxlength: '3000', 'data-foco': 'notas', oninput: (e) => { clearTimeout(pausa); pausa = setTimeout(() => guardarNotas(e.target), 600); }, onchange: (e) => guardarNotas(e.target) }, l.notas)));
}

export function formulario(l, { esNuevo, buscador, libros, api, guardarPortada, previsualizar, guardar, cancelar, eliminar }) {
  const inicial = limpiarLibro({ color: COLORES[Math.floor(Math.random() * COLORES.length)], ...l, titulo: l.titulo || '-' });
  if (!l.titulo) inicial.titulo = '';
  const valores = (c) => [...new Set(libros.map((x) => x[c]).filter(Boolean))].sort((a, b) => a.localeCompare(b, idiomaActual(), { numeric: true }));
  const campo = (c, props = {}) => {
    const entrada = h('input', { name: c, value: inicial[c], maxlength: '300', autocomplete: 'off', 'aria-label': t(c), ...props });
    const nodo = ['autor', 'editorial', 'genero', 'estante'].includes(c) ? conSugerencias(entrada, [...new Set([...valores(c), ...(c === 'genero' ? t('generos') : [])])]) : entrada;
    return h('div', { className: `campo campo-${c}` }, h('span', { onclick: () => entrada.focus() }, t(c)), nodo);
  };
  const fallo = h('p', { className: 'fallo', role: 'alert' });
  const color = h('input', { type: 'color', name: 'color', value: inicial.color, 'aria-label': t('color') });
  const marcarColor = () => nodo.querySelectorAll('.colores button').forEach((b, i) => b.setAttribute('aria-pressed', String(COLORES[i] === color.value)));
  color.addEventListener('input', marcarColor);
  const area = (c, rows) => h('label', { className: 'campo' }, t(c), h('textarea', { name: c, rows, maxlength: '3000' }, inicial[c]));
  // Con repisa se elige cómo está; sin repisa, por qué está fuera.
  const enRepisa = h('label', { className: 'campo' }, t('posicion'), h('select', { name: 'posicion' }, POSICIONES.map((p) => h('option', { value: p, selected: p === inicial.posicion }, t(`posicion_${p}`)))));
  const enFuera = h('label', { className: 'campo' }, t('sin_estante'), h('select', { name: 'fuera' }, FUERA.map((f) => h('option', { value: f, selected: f === (inicial.fuera ?? '') }, f ? t(`fuera_${f}`) : di('Sin indicar por qué', 'No reason given')))));
  const verLugar = () => { const con = !!nodo.elements.estante.value.trim(); enRepisa.hidden = !con; enFuera.hidden = con; };
  let portada = inicial.portada, isbn = inicial.isbn, original = null, bajando = false, cambio = 0;
  /** Guarda la imagen y la pone de portada. `foto` queda aparte para volver a ajustarla sin perder calidad. */
  async function ponerImagen(imagen, foto = imagen) {
    const yo = ++cambio;
    bajando = true; pintarPortada();
    const r = await comoPortada(imagen).then(guardarPortada).catch(() => ({ error: 'malaPortada' }));
    if (yo !== cambio) return;
    bajando = false;
    if (r.error) { pintarPortada(); fallo.textContent = t(r.error); fallo.scrollIntoView({ block: 'center' }); return; }
    portada = r.nombre; original = foto; pintarPortada(); ver();
  }
  const ajustar = async (fuente) => {
    try {
      fuente ??= original ?? await (await fetch(`/portadas/${portada}`)).blob();
      const lista = await ajustarEsquinas(fuente);
      if (lista && nodo.isConnected) await ponerImagen(lista, fuente);
    } catch (e) { console.error(e); fallo.textContent = t('malaPortada'); }
  };
  const archivo = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { const f = archivo.files[0]; archivo.value = ''; if (f) ponerImagen(f); } });
  const zonaPortada = h('div', { className: 'zona-portada' });
  const accion = (texto, onclick, foco) => h('button', { type: 'button', 'data-foco': foco, onclick }, texto);
  const pintarPortada = () => zonaPortada.replaceChildren(
    h('button', { type: 'button', className: 'tapa-caja', 'data-foco': 'tapa', 'aria-label': portada ? di('Cambiar la portada', 'Change the cover') : t('elegirPortada'), onclick: () => archivo.click() },
      bajando ? espera(di('Poniendo portada…', 'Adding cover…'), true) : portada ? h('img', { src: `/portadas/${portada}`, alt: t('portada') }) : h('span', {}, di('Pega, arrastra o elige la portada', 'Paste, drag or choose the cover'))),
    h('div', { className: 'tapa-acciones' }, accion(di('Tomar foto', 'Take photo'), async () => { const f = await tomarFoto(api); if (f && nodo.isConnected) ajustar(f); }, 'tomar'),
      portada && !bajando ? [accion(di('Ajustar', 'Adjust'), () => ajustar(), 'ajustar'), accion(di('Quitar', 'Remove'), () => { cambio++; portada = ''; original = null; pintarPortada(); ver(); }, 'quitar')] : []));
  const leer = () => {
    const d = Object.fromEntries(new FormData(nodo));
    return { ...inicial, ...d, portada, isbn, grosor: Number(d.grosor), tinta: d.color === inicial.color ? inicial.tinta : tintaPara(d.color) };
  };
  const ver = () => { fallo.textContent = ''; previsualizar(limpiarLibro({ ...leer(), titulo: leer().titulo.trim() || t('titulo') })); };
  let ocupado = false;
  const intentar = async (accion) => {
    if (ocupado) return;
    ocupado = true;
    const error = await accion();
    ocupado = false;
    if (error) fallo.textContent = t(error);
  };
  const nodo = h('form', {
    className: 'ficha', novalidate: true, oninput: (e) => { if (e.target.name === 'estante') verLugar(); if (['titulo', 'autor', 'editorial', 'descripcion', 'color', 'grosor'].includes(e.target.name)) ver(); },
    onsubmit: async (e) => {
      e.preventDefault();
      const libro = limpiarLibro(leer()), otro = !!e.submitter?.dataset.otro;
      if (!libro.titulo) { fallo.textContent = t('faltaTitulo'); nodo.elements.titulo.focus(); return; }
      const repetido = esNuevo && buscarRepetido(libro, libros);
      if (repetido && !await preguntar({ clase: 'p-doble', libros: [repetido, repetido], titulo: di('Ya tienes este libro', 'You already have this book'), texto: t('repetido', repetido.titulo), si: di('Agregar otro', 'Add another'), no: di('No agregar', 'Don’t add') })) return;
      intentar(() => guardar(libro, otro));
    },
  },
  h('div', { className: 'alta-titulo' }, h('h2', {}, t(esNuevo ? 'nuevo' : 'editarLibro')), buscador && h('button', { type: 'button', className: 'texto', 'data-foco': 'volver', onclick: () => irA('buscar') }, di('Buscar otra edición', 'Look for another edition'))),
  h('div', { className: 'alta-tapa' }, zonaPortada, h('div', {}, campo('titulo', { required: true }), campo('autor'), campo('editorial'))), archivo,
  h('div', { className: 'par' }, campo('anio', { inputmode: 'numeric', maxlength: '20' }), campo('genero')),
  h('div', { className: 'par' }, campo('estante', { placeholder: t('sin_estante'), 'data-foco': 'form-estante' }), enRepisa, enFuera),
  h('details', { className: 'alta-mas', open: !esNuevo }, h('summary', {}, di('Más detalles', 'More details')), h('div', {},
    area('descripcion', '4'), campo('escrito'), area('momento', '3'), area('biografia', '3'),
    h('div', { className: 'campo' }, t('color'), h('div', { className: 'colores' }, color, COLORES.map((c) =>
      h('button', { type: 'button', 'aria-label': `${t('color')} ${c}`, style: { background: c }, 'aria-pressed': String(c === inicial.color), onclick: () => { color.value = c; marcarColor(); ver(); } })))),
    h('label', { className: 'campo' }, t('grosor'), h('input', { type: 'range', name: 'grosor', min: '1', max: '5', step: '1', value: String(Math.round(inicial.grosor)) })))),
  h('div', { className: 'alta-pie' }, fallo, h('div', { className: 'pie' },
    h('button', { className: 'primario', 'data-foco': 'guardar' }, esNuevo ? di('Guardar', 'Save') : t('guardar')),
    esNuevo && h('button', { 'data-otro': '1', 'data-foco': 'guardar-otro' }, di('Guardar y agregar otro', 'Save and add another')),
    h('button', { type: 'button', className: esNuevo ? 'texto' : '', onclick: cancelar }, t('cancelar')),
    !esNuevo && h('button', { type: 'button', className: 'texto eliminar', onclick: () => intentar(eliminar) }, t('eliminar')))));
  pintarPortada(); verLugar();
  const alAbrir = leer(), igual = (c, d) => JSON.stringify(alAbrir[c]) === JSON.stringify(d[c]);
  /** Los campos que cambiaron, por su nombre en pantalla. */
  const cambios = () => { const d = leer(); return Object.keys(d).filter((c) => !['tinta', 'isbn'].includes(c) && !igual(c, d)).map((c) => t(c)); };
  // Lo que puso el último resultado (o la recomendación de donde viene): al elegir otro se reemplaza entero.
  const puesto = esNuevo ? { ...inicial } : {};
  /** Pone los datos de la edición elegida; quedan en el formulario para corregirlos. */
  async function rellenar(d) {
    const yo = ++cambio, mio = libros.find((x) => esMismoLibro(x, d)), delAutor = libros.filter((x) => normalizar(x.autor) === normalizar(d.autor));
    // Lo que la biblioteca ya sabe de la obra y del autor se aprovecha, con sus mismos nombres.
    const datos = { ...d, titulo: mio?.titulo ?? d.titulo, autor: delAutor[0]?.autor ?? d.autor, editorial: editorialConocida(d.editorial, valores('editorial')), escrito: d.escrito || mio?.escrito, genero: mio?.genero || delAutor.find((x) => x.genero)?.genero,
      descripcion: mio?.descripcion, momento: mio?.momento, biografia: delAutor.find((x) => x.biografia)?.biografia || d.biografia };
    for (const c of ['titulo', 'autor', 'editorial', 'anio', 'escrito', 'biografia', 'genero', 'descripcion', 'momento']) {
      const el = nodo.elements[c], nuevo = String(datos[c] ?? ''), suyo = !el.value || el.value === puesto[c];
      // Lo escrito a mano se respeta si el resultado no trae ese dato; la categoría y los textos largos, siempre.
      if (suyo || (nuevo && !['genero', 'descripcion', 'momento', 'biografia'].includes(c))) { el.value = nuevo; puesto[c] = nuevo; }
    }
    if (portada && portada === puesto.portada) { portada = ''; original = null; }
    isbn = d.isbn || undefined;
    bajando = !!d.tapa && !portada;
    irA('datos'); pintarPortada(); ver();
    if (!bajando) return;
    const g = await fetch(`/tapa/${d.tapa}`).then(async (r) => (r.ok ? guardarPortada(await comoPortada(await r.blob())) : null)).catch(() => null);
    if (yo !== cambio || !nodo.isConnected) return; // eligió otra o puso la suya
    bajando = false;
    if (g?.nombre) { portada = puesto.portada = g.nombre; original = null; }
    pintarPortada(); ver();
  }
  const raiz = buscador ? h('div', { className: 'alta' }, buscador.nodo, nodo) : nodo;
  function irA(paso) {
    if (!buscador) return;
    const datos = paso === 'datos';
    buscador.apagar();
    buscador.nodo.hidden = datos; nodo.hidden = !datos;
    raiz.closest('.panel')?.scrollTo(0, 0);
    if (datos) nodo.elements.titulo.focus({ preventScroll: true }); else buscador.empezar();
  }
  /* Pegar o soltar una imagen sirve en cualquiera de los dos pasos. */
  const recibir = (e, datos) => { const f = imagenDe(datos); if (!f) return; e.preventDefault(); irA('datos'); ponerImagen(f); };
  const alPegar = (e) => { if (!nodo.isConnected) document.removeEventListener('paste', alPegar); else if (!document.querySelector('dialog[open]')) recibir(e, e.clipboardData); };
  document.addEventListener('paste', alPegar);
  const encima = (si) => raiz.classList.toggle('soltando', si);
  raiz.addEventListener('dragover', (e) => { if (![...e.dataTransfer.items].some((x) => x.kind === 'file')) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; encima(true); });
  raiz.addEventListener('dragleave', (e) => { if (!raiz.contains(e.relatedTarget)) encima(false); });
  raiz.addEventListener('drop', (e) => { encima(false); recibir(e, { files: e.dataTransfer.files, types: [], getData: () => '' }); });
  if (buscador) nodo.hidden = true;
  return {
    nodo: raiz, rellenar, cancelar, cambios, esNuevo, aMano: () => irA('datos'), libro: () => limpiarLibro({ ...leer(), titulo: leer().titulo.trim() || t('titulo') }),
    empezar: () => { if (buscador && l.titulo) buscador.buscar([l.titulo, l.autor].filter(Boolean).join(' ')); else if (buscador) buscador.empezar(); else nodo.elements.titulo.focus(); },
  };
}
