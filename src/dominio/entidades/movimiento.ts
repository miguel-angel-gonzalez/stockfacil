import { TipoMovimiento, TIPOS_MOVIMIENTO, Ubicacion, UBICACIONES } from '../constantes';

export interface DatosMovimiento {
  id: string;
  fecha: string;
  productoId: string;
  tipo: TipoMovimiento;
  ubicacion: Ubicacion;
  cantidad: number;
  costoUnitario: number;
  /** Saldo total del producto (local + bodega) después del movimiento. */
  saldo: number;
  /** Saldo de la ubicación afectada después del movimiento. */
  saldoUbicacion: number;
  referencia: string;
  nota: string;
  usuarioId: string;
}

/**
 * Movimiento de inventario: una línea del kárdex. Las entradas tienen cantidad
 * positiva y las salidas negativa. No se modifica después de registrado, salvo el
 * saldo de la salida de un traslado (que no cambia el total de la empresa).
 */
export class Movimiento {
  private constructor(private readonly datos: DatosMovimiento) {}

  static desdeDatos(d: DatosMovimiento): Movimiento {
    return new Movimiento({ ...d });
  }

  static registrar(d: DatosMovimiento): Movimiento {
    return new Movimiento({ ...d });
  }

  get id(): string { return this.datos.id; }
  get fecha(): string { return this.datos.fecha; }
  get productoId(): string { return this.datos.productoId; }
  get tipo(): TipoMovimiento { return this.datos.tipo; }
  get tipoNombre(): string { return TIPOS_MOVIMIENTO[this.datos.tipo]; }
  get ubicacion(): Ubicacion { return this.datos.ubicacion; }
  get ubicacionNombre(): string { return UBICACIONES[this.datos.ubicacion]; }
  get cantidad(): number { return this.datos.cantidad; }
  get costoUnitario(): number { return this.datos.costoUnitario; }
  get saldo(): number { return this.datos.saldo; }
  get saldoUbicacion(): number { return this.datos.saldoUbicacion; }
  get referencia(): string { return this.datos.referencia; }
  get nota(): string { return this.datos.nota; }
  get usuarioId(): string { return this.datos.usuarioId; }
  get entrada(): number { return this.cantidad > 0 ? this.cantidad : 0; }
  get salida(): number { return this.cantidad < 0 ? -this.cantidad : 0; }

  /** El traslado no cambia el total de la empresa: la salida muestra el mismo saldo que la entrada. */
  igualarSaldoTotal(saldo: number): void {
    this.datos.saldo = saldo;
  }

  /** Orden del kárdex: por fecha y, a igual fecha, por consecutivo. */
  static comparar(a: Movimiento, b: Movimiento): number {
    return a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id, 'es', { numeric: true });
  }

  toJSON(): DatosMovimiento {
    return { ...this.datos };
  }
}
