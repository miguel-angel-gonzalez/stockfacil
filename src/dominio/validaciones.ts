import { ErrorDominio } from './errores';
import { esUbicacion, Ubicacion } from './constantes';

/** Reglas de validación compartidas por las entidades y los servicios. */

export function requerirEnteroPositivo(valor: unknown, etiqueta: string): number {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw new ErrorDominio(`${etiqueta} debe ser un número entero mayor que cero.`);
  return n;
}

export function requerirNoNegativo(valor: unknown, etiqueta: string): number {
  const n = Number(valor);
  if (valor === null || !Number.isFinite(n) || n < 0) throw new ErrorDominio(`${etiqueta} debe ser un número mayor o igual a cero.`);
  return n;
}

export function requerirTexto(valor: unknown, etiqueta: string): string {
  const s = String(valor ?? '').trim();
  if (!s) throw new ErrorDominio(`El campo «${etiqueta}» es obligatorio.`);
  return s;
}

export function textoOpcional(valor: unknown): string {
  return String(valor ?? '').trim();
}

export function requerirUbicacion(valor: unknown): Ubicacion {
  if (!esUbicacion(valor)) throw new ErrorDominio('Ubicación no válida.');
  return valor;
}
