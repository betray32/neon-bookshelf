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
  juegos: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.800 8.800h.010M15.200 8.800h.010M12 12h.010M8.800 15.200h.010M15.200 15.200h.010"/>',
};
export function icono(nombre) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `ico ico-${nombre}`); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = TRAZOS[nombre];
  return s;
}
