import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ReportesService } from '../../aplicacion/reportes.service';
import { VentasService } from '../../aplicacion/ventas.service';
import { Usuario } from '../../dominio/entidades/usuario';
import { sumarDias } from '../../dominio/fechas';
import { PeriodoDto } from '../dto/comunes';
import { VentaDto } from '../dto/ventas.dto';
import { Presentador } from '../presentadores';
import { RequiereVista, UsuarioActual } from '../seguridad/decoradores';

/** Punto de venta (HU-08) y consulta de ventas. */
@Controller('ventas')
export class VentasController {
  constructor(
    private readonly ventas: VentasService,
    private readonly reportes: ReportesService,
    private readonly presentador: Presentador,
  ) {}

  /** Registra la venta completa o no registra nada; devuelve el comprobante. */
  @Post()
  @RequiereVista('pos')
  async registrar(@Body() dto: VentaDto, @UsuarioActual() usuario: Usuario) {
    const venta = await this.ventas.registrar(dto, usuario);
    return Presentador.venta(venta, await this.presentador.nombres());
  }

  /** Ventas del periodo, la más reciente primero. Por defecto, los últimos siete días. */
  @Get()
  @RequiereVista('ventas')
  async listar(@Query() periodo: PeriodoDto) {
    const hasta = periodo.hasta || (await this.reportes.diaDeReferencia());
    const desde = periodo.desde || sumarDias(hasta, -6);
    const ventas = (await this.ventas.listar(desde, hasta)).reverse();
    const n = await this.presentador.nombres();
    return {
      desde,
      hasta,
      total: ventas.reduce((s, v) => s + v.total, 0),
      ventas: ventas.map((v) => Presentador.venta(v, n)),
    };
  }

  @Get(':id')
  @RequiereVista('ventas')
  async obtener(@Param('id') id: string) {
    return Presentador.venta(await this.ventas.obtener(id), await this.presentador.nombres());
  }
}
