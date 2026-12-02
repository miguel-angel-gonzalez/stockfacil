import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Rol, rolesConVista, Vista } from '../../dominio/constantes';
import { Usuario } from '../../dominio/entidades/usuario';

export const CLAVE_PUBLICO = 'stockfacil:publico';
export const CLAVE_ROLES = 'stockfacil:roles';

/** Marca un endpoint que no requiere sesión (por ejemplo, el inicio de sesión). */
export const Publico = () => SetMetadata(CLAVE_PUBLICO, true);

/** Restringe un endpoint a los roles indicados. */
export const Roles = (...roles: Rol[]) => SetMetadata(CLAVE_ROLES, roles);

/** Restringe un endpoint a los roles que tienen acceso a la vista (misma matriz de permisos del dominio). */
export const RequiereVista = (vista: Vista) => Roles(...rolesConVista(vista));

/** Petición HTTP después de pasar por el guard de autenticación. */
export interface PeticionAutenticada {
  headers: Record<string, string | string[] | undefined>;
  usuario?: Usuario;
}

/** Inyecta en el controlador el usuario de la sesión. */
export const UsuarioActual = createParamDecorator((_dato: unknown, contexto: ExecutionContext): Usuario => {
  return contexto.switchToHttp().getRequest<PeticionAutenticada>().usuario as Usuario;
});
