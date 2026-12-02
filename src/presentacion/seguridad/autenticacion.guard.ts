import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UsuariosService } from '../../aplicacion/usuarios.service';
import { ErrorNoEncontrado } from '../../dominio/errores';
import { ServicioTokens } from '../../infraestructura/seguridad/servicio-tokens';
import { CLAVE_PUBLICO, PeticionAutenticada } from './decoradores';

/**
 * Exige un token válido en la cabecera `Authorization: Bearer <token>`.
 * Vuelve a consultar el usuario en cada petición: si fue desactivado, la sesión deja de servir.
 */
@Injectable()
export class AutenticacionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: ServicioTokens,
    private readonly usuarios: UsuariosService,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const publico = this.reflector.getAllAndOverride<boolean>(CLAVE_PUBLICO, [contexto.getHandler(), contexto.getClass()]);
    if (publico) return true;

    const peticion = contexto.switchToHttp().getRequest<PeticionAutenticada>();
    const cabecera = String(peticion.headers.authorization ?? '');
    const [esquema, token] = cabecera.split(' ');
    const carga = esquema === 'Bearer' && token ? this.tokens.verificar(token) : null;
    if (!carga) throw new UnauthorizedException('La sesión no es válida o expiró. Inicie sesión de nuevo.');

    try {
      const usuario = await this.usuarios.obtener(carga.sub);
      if (!usuario.activo) throw new UnauthorizedException('El usuario está inactivo. Consulte al administrador.');
      peticion.usuario = usuario;
      return true;
    } catch (e) {
      if (e instanceof ErrorNoEncontrado) throw new UnauthorizedException('La sesión no es válida. Inicie sesión de nuevo.');
      throw e;
    }
  }
}
