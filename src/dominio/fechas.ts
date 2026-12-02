/**
 * Manejo de fechas del negocio. Las fechas se guardan en ISO 8601 (UTC) y los reportes
 * agrupan por día calendario de Colombia, para que una venta de las 7:30 p. m. no
 * quede en el día siguiente.
 */
export const ZONA_HORARIA = process.env.ZONA_HORARIA || 'America/Bogota';

const formatoDia = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA, year: 'numeric', month: '2-digit', day: '2-digit',
});

export function aIso(fecha?: Date | string | number): string {
  return (fecha !== undefined ? new Date(fecha) : new Date()).toISOString();
}

/** Día calendario (AAAA-MM-DD) en la zona horaria del negocio. */
export function diaDe(fecha: Date | string | number): string {
  return formatoDia.format(new Date(fecha));
}

const formatoLegible = new Intl.DateTimeFormat('es-CO', {
  timeZone: ZONA_HORARIA, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

/** Fecha y hora para documentos exportados (CSV), en la zona horaria del negocio. */
export function fechaHoraLegible(fecha: Date | string | number): string {
  return formatoLegible.format(new Date(fecha));
}

/** Suma (o resta) días a un día calendario AAAA-MM-DD. */
export function sumarDias(dia: string, dias: number): string {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

/** Valida el formato AAAA-MM-DD de un día. */
export function esDia(valor: unknown): valor is string {
  return typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor);
}

/** Indica si la fecha cae entre dos días (inclusive). Los límites vacíos no filtran. */
export function enRango(fecha: string, desde?: string, hasta?: string): boolean {
  const d = diaDe(fecha);
  return (!desde || d >= desde) && (!hasta || d <= hasta);
}
