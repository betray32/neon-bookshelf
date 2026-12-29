/** Íconos de línea de la interfaz: un solo trazo, sin color propio. Siempre acompañan a un texto o a un aria-label. */
const TRAZOS = {
  buscar: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  cerrar: '<path d="m6 6 12 12M18 6 6 18"/>',
  agregar: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M6 12h12"/>',
  portadas: '<rect x="4" y="4" width="6.5" height="7.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="7.5" rx="1.6"/><path d="M4 15.5h6.500M13.500 15.500H20M4 19.500h4M13.500 19.500h4"/>',
  lomos: '<rect x="4" y="4" width="4.500" height="16" rx="1.300"/><rect x="8.500" y="7" width="4" height="13" rx="1.300"/><path d="m14.600 6.700 3-.8a1 1 0 0 1 1.200.7l2.700 11.200a1 1 0 0 1-.7 1.200l-2.600.7a1 1 0 0 1-1.200-.7L13.900 7.900a1 1 0 0 1 .7-1.200Z"/>',
  organizar: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  lista: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.010M4.500 12h.010M4.500 17.500h.010"/>',
  gastos: '<rect x="3.500" y="6" width="17" height="13" rx="3"/><path d="M3.500 10h17M15.500 15h1.500"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v2.700M12 17.800v2.700M3.500 12h2.700M17.800 12h2.700M6 6l1.900 1.900M16.100 16.100 18 18M18 6l-1.900 1.900M7.900 16.100 6 18"/>',
  estar: '<path d="M5 11V8.500A3.500 3.500 0 0 1 8.500 5h7A3.500 3.500 0 0 1 19 8.500V11"/><path d="M7.500 14v-1a2.300 2.300 0 0 0-4.500 0v4.500h18V13a2.300 2.300 0 0 0-4.500 0v1ZM5.500 17.500V20M18.500 17.500V20"/>',
  descubrir: '<circle cx="12" cy="12" r="8.500"/><path d="m15.500 8.500-2 5-5 2 2-5Z"/>',
  autores: '<path d="M19.500 4.500C12 4.500 7 9 7 15.500V17h1.500c6.500 0 11-5 11-12.500ZM4.500 19.500 13 11"/>',
  noticias: '<path d="M4 5.500h12.500V18a1.800 1.800 0 0 0 1.800 1.800H5.800A1.800 1.800 0 0 1 4 18ZM16.500 9H20v9a1.800 1.800 0 0 1-3.500 0M7 9h6.500M7 12.500h6.500M7 16h4"/>',
  clima: '<path d="M8 6.500a4 4 0 0 1 6.700 1.200M4.500 9.500 3 9M7 4 6.500 2.500M12 4l.8-1.500"/><path d="M7.500 19.500a4 4 0 0 1-.3-8 5.200 5.200 0 0 1 9.900 1.200 3.400 3.400 0 0 1-.4 6.800Z"/>',
  radio: '<rect x="3.5" y="8.500" width="17" height="11" rx="3"/><path d="M7 8.500 16.500 4M14 12.500h3.500M14 15.500h3.500"/><circle cx="8.800" cy="14" r="2.300"/>',
  apagar: '<path d="M12 4v7.500M7.300 7.300a6.800 6.800 0 1 0 9.400 0"/>',
  editar: '<path d="m4.500 19.500 1-4.200L15.800 5a2 2 0 0 1 2.800 0l.4.400a2 2 0 0 1 0 2.800L8.700 18.500ZM14 7l3 3"/>',
  ficha: '<path d="M12 7c-2-1.500-4.500-2-8-2v13c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2V5c-3.500 0-6 .5-8 2ZM12 7v13"/>',
  estado: '<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z"/>',
  estrella: '<path d="m12 4 2.500 5.100 5.500.8-4 3.900.9 5.600-4.900-2.600-4.900 2.600.9-5.600-4-3.900 5.500-.8Z"/>',
  baul: '<path d="M4 11V9.500A4.500 4.500 0 0 1 8.500 5h7A4.500 4.500 0 0 1 20 9.500V11M4 11h16v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1ZM10.500 11v3h3v-3"/>',
  mueble: '<rect x="5" y="3.500" width="14" height="17" rx="1.800"/><path d="M5 9h14M5 14.500h14"/>',
  volver: '<path d="M8.500 5 4 9.500 8.500 14M4 9.500h10a5.500 5.500 0 0 1 0 11h-3"/>',
  teclado: '<rect x="3" y="6.500" width="18" height="11.500" rx="2.500"/><path d="M7 10.500h.010M10.300 10.500h.010M13.700 10.500h.010M17 10.500h.010M8 14.500h8"/>',
  juegos: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.800 8.800h.010M15.200 8.800h.010M12 12h.010M8.800 15.200h.010M15.200 15.200h.010"/>',
};
export function icono(nombre) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `ico ico-${nombre}`); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = TRAZOS[nombre];
  return s;
}
