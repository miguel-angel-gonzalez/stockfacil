/** Catálogos fijos del dominio: ubicaciones, roles, permisos, tipos de movimiento y medios de pago. */

export const UBICACIONES = { local: 'Local', bodega: 'Bodega' } as const;
export type Ubicacion = keyof typeof UBICACIONES;

export const ROLES = {
  admin: 'Administrador',
  cajero: 'Cajero',
  bodeguero: 'Bodeguero',
} as const;
export type Rol = keyof typeof ROLES;

export const VISTAS = [
  'inicio', 'pos', 'ventas', 'productos', 'movimientos', 'kardex',
  'proveedores', 'alertas', 'reportes', 'usuarios', 'importar',
] as const;
export type Vista = (typeof VISTAS)[number];

/** Vistas a las que accede cada rol (la API aplica la misma matriz con el guard de roles). */
export const PERMISOS: Record<Rol, readonly Vista[]> = {
  admin: ['inicio', 'pos', 'ventas', 'productos', 'movimientos', 'kardex', 'proveedores', 'alertas', 'reportes', 'usuarios', 'importar'],
  cajero: ['inicio', 'pos', 'ventas', 'productos', 'alertas'],
  bodeguero: ['inicio', 'productos', 'movimientos', 'kardex', 'proveedores', 'alertas'],
};

export const TIPOS_MOVIMIENTO = {
  INICIAL: 'Saldo inicial',
  COMPRA: 'Entrada por compra',
  VENTA: 'Salida por venta',
  DEVOLUCION: 'Devolución de cliente',
  TRASLADO: 'Traslado',
  AJUSTE: 'Ajuste por conteo',
} as const;
export type TipoMovimiento = keyof typeof TIPOS_MOVIMIENTO;

export const MEDIOS_PAGO = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  transferencia: 'Transferencia',
} as const;
export type MedioPago = keyof typeof MEDIOS_PAGO;

/** Columnas de la plantilla CSV para la migración desde Excel. */
export const COLUMNAS_IMPORTACION = [
  'codigo', 'codigo_barras', 'nombre', 'categoria', 'unidad', 'costo', 'precio',
  'stock_minimo', 'ubicacion', 'existencia_local', 'existencia_bodega',
] as const;

export function esRol(valor: unknown): valor is Rol {
  return typeof valor === 'string' && Object.prototype.hasOwnProperty.call(ROLES, valor);
}

export function esUbicacion(valor: unknown): valor is Ubicacion {
  return typeof valor === 'string' && Object.prototype.hasOwnProperty.call(UBICACIONES, valor);
}

export function esMedioPago(valor: unknown): valor is MedioPago {
  return typeof valor === 'string' && Object.prototype.hasOwnProperty.call(MEDIOS_PAGO, valor);
}

export function puedeAcceder(rol: Rol | undefined | null, vista: string): boolean {
  return !!rol && (PERMISOS[rol] ?? []).includes(vista as Vista);
}

/** Roles que tienen acceso a una vista (la API protege cada endpoint con esta lista). */
export function rolesConVista(vista: Vista): Rol[] {
  return (Object.keys(PERMISOS) as Rol[]).filter((rol) => PERMISOS[rol].includes(vista));
}
