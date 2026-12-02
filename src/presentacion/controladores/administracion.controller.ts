import { Body, Controller, Get, HttpCode, Param, Post, Put, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ImportacionService } from '../../aplicacion/importacion.service';
import { UsuariosService } from '../../aplicacion/usuarios.service';
import { Usuario } from '../../dominio/entidades/usuario';
import { PlantillaImportacion } from '../../dominio/reportes/reportes-csv';
import { CargadorDatosDemo } from '../../infraestructura/semilla/cargador-datos-demo';
import { ImportacionDto, UsuarioDto } from '../dto/administracion.dto';
import { enviarCsv } from '../exportar-csv';
import { Presentador } from '../presentadores';
import { RequiereVista, Roles, UsuarioActual } from '../seguridad/decoradores';

/** Administración de usuarios (HU-01). */
@Controller('usuarios')
@RequiereVista('usuarios')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Get()
  async listar() {
    return (await this.usuarios.listar()).map((u) => Presentador.usuario(u));
  }

  @Post()
  async crear(@Body() dto: UsuarioDto) {
    return Presentador.usuario(await this.usuarios.guardar({ ...dto, id: undefined }));
  }

  @Put(':id')
  async actualizar(@Param('id') id: string, @Body() dto: UsuarioDto) {
    return Presentador.usuario(await this.usuarios.guardar({ ...dto, id }));
  }
}

/** Migración desde Excel (HU-11). */
@Controller('importacion')
@RequiereVista('importar')
export class ImportacionController {
  constructor(private readonly importacion: ImportacionService) {}

  @Get('plantilla')
  plantilla(@Res() res: Response) {
    enviarCsv(res, new PlantillaImportacion());
  }

  @Post('productos')
  @HttpCode(200)
  importar(@Body() dto: ImportacionDto, @UsuarioActual() usuario: Usuario) {
    return this.importacion.importarTexto(dto.contenido, usuario);
  }
}

/** Mantenimiento de los datos de demostración. */
@Controller('sistema')
@Roles('admin')
export class SistemaController {
  constructor(private readonly datosDemo: CargadorDatosDemo) {}

  @Post('restablecer')
  @HttpCode(200)
  async restablecer() {
    await this.datosDemo.restablecer();
    return { mensaje: 'Datos de demostración restablecidos.' };
  }
}
