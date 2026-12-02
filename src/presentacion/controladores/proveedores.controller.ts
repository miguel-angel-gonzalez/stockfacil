import { Body, Controller, Get, Inject, Param, Post, Put } from '@nestjs/common';
import { ProveedoresService } from '../../aplicacion/proveedores.service';
import { REPOSITORIO_PRODUCTOS, RepositorioProductos } from '../../dominio/puertos';
import { ProveedorDto } from '../dto/administracion.dto';
import { Presentador } from '../presentadores';
import { RequiereVista } from '../seguridad/decoradores';

/** Proveedores (HU-03). */
@Controller('proveedores')
@RequiereVista('proveedores')
export class ProveedoresController {
  constructor(
    private readonly proveedores: ProveedoresService,
    @Inject(REPOSITORIO_PRODUCTOS) private readonly productos: RepositorioProductos,
  ) {}

  @Get()
  async listar() {
    const productos = await this.productos.listar();
    return (await this.proveedores.listar()).map((s) =>
      Presentador.proveedor(s, productos.filter((p) => p.proveedorId === s.id).length));
  }

  @Post()
  async crear(@Body() dto: ProveedorDto) {
    return Presentador.proveedor(await this.proveedores.guardar({ ...dto, id: undefined }), 0);
  }

  @Put(':id')
  async actualizar(@Param('id') id: string, @Body() dto: ProveedorDto) {
    const s = await this.proveedores.guardar({ ...dto, id });
    const cantidad = (await this.productos.listar()).filter((p) => p.proveedorId === s.id).length;
    return Presentador.proveedor(s, cantidad);
  }
}
