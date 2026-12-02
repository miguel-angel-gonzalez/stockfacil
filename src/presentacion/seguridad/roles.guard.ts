import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Rol } from '../../dominio/constantes';
import { CLAVE_ROLES, PeticionAutenticada } from './decoradores';

/** Verifica que el rol del usuario esté entre los permitidos por @Roles o @RequiereVista. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Rol[] | undefined>(CLAVE_ROLES, [contexto.getHandler(), contexto.getClass()]);
    if (!roles) return true;
    const { usuario } = contexto.switchToHttp().getRequest<PeticionAutenticada>();
    if (usuario && roles.includes(usuario.rol)) return true;
    throw new ForbiddenException('Su rol no tiene permiso para esta opción.');
  }
}
