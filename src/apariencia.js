/** Apariencia de la interfaz: «moderna» (estilos.css) o «clasica» (encima, clasico.css). Se guarda en este computador. */
export const apariencia = () => (localStorage.getItem('apariencia') === 'clasica' ? 'clasica' : 'moderna');
export function vestirApp(nueva = apariencia()) {
  localStorage.setItem('apariencia', nueva);
  document.documentElement.classList.toggle('clasico', nueva === 'clasica');
}
