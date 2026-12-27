/** Crea elementos usando siempre texto plano: ningún dato del inventario se interpreta como HTML. */
export function h(etiqueta, props = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k === 'className' ? 'class' : k, v === true ? '' : v);
  }
  el.append(...hijos.flat().filter((x) => x != null && x !== false));
  return el;
}

/** Botones excluyentes. Si `soltable`, tocar el elegido lo quita. */
export function segmento(nombre, etiqueta, opciones, actual, elegir, soltable = false) {
  return h('div', { className: 'segmento', role: 'group', 'aria-label': etiqueta }, opciones.map(([id, texto]) =>
    h('button', { type: 'button', 'aria-pressed': String(id === actual), 'data-foco': `${nombre}-${id}`, onclick: () => elegir(soltable && id === actual ? '' : id) }, texto)));
}

const MONEDAS = { CL: 'CLP', MX: 'MXN', AR: 'ARS', CO: 'COP', PE: 'PEN', US: 'USD', GB: 'GBP', ES: 'EUR', BR: 'BRL', UY: 'UYU' };
export const LISTA_MONEDAS = [...Object.values(MONEDAS)].sort();
export const moneda = () => localStorage.getItem('moneda') ?? MONEDAS[window.biblioteca.region] ?? 'USD';
export function formatoMoneda(idioma, corto = false) {
  return new Intl.NumberFormat(`${idioma}-${window.biblioteca.region || 'US'}`, { style: 'currency', currency: moneda(), ...(corto ? { notation: 'compact', maximumFractionDigits: 1 } : {}) });
}
export const usaDecimales = () => new Intl.NumberFormat('en', { style: 'currency', currency: moneda() }).resolvedOptions().maximumFractionDigits > 0 && !['COP'].includes(moneda());
