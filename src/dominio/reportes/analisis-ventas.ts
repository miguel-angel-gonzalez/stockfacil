import { MedioPago } from '../constantes';
import { diaDe } from '../fechas';
import { Producto } from '../entidades/producto';
import { Venta } from '../entidades/venta';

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

export interface FilaRotacion {
  productoId: string;
  nombre: string;
  unidades: number;
  ventas: number;
  costo: number;
}

export interface FilaMargenCategoria {
  categoria: string;
  ventas: number;
  costo: number;
  margen: number;
  margenPorcentaje: number;
}

export interface FilaExistencia {
  codigo: string;
  nombre: string;
  categoria: string;
  local: number;
  bodega: number;
  total: number;
  costo: number;
  valor: number;
}

/**
 * Indicadores de un conjunto de ventas ya filtrado por periodo (HU-10).
 * Usa el precio y el costo guardados en cada línea del comprobante.
 */
export class AnalisisVentas {
  constructor(private readonly ventas: readonly Venta[]) {}

  resumen(): ResumenVentas {
    const ventas = this.ventas.reduce((s, v) => s + v.total, 0);
    const costo = this.ventas.reduce((s, v) => s + v.costoTotal, 0);
    const porDia: Record<string, number> = {};
    const porMedioPago: Partial<Record<MedioPago, number>> = {};
    for (const v of this.ventas) {
      const dia = diaDe(v.fecha);
      porDia[dia] = (porDia[dia] ?? 0) + v.total;
      porMedioPago[v.medioPago] = (porMedioPago[v.medioPago] ?? 0) + v.total;
    }
    return {
      comprobantes: this.ventas.length,
      ventas,
      costo,
      margen: ventas - costo,
      margenPorcentaje: ventas ? (ventas - costo) / ventas : 0,
      ticketPromedio: this.ventas.length ? ventas / this.ventas.length : 0,
      porDia,
      porMedioPago,
    };
  }

  /** Productos vendidos, de mayor a menor número de unidades. */
  rotacion(): FilaRotacion[] {
    const acumulado = new Map<string, FilaRotacion>();
    for (const v of this.ventas) {
      for (const l of v.lineas) {
        const fila = acumulado.get(l.productoId)
          ?? { productoId: l.productoId, nombre: l.nombre, unidades: 0, ventas: 0, costo: 0 };
        fila.unidades += l.cantidad;
        fila.ventas += l.subtotal;
        fila.costo += l.costoTotal;
        acumulado.set(l.productoId, fila);
      }
    }
    return [...acumulado.values()].sort((a, b) => b.unidades - a.unidades);
  }

  /** Ventas y margen por categoría, de mayor a menor venta. */
  margenPorCategoria(categoriaDe: (productoId: string) => string | undefined): FilaMargenCategoria[] {
    const acumulado = new Map<string, FilaMargenCategoria>();
    for (const r of this.rotacion()) {
      const categoria = categoriaDe(r.productoId) ?? 'Sin categoría';
      const fila = acumulado.get(categoria) ?? { categoria, ventas: 0, costo: 0, margen: 0, margenPorcentaje: 0 };
      fila.ventas += r.ventas;
      fila.costo += r.costo;
      acumulado.set(categoria, fila);
    }
    return [...acumulado.values()]
      .map((c) => ({ ...c, margen: c.ventas - c.costo, margenPorcentaje: c.ventas ? (c.ventas - c.costo) / c.ventas : 0 }))
      .sort((a, b) => b.ventas - a.ventas);
  }
}

/** Existencias valorizadas al último costo (solo productos activos). */
export function existenciasValorizadas(productos: readonly Producto[]): { filas: FilaExistencia[]; total: number } {
  const filas = productos.filter((p) => p.activo).map((p) => ({
    codigo: p.codigo,
    nombre: p.nombre,
    categoria: p.categoria,
    local: p.existencias.enLocal,
    bodega: p.existencias.enBodega,
    total: p.existencias.total,
    costo: p.costo,
    valor: p.valorAlCosto,
  }));
  return { filas, total: filas.reduce((s, f) => s + f.valor, 0) };
}
