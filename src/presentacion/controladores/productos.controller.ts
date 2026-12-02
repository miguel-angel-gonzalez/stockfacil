import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ProductosService } from '../../aplicacion/productos.service';
import { ErrorNoEncontrado } from '../../dominio/errores';
import { Usuario } from '../../dominio/entidades/usuario';
import { FiltroProductosDto, ProductoDto } from '../dto/productos.dto';
import { Presentador } from '../presentadores';
import { RequiereVista, Roles, UsuarioActual } from '../seguridad/decoradores';

/** Catálogo de productos (HU-02) y lectura de códigos del punto de venta (HU-08). */
@Controller('productos')
export class ProductosController {
  constructor(private readonly productos: ProductosService, private readonly presentador: Presentador) {}

  @Get()
  @RequiereVista('productos')
  async listar(@Query() filtro: FiltroProductosDto) {
    const lista = await this.productos.buscar(filtro.q, { categoria: filtro.categoria, soloActivos: filtro.soloActivos });
    const n = await this.presentador.nombres();
    return lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((p) => Presentador.producto(p, n));
  }

  @Get('categorias')
  @RequiereVista('productos')
  categorias() {
    return this.productos.categorias();
  }

  /** Lector de código de barras: coincidencia exacta por código de barras o código interno. */
  @Get('codigo/:codigo')
  @RequiereVista('pos')
  async porCodigo(@Param('codigo') codigo: string) {
    const p = await this.productos.buscarPorCodigo(codigo);
    if (!p) throw new ErrorNoEncontrado(`No se encontró ningún producto con el código "${codigo}".`);
    return Presentador.producto(p);
  }

  @Get(':id')
  @RequiereVista('productos')
  async obtener(@Param('id') id: string) {
    return Presentador.producto(await this.productos.obtener(id), await this.presentador.nombres());
  }

  @Post()
  @Roles('admin', 'bodeguero')
  async crear(@Body() dto: ProductoDto, @UsuarioActual() usuario: Usuario) {
    return Presentador.producto(await this.productos.guardar({ ...dto, id: undefined }, usuario));
  }

  @Put(':id')
  @Roles('admin', 'bodeguero')
  async actualizar(@Param('id') id: string, @Body() dto: ProductoDto, @UsuarioActual() usuario: Usuario) {
    return Presentador.producto(await this.productos.guardar({ ...dto, id }, usuario));
  }
}
