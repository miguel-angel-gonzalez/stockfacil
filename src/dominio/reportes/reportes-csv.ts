import { COLUMNAS_IMPORTACION } from '../constantes';
import { Csv } from '../csv';
import { fechaHoraLegible } from '../fechas';
import { Movimiento } from '../entidades/movimiento';
import { FilaExistencia, FilaRotacion } from './analisis-ventas';

/** Cualquier documento que se puede descargar como CSV para abrir en Excel. */
export interface ExportableCsv {
  readonly nombreArchivo: string;
  aCsv(): string;
}

/**
 * Plantilla de los reportes CSV: cada subclase define el nombre del archivo,
 * los encabezados y las filas; la clase base arma el documento.
 */
export abstract class ReporteCsv implements ExportableCsv {
  abstract readonly nombreArchivo: string;
  protected abstract encabezados(): string[];
  protected abstract filas(): unknown[][];

  aCsv(): string {
    return Csv.escribir([this.encabezados(), ...this.filas()]);
  }
}

/** Kárdex de un producto (HU-07). */
export class ReporteKardex extends ReporteCsv {
  constructor(
    private readonly codigoProducto: string,
    private readonly movimientos: readonly Movimiento[],
    private readonly nombreUsuario: (id: string) => string,
  ) {
    super();
  }

  get nombreArchivo(): string { return `kardex_${this.codigoProducto}.csv`; }

  protected encabezados(): string[] {
    return ['Fecha', 'Movimiento', 'Ubicación', 'Entrada', 'Salida', 'Saldo', 'Referencia', 'Usuario'];
  }

  protected filas(): unknown[][] {
    return this.movimientos.map((m) => [
      fechaHoraLegible(m.fecha), m.tipoNombre, m.ubicacionNombre, m.entrada || '', m.salida || '',
      m.saldo, m.referencia, this.nombreUsuario(m.usuarioId),
    ]);
  }
}

/** Productos de mayor rotación del periodo (HU-10). */
export class ReporteRotacion extends ReporteCsv {
  constructor(private readonly desde: string, private readonly hasta: string, private readonly rotacion: readonly FilaRotacion[]) {
    super();
  }

  get nombreArchivo(): string { return `rotacion_${this.desde}_${this.hasta}.csv`; }

  protected encabezados(): string[] {
    return ['Producto', 'Unidades', 'Ventas', 'Costo', 'Margen'];
  }

  protected filas(): unknown[][] {
    return this.rotacion.map((r) => [r.nombre, r.unidades, r.ventas, r.costo, r.ventas - r.costo]);
  }
}

/** Existencias valorizadas al costo (HU-10). */
export class ReporteExistencias extends ReporteCsv {
  constructor(private readonly dia: string, private readonly existencias: readonly FilaExistencia[]) {
    super();
  }

  get nombreArchivo(): string { return `existencias_${this.dia}.csv`; }

  protected encabezados(): string[] {
    return ['Código', 'Producto', 'Categoría', 'Local', 'Bodega', 'Total', 'Costo', 'Valor'];
  }

  protected filas(): unknown[][] {
    return this.existencias.map((r) => [r.codigo, r.nombre, r.categoria, r.local, r.bodega, r.total, r.costo, r.valor]);
  }
}

/** Plantilla para la migración desde Excel (HU-11), con una fila de ejemplo. */
export class PlantillaImportacion extends ReporteCsv {
  readonly nombreArchivo = 'plantilla_productos.csv';

  protected encabezados(): string[] {
    return [...COLUMNAS_IMPORTACION];
  }

  protected filas(): unknown[][] {
    return [['TOR-1020', '7702041010202', 'Tornillo autoperforante 10 x 2" (caja x 100)', 'Tornillería', 'Caja', '9800', '15900', '10', 'Bodega B-02', '5', '20']];
  }
}
