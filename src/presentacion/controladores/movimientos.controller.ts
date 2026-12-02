import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { InventarioService } from '../../aplicacion/inventario.service';
import { Usuario } from '../../dominio/entidades/usuario';
import { ReporteKardex } from '../../dominio/reportes/reportes-csv';
import { AjusteDto, CompraDto, DevolucionDto, TrasladoDto } from '../dto/movimientos.dto';
import { enviarCsv } from '../exportar-csv';
import { Presentador } from '../presentadores';
import { RequiereVista, UsuarioActual } from '../seguridad/decoradores';

/** Movimientos de inventario (HU-04 a HU-06). */
@Controller('movimientos')
@RequiereVista('movimientos')
export class MovimientosController {
  constructor(private readonly inventario: InventarioService, private readonly presentador: Presentador) {}

  @Post('compras')
  async compra(@Body() dto: CompraDto, @UsuarioActual() usuario: Usuario) {
    const m = await this.inventario.registrarCompra(dto, usuario);
    return Presentador.movimiento(m, await this.presentador.nombres());
  }

  @Post('traslados')
  async traslado(@Body() dto: TrasladoDto, @UsuarioActual() usuario: Usuario) {
    const movimientos = await this.inventario.trasladar(dto, usuario);
    const n = await this.presentador.nombres();
    return movimientos.map((m) => Presentador.movimiento(m, n));
  }

  @Post('ajustes')
  async ajuste(@Body() dto: AjusteDto, @UsuarioActual() usuario: Usuario) {
    const m = await this.inventario.ajustar(dto, usuario);
    return Presentador.movimiento(m, await this.presentador.nombres());
  }

  @Post('devoluciones')
  async devolucion(@Body() dto: DevolucionDto, @UsuarioActual() usuario: Usuario) {
    const m = await this.inventario.registrarDevolucion(dto, usuario);
    return Presentador.movimiento(m, await this.presentador.nombres());
  }

  /** Movimientos recientes sin las ventas, del más nuevo al más antiguo. */
  @Get('recientes')
  async recientes(@Query('limite', new ParseIntPipe({ optional: true })) limite = 12) {
    const n = await this.presentador.nombres();
    return (await this.inventario.recientes(Math.min(Math.max(limite, 1), 200), true)).map((m) => Presentador.movimiento(m, n));
  }
}

/** Kárdex por producto con saldo y exportación a CSV (HU-07). */
@Controller('kardex')
@RequiereVista('kardex')
export class KardexController {
  constructor(private readonly inventario: InventarioService, private readonly presentador: Presentador) {}

  @Get(':productoId')
  async consultar(@Param('productoId') productoId: string) {
    const movimientos = await this.inventario.kardex(productoId);
    const producto = await this.inventario.obtenerProducto(productoId);
    const n = await this.presentador.nombres();
    return { producto: Presentador.producto(producto, n), movimientos: movimientos.map((m) => Presentador.movimiento(m, n)) };
  }

  @Get(':productoId/csv')
  async exportar(@Param('productoId') productoId: string, @Res() res: Response) {
    const movimientos = await this.inventario.kardex(productoId);
    const producto = await this.inventario.obtenerProducto(productoId);
    const n = await this.presentador.nombres();
    enviarCsv(res, new ReporteKardex(producto.codigo, movimientos, n.usuario));
  }
}
