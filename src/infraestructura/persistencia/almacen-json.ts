import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatosMovimiento, Movimiento } from '../../dominio/entidades/movimiento';
import { DatosProducto, Producto } from '../../dominio/entidades/producto';
import { DatosProveedor, Proveedor } from '../../dominio/entidades/proveedor';
import { DatosUsuario, Usuario } from '../../dominio/entidades/usuario';
import { DatosVenta, Venta } from '../../dominio/entidades/venta';
import { TipoSecuencia } from '../../dominio/puertos';

/** Forma del archivo JSON: una colección por entidad, más los consecutivos. */
export interface EstadoPersistido {
  version: number;
  usuarios: DatosUsuario[];
  proveedores: DatosProveedor[];
  productos: DatosProducto[];
  movimientos: DatosMovimiento[];
  ventas: DatosVenta[];
  secuencias: Record<TipoSecuencia, number>;
}

export const VERSION_ESQUEMA = 2;

export function estadoVacio(): EstadoPersistido {
  return {
    version: VERSION_ESQUEMA,
    usuarios: [],
    proveedores: [],
    productos: [],
    movimientos: [],
    ventas: [],
    // El primer comprobante de venta es el N.º 1043, como en la numeración del negocio.
    secuencias: { usuario: 0, proveedor: 0, producto: 0, movimiento: 0, venta: 1042 },
  };
}

/**
 * Almacén de datos en un archivo JSON. Mantiene las entidades en memoria
 * (mapa de identidad) y escribe el archivo completo al confirmar cada
 * transacción, primero en un temporal y luego con un renombrado atómico.
 * Con ruta nula funciona solo en memoria (pruebas).
 */
export class AlmacenJson {
  usuarios = new Map<string, Usuario>();
  proveedores = new Map<string, Proveedor>();
  productos = new Map<string, Producto>();
  movimientos: Movimiento[] = [];
  movimientosPorId = new Map<string, Movimiento>();
  ventas: Venta[] = [];
  secuencias: Record<TipoSecuencia, number> = estadoVacio().secuencias;

  constructor(readonly ruta: string | null) {}

  /** Carga el archivo si existe. Devuelve false si no hay datos guardados. */
  cargar(): boolean {
    if (!this.ruta || !existsSync(this.ruta)) return false;
    const datos = JSON.parse(readFileSync(this.ruta, 'utf8')) as EstadoPersistido;
    if (datos.version !== VERSION_ESQUEMA) return false;
    this.reemplazar(datos);
    return true;
  }

  reemplazar(d: EstadoPersistido): void {
    this.usuarios = new Map(d.usuarios.map((x) => [x.id, Usuario.desdeDatos(x)]));
    this.proveedores = new Map(d.proveedores.map((x) => [x.id, Proveedor.desdeDatos(x)]));
    this.productos = new Map(d.productos.map((x) => [x.id, Producto.desdeDatos(x)]));
    this.movimientos = d.movimientos.map((x) => Movimiento.desdeDatos(x));
    this.movimientosPorId = new Map(this.movimientos.map((m) => [m.id, m]));
    this.ventas = d.ventas.map((x) => Venta.desdeDatos(x));
    this.secuencias = { ...estadoVacio().secuencias, ...d.secuencias };
  }

  exportar(): EstadoPersistido {
    return {
      version: VERSION_ESQUEMA,
      usuarios: [...this.usuarios.values()].map((x) => x.toJSON()),
      proveedores: [...this.proveedores.values()].map((x) => x.toJSON()),
      productos: [...this.productos.values()].map((x) => x.toJSON()),
      movimientos: this.movimientos.map((x) => x.toJSON()),
      ventas: this.ventas.map((x) => x.toJSON()),
      secuencias: { ...this.secuencias },
    };
  }

  persistir(): void {
    if (!this.ruta) return;
    mkdirSync(dirname(this.ruta), { recursive: true });
    const temporal = this.ruta + '.tmp';
    writeFileSync(temporal, JSON.stringify(this.exportar()), 'utf8');
    renameSync(temporal, this.ruta);
  }
}
