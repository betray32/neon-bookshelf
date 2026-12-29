/** Apariencia de la interfaz: «clasica» (clasico.css sobre estilos.css), la inicial, o «moderna» (solo estilos.css). Se guarda en este computador al elegirla en Ajustes. */
// «look» y no «apariencia»: esa clave antigua se escribía sola al abrir la app, así que no dice qué eligió la persona.
export const apariencia = () => (localStorage.getItem('look') === 'moderna' ? 'moderna' : 'clasica');
export function vestirApp(nueva) {
  if (nueva) localStorage.setItem('look', nueva);
  document.documentElement.classList.toggle('clasico', apariencia() === 'clasica');
}
