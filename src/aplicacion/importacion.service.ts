import { Injectable } from '@nestjs/common';
import { COLUMNAS_IMPORTACION } from '../dominio/constantes';
import { Csv } from '../dominio/csv';
import { ErrorDominio } from '../dominio/errores';
import { Actor, Fecha } from './inventario.service';
import { ProductosService } from './productos.service';

export interface ResultadoImportacion {
  creados: number;
  errores: string[];
}

/**
 * Migración desde Excel (HU-11): carga masiva de productos desde un CSV.
 * Cada fila se guarda en su propia transacción; las filas con error se informan
 * con su número y no detienen la carga.
 */
@Injectable()
export class ImportacionService {
  constructor(private readonly productos: ProductosService) {}

  /** Convierte números escritos con formato colombiano (38.500 o 2,5). */
  private static numero(valor: unknown): number {
    return Number(String(valor ?? '').replace(/\./g, '').replace(',', '.'));
  }

  importarTexto(texto: string, usuario?: Actor | null, fecha?: Fecha): Promise<ResultadoImportacion> {
    return this.importarFilas(Csv.leer(texto), usuario, fecha);
  }

  async importarFilas(filas: string[][], usuario?: Actor | null, fecha?: Fecha): Promise<ResultadoImportacion> {
    if (!filas.length) throw new ErrorDominio('El archivo está vacío.');
    const encabezado = filas[0].map((h) => h.trim().toLowerCase());
    const faltantes = COLUMNAS_IMPORTACION.filter((c) => !encabezado.includes(c));
    if (faltantes.length) throw new ErrorDominio(`Faltan columnas en el archivo: ${faltantes.join(', ')}.`);
    const col = (fila: string[], nombre: string) => fila[encabezado.indexOf(nombre)];
    const num = ImportacionService.numero;

    const resultado: ResultadoImportacion = { creados: 0, errores: [] };
    for (const [i, fila] of filas.slice(1).entries()) {
      try {
        await this.productos.guardar({
          codigo: col(fila, 'codigo'),
          codigoBarras: col(fila, 'codigo_barras'),
          nombre: col(fila, 'nombre'),
          categoria: col(fila, 'categoria'),
          unidad: col(fila, 'unidad'),
          costo: num(col(fila, 'costo')),
          precio: num(col(fila, 'precio')),
          stockMinimo: num(col(fila, 'stock_minimo')),
          ubicacion: col(fila, 'ubicacion'),
          existenciaInicialLocal: num(col(fila, 'existencia_local') || 0),
          existenciaInicialBodega: num(col(fila, 'existencia_bodega') || 0),
        }, usuario, fecha);
        resultado.creados++;
      } catch (e) {
        if (!(e instanceof ErrorDominio)) throw e;
        resultado.errores.push(`Fila ${i + 2}: ${e.message}`);
      }
    }
    return resultado;
  }
}
