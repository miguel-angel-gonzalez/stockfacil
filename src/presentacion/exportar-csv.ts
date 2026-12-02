import type { Response } from 'express';
import { ExportableCsv } from '../dominio/reportes/reportes-csv';

/** Envía cualquier documento exportable como archivo CSV descargable. */
export function enviarCsv(res: Response, documento: ExportableCsv): void {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${documento.nombreArchivo}"`);
  res.send(documento.aCsv());
}
