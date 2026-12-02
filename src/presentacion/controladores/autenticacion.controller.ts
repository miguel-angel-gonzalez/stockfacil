import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { UsuariosService } from '../../aplicacion/usuarios.service';
import { Usuario } from '../../dominio/entidades/usuario';
import { ServicioTokens } from '../../infraestructura/seguridad/servicio-tokens';
import { InicioSesionDto } from '../dto/autenticacion.dto';
import { Presentador } from '../presentadores';
import { Publico, UsuarioActual } from '../seguridad/decoradores';

/** Inicio de sesión (HU-01). */
@Controller('auth')
export class AutenticacionController {
  constructor(private readonly usuarios: UsuariosService, private readonly tokens: ServicioTokens) {}

  @Publico()
  @Post('login')
  @HttpCode(200)
  async iniciarSesion(@Body() dto: InicioSesionDto) {
    const usuario = await this.usuarios.autenticar(dto.usuario, dto.contrasena);
    return { token: this.tokens.emitir(usuario.id, usuario.rol), usuario: Presentador.usuario(usuario) };
  }

  /** Datos del usuario de la sesión y las vistas que puede abrir. */
  @Get('sesion')
  sesion(@UsuarioActual() usuario: Usuario) {
    return Presentador.usuario(usuario);
  }
}
