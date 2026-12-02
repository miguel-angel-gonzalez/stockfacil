import { ErrorDominio } from '../errores';
import { MedioPago } from '../constantes';

export interface DatosLineaVenta {
  productoId: string;
  nombre: string;
  cantidad: number;
  precio: number;
  costo: number;
}

/**
 * Línea del comprobante. Guarda el nombre, el precio y el costo vigentes en el
 * momento de la venta para que los reportes de margen no cambien después.
 */
export class LineaVenta {
  constructor(private readonly datos: DatosLineaVenta) {}

  get productoId(): string { return this.datos.productoId; }
  get nombre(): string { return this.datos.nombre; }
  get cantidad(): number { return this.datos.cantidad; }
  get precio(): number { return this.datos.precio; }
  get costo(): number { return this.datos.costo; }
  get subtotal(): number { return this.datos.cantidad * this.datos.precio; }
  get costoTotal(): number { return this.datos.cantidad * this.datos.costo; }

  toJSON(): DatosLineaVenta {
    return { ...this.datos };
  }
}

export interface DatosVenta {
  id: string;
  numero: number;
  fecha: string;
  lineas: DatosLineaVenta[];
  total: number;
  medioPago: MedioPago;
  recibido: number;
  cambio: number;
  cliente: string;
  usuarioId: string;
}

export interface NuevaVenta {
  numero: number;
  fecha: string;
  lineas: DatosLineaVenta[];
  medioPago: MedioPago;
  /** Efectivo recibido; si se omite se asume el pago exacto. */
  recibido?: number | string | null;
  cliente?: string;
  usuarioId: string;
}

/** Venta del punto de venta (comprobante interno numerado). */
export class Venta {
  static readonly CLIENTE_POR_DEFECTO = 'Consumidor final';

  private readonly lineasVenta: LineaVenta[];

  private constructor(private readonly datos: DatosVenta) {
    this.lineasVenta = datos.lineas.map((l) => new LineaVenta(l));
  }

  static desdeDatos(d: DatosVenta): Venta {
    return new Venta({ ...d, lineas: d.lineas.map((l) => ({ ...l })) });
  }

  /** Arma el comprobante, calcula el total y el cambio y valida el efectivo recibido. */
  static crear(n: NuevaVenta): Venta {
    if (!n.lineas.length) throw new ErrorDominio('Agregue al menos un producto a la venta.');
    const total = n.lineas.reduce((s, l) => s + l.cantidad * l.precio, 0);
    let recibido = total;
    if (n.medioPago === 'efectivo' && n.recibido !== undefined && n.recibido !== null && n.recibido !== '') {
      recibido = Number(n.recibido);
      if (!Number.isFinite(recibido) || recibido < total) throw new ErrorDominio('El efectivo recibido no cubre el total de la venta.');
    }
    return new Venta({
      id: 'V' + n.numero,
      numero: n.numero,
      fecha: n.fecha,
      lineas: n.lineas.map((l) => ({ ...l })),
      total,
      medioPago: n.medioPago,
      recibido,
      cambio: recibido - total,
      cliente: String(n.cliente ?? '').trim() || Venta.CLIENTE_POR_DEFECTO,
      usuarioId: n.usuarioId,
    });
  }

  get id(): string { return this.datos.id; }
  get numero(): number { return this.datos.numero; }
  get fecha(): string { return this.datos.fecha; }
  get lineas(): readonly LineaVenta[] { return this.lineasVenta; }
  get total(): number { return this.datos.total; }
  get medioPago(): MedioPago { return this.datos.medioPago; }
  get recibido(): number { return this.datos.recibido; }
  get cambio(): number { return this.datos.cambio; }
  get cliente(): string { return this.datos.cliente; }
  get usuarioId(): string { return this.datos.usuarioId; }
  get costoTotal(): number { return this.lineasVenta.reduce((s, l) => s + l.costoTotal, 0); }
  get articulos(): number { return this.lineasVenta.reduce((s, l) => s + l.cantidad, 0); }

  toJSON(): DatosVenta {
    return { ...this.datos, lineas: this.lineasVenta.map((l) => l.toJSON()) };
  }
}
