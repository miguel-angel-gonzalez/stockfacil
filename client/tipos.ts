/** Formas de las respuestas de la API que usa el cliente web. */

export type Rol = 'admin' | 'cajero' | 'bodeguero';
export type Ubicacion = 'local' | 'bodega';
export type MedioPago = 'efectivo' | 'tarjeta' | 'transferencia';

export const ROLES: Record<Rol, string> = { admin: 'Administrador', cajero: 'Cajero', bodeguero: 'Bodeguero' };
export const UBICACIONES: Record<Ubicacion, string> = { local: 'Local', bodega: 'Bodega' };
export const MEDIOS_PAGO: Record<MedioPago, string> = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia' };

export interface UsuarioSesion {
  id: string;
  usuario: string;
  nombre: string;
  rol: Rol;
  rolNombre: string;
  activo: boolean;
  vistas: string[];
}

export interface Producto {
  id: string;
  codigo: string;
  codigoBarras: string;
  nombre: string;
  categoria: string;
  unidad: string;
  costo: number;
  precio: number;
  stockMinimo: number;
  ubicacion: string;
  proveedorId: string;
  activo: boolean;
  existencias: { local: number; bodega: number };
  total: number;
  estado: 'inactivo' | 'agotado' | 'bajo_minimo' | 'normal';
  pedidoSugerido: number;
  valorAlCosto: number;
  proveedorNombre?: string;
}

export interface Movimiento {
  id: string;
  fecha: string;
  productoId: string;
  tipo: string;
  tipoNombre: string;
  ubicacion: Ubicacion;
  ubicacionNombre: string;
  cantidad: number;
  entrada: number;
  salida: number;
  saldo: number;
  referencia: string;
  nota: string;
  productoNombre: string;
  usuarioNombre: string;
}

export interface LineaVenta {
  productoId: string;
  nombre: string;
  cantidad: number;
  precio: number;
  costo: number;
}

export interface Venta {
  id: string;
  numero: number;
  fecha: string;
  lineas: LineaVenta[];
  total: number;
  medioPago: MedioPago;
  medioPagoNombre: string;
  recibido: number;
  cambio: number;
  cliente: string;
  articulos: number;
  usuarioNombre: string;
}

export interface Proveedor {
  id: string;
  nit: string;
  nombre: string;
  contacto: string;
  telefono: string;
  correo: string;
  cantidadProductos: number;
}

export interface ResumenVentas {
  comprobantes: number;
  ventas: number;
  costo: number;
  margen: number;
  margenPorcentaje: number;
  ticketPromedio: number;
  porDia: Record<string, number>;
  porMedioPago: Partial<Record<MedioPago, number>>;
}

export interface Tablero {
  dia: string;
  ventasDia: ResumenVentas;
  ventasMes: ResumenVentas;
  inventarioValorizado: number;
  referenciasActivas: number;
  bajoMinimo: Producto[];
  agotadosEnLocal: Producto[];
  serie: { dia: string; total: number }[];
  recientes: Movimiento[];
}

export interface Reporte {
  desde: string;
  hasta: string;
  resumen: ResumenVentas;
  rotacion: { productoId: string; nombre: string; unidades: number; ventas: number; costo: number }[];
  margenPorCategoria: { categoria: string; ventas: number; costo: number; margen: number; margenPorcentaje: number }[];
  existencias: { filas: { codigo: string; nombre: string; categoria: string; local: number; bodega: number; total: number; costo: number; valor: number }[]; total: number };
  sinVentas: string[];
}

export interface Alertas {
  bajoMinimo: Producto[];
  agotadosEnLocal: Producto[];
}
