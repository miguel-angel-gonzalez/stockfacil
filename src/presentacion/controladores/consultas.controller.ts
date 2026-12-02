import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AlertasService } from '../../aplicacion/alertas.service';
import { ReportesService } from '../../aplicacion/reportes.service';
import { PeriodoDto } from '../dto/comunes';
import { enviarCsv } from '../exportar-csv';
import { Presentador } from '../presentadores';
import { RequiereVista } from '../seguridad/decoradores';

/** Tablero de inicio: indicadores del día y del mes, alertas y últimos movimientos. */
@Controller('tablero')
@RequiereVista('inicio')
export class TableroController {
  constructor(private readonly reportes: ReportesService, private readonly presentador: Presentador) {}

  @Get()
  async consultar(@Query('dia') dia?: string) {
    const t = await this.reportes.tablero(dia);
    const n = await this.presentador.nombres();
    return {
      ...t,
      bajoMinimo: t.bajoMinimo.map((p) => Presentador.producto(p, n)),
      agotadosEnLocal: t.agotadosEnLocal.map((p) => Presentador.producto(p, n)),
      recientes: t.recientes.map((m) => Presentador.movimiento(m, n)),
    };
  }
}

/** Alertas de stock mínimo y pedido sugerido (HU-09). */
@Controller('alertas')
@RequiereVista('alertas')
export class AlertasController {
  constructor(private readonly alertas: AlertasService, private readonly presentador: Presentador) {}

  @Get()
  async consultar() {
    const n = await this.presentador.nombres();
    return {
      bajoMinimo: (await this.alertas.bajoMinimo()).map((p) => Presentador.producto(p, n)),
      agotadosEnLocal: (await this.alertas.agotadosEnLocal()).map((p) => Presentador.producto(p, n)),
    };
  }
}

/** Reportes del periodo y exportación a CSV (HU-10). */
@Controller('reportes')
@RequiereVista('reportes')
export class ReportesController {
  constructor(private readonly reportes: ReportesService) {}

  @Get()
  consultar(@Query() periodo: PeriodoDto) {
    return this.reportes.reporte(periodo.desde, periodo.hasta);
  }

  @Get('rotacion.csv')
  async rotacion(@Query() periodo: PeriodoDto, @Res() res: Response) {
    enviarCsv(res, await this.reportes.rotacionCsv(periodo.desde, periodo.hasta));
  }

  @Get('existencias.csv')
  async existencias(@Res() res: Response) {
    enviarCsv(res, await this.reportes.existenciasCsv());
  }
}
