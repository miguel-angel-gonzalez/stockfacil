import { Inject, Injectable } from '@nestjs/common';
import { ErrorDominio } from '../dominio/errores';
import { diaDe, esDia, sumarDias } from '../dominio/fechas';
import { Movimiento } from '../dominio/entidades/movimiento';
import { Producto } from '../dominio/entidades/producto';
import {
  AnalisisVentas, existenciasValorizadas, FilaExistencia, FilaMargenCategoria, FilaRotacion, ResumenVentas,
} from '../dominio/reportes/analisis-ventas';
import { ReporteExistencias, ReporteRotacion } from '../dominio/reportes/reportes-csv';
import { REPOSITORIO_PRODUCTOS, REPOSITORIO_VENTAS, RepositorioProductos, RepositorioVentas } from '../dominio/puertos';
import { AlertasService } from './alertas.service';
import { InventarioService } from './inventario.service';
import { VentasService } from './ventas.service';

export interface Periodo {
  desde: string;
  hasta: string;
}

export interface ReportePeriodo extends Periodo {
  resumen: ResumenVentas;
  rotacion: FilaRotacion[];
  margenPorCategoria: FilaMargenCategoria[];
  existencias: { filas: FilaExistencia[]; total: number };
  sinVentas: string[];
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

/** Reportes del periodo (HU-10) y tablero de inicio. */
@Injectable()
export class ReportesService {
  constructor(
    @Inject(REPOSITORIO_PRODUCTOS) private readonly productos: RepositorioProductos,
    @Inject(REPOSITORIO_VENTAS) private readonly repositorioVentas: RepositorioVentas,
    private readonly ventas: VentasService,
    private readonly alertas: AlertasService,
    private readonly inventario: InventarioService,
  ) {}

  /**
   * Día de referencia del tablero: el día de la última venta registrada o, si no
   * hay ventas, el día actual en Colombia.
   */
  async diaDeReferencia(): Promise<string> {
    const ventas = await this.repositorioVentas.listar();
    return ventas.length ? diaDe(ventas[ventas.length - 1].fecha) : diaDe(new Date());
  }

  /** Periodo por defecto: del primer día del mes al día de referencia. */
  async periodo(desde?: string, hasta?: string): Promise<Periodo> {
    if ((desde && !esDia(desde)) || (hasta && !esDia(hasta))) throw new ErrorDominio('Las fechas deben tener el formato AAAA-MM-DD.');
    const fin = hasta || (await this.diaDeReferencia());
    const inicio = desde || fin.slice(0, 8) + '01';
    if (inicio > fin) throw new ErrorDominio('La fecha inicial no puede ser posterior a la final.');
    return { desde: inicio, hasta: fin };
  }

  async resumenVentas(desde?: string, hasta?: string): Promise<ResumenVentas> {
    return new AnalisisVentas(await this.ventas.listar(desde, hasta)).resumen();
  }

  async reporte(desde?: string, hasta?: string): Promise<ReportePeriodo> {
    const periodo = await this.periodo(desde, hasta);
    const analisis = new AnalisisVentas(await this.ventas.listar(periodo.desde, periodo.hasta));
    const productos = await this.productos.listar();
    const categoria = new Map(productos.map((p) => [p.id, p.categoria]));
    const rotacion = analisis.rotacion();
    const vendidos = new Set(rotacion.map((r) => r.productoId));
    return {
      ...periodo,
      resumen: analisis.resumen(),
      rotacion,
      margenPorCategoria: analisis.margenPorCategoria((id) => categoria.get(id)),
      existencias: existenciasValorizadas(productos),
      sinVentas: productos.filter((p) => p.activo && !vendidos.has(p.id)).map((p) => p.nombre),
    };
  }

  async rotacionCsv(desde?: string, hasta?: string): Promise<ReporteRotacion> {
    const periodo = await this.periodo(desde, hasta);
    const analisis = new AnalisisVentas(await this.ventas.listar(periodo.desde, periodo.hasta));
    return new ReporteRotacion(periodo.desde, periodo.hasta, analisis.rotacion());
  }

  async existenciasCsv(): Promise<ReporteExistencias> {
    return new ReporteExistencias(diaDe(new Date()), existenciasValorizadas(await this.productos.listar()).filas);
  }

  async tablero(dia?: string): Promise<Tablero> {
    if (dia && !esDia(dia)) throw new ErrorDominio('La fecha debe tener el formato AAAA-MM-DD.');
    const hoy = dia || (await this.diaDeReferencia());
    const inicioSerie = sumarDias(hoy, -13);
    const serieResumen = await this.resumenVentas(inicioSerie, hoy);
    const existencias = existenciasValorizadas(await this.productos.listar());
    return {
      dia: hoy,
      ventasDia: await this.resumenVentas(hoy, hoy),
      ventasMes: await this.resumenVentas(hoy.slice(0, 8) + '01', hoy),
      inventarioValorizado: existencias.total,
      referenciasActivas: existencias.filas.length,
      bajoMinimo: await this.alertas.bajoMinimo(),
      agotadosEnLocal: await this.alertas.agotadosEnLocal(),
      serie: Array.from({ length: 14 }, (_, i) => {
        const d = sumarDias(inicioSerie, i);
        return { dia: d, total: serieResumen.porDia[d] ?? 0 };
      }),
      recientes: await this.inventario.recientes(8),
    };
  }
}
