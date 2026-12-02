import { Producto } from './tipos.js';

/** Utilidades de la interfaz: selección de elementos, formato de cifras y fechas. */

export const $ = <T extends Element = HTMLElement>(selector: string, raiz: ParentNode = document): T => {
  const el = raiz.querySelector<T>(selector);
  if (!el) throw new Error(`No se encontró el elemento ${selector}`);
  return el;
};

export const $$ = <T extends Element = HTMLElement>(selector: string, raiz: ParentNode = document): T[] =>
  Array.from(raiz.querySelectorAll<T>(selector));

const ENTIDADES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escapa el texto antes de insertarlo en HTML. */
export const esc = (v: unknown): string => String(v ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);

const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export const dinero = (n: number): string => cop.format(Math.round(n || 0));
export const entero = (n: number): string => new Intl.NumberFormat('es-CO').format(n || 0);
export const pct = (n: number): string => (n * 100).toFixed(1).replace('.', ',') + ' %';
export const fechaHora = (iso: string): string =>
  new Date(iso).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const fechaLarga = (iso: string): string => new Date(iso).toLocaleString('es-CO');
export const diaLegible = (dia: string): string =>
  new Date(dia + 'T12:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });

/** Campos de un formulario como texto, sin espacios sobrantes. */
export function datosFormulario(form: HTMLFormElement): Record<string, string> {
  const datos: Record<string, string> = {};
  new FormData(form).forEach((v, k) => { datos[k] = typeof v === 'string' ? v.trim() : ''; });
  return datos;
}

/** Número de un campo del formulario; vacío se envía como "no informado". */
export const numeroOpcional = (v: string | undefined): number | undefined => (v === undefined || v === '' ? undefined : Number(v));

/** Etiqueta del estado de existencias de un producto. */
export function etiquetaEstado(p: Producto): string {
  switch (p.estado) {
    case 'inactivo': return '<span class="badge muted">Inactivo</span>';
    case 'agotado': return '<span class="badge danger">Agotado</span>';
    case 'bajo_minimo': return '<span class="badge warn">Bajo mínimo</span>';
    default: return '<span class="badge ok">Normal</span>';
  }
}

/** Opciones de un select de productos activos, ordenadas por nombre. */
export function opcionesProductos(productos: Producto[], seleccionado?: string): string {
  return productos.filter((p) => p.activo)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map((p) => `<option value="${esc(p.id)}" ${p.id === seleccionado ? 'selected' : ''}>${esc(p.codigo)} · ${esc(p.nombre)}</option>`)
    .join('');
}
