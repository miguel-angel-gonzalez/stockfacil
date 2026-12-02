import { ErrorDominio } from '../errores';
import { esRol, puedeAcceder, Rol, ROLES, Vista, PERMISOS } from '../constantes';
import { requerirTexto } from '../validaciones';

export interface DatosUsuario {
  id: string;
  usuario: string;
  nombre: string;
  rol: Rol;
  hashContrasena: string;
  activo: boolean;
}

/** Usuario del sistema. La contraseña solo se guarda cifrada (hash scrypt con sal). */
export class Usuario {
  static readonly LONGITUD_MINIMA_CONTRASENA = 6;

  private constructor(private datos: DatosUsuario) {}

  static desdeDatos(datos: DatosUsuario): Usuario {
    return new Usuario({ ...datos });
  }

  /** Normaliza y valida los datos editables (usuario, nombre y rol). */
  static validarPerfil(entrada: { usuario?: unknown; nombre?: unknown; rol?: unknown }): { usuario: string; nombre: string; rol: Rol } {
    const usuario = requerirTexto(entrada.usuario, 'usuario').toLowerCase();
    const nombre = requerirTexto(entrada.nombre, 'nombre');
    if (!esRol(entrada.rol)) throw new ErrorDominio('Rol no válido.');
    return { usuario, nombre, rol: entrada.rol };
  }

  static validarContrasena(contrasena: unknown): string {
    const c = requerirTexto(contrasena, 'contraseña');
    if (c.length < Usuario.LONGITUD_MINIMA_CONTRASENA) {
      throw new ErrorDominio(`La contraseña debe tener al menos ${Usuario.LONGITUD_MINIMA_CONTRASENA} caracteres.`);
    }
    return c;
  }

  get id(): string { return this.datos.id; }
  get usuario(): string { return this.datos.usuario; }
  get nombre(): string { return this.datos.nombre; }
  get rol(): Rol { return this.datos.rol; }
  get rolNombre(): string { return ROLES[this.datos.rol]; }
  get activo(): boolean { return this.datos.activo; }
  get hashContrasena(): string { return this.datos.hashContrasena; }
  get esAdministradorActivo(): boolean { return this.datos.rol === 'admin' && this.datos.activo; }
  get vistas(): readonly Vista[] { return PERMISOS[this.datos.rol]; }

  puedeAcceder(vista: string): boolean {
    return puedeAcceder(this.datos.rol, vista);
  }

  actualizarPerfil(perfil: { usuario: string; nombre: string; rol: Rol }, activo: boolean): void {
    Object.assign(this.datos, perfil, { activo });
  }

  cambiarHashContrasena(hash: string): void {
    this.datos.hashContrasena = hash;
  }

  /** Representación segura para la API: nunca expone el hash. */
  aPublico() {
    const { hashContrasena: _omitido, ...resto } = this.datos;
    return { ...resto, rolNombre: this.rolNombre };
  }

  toJSON(): DatosUsuario {
    return { ...this.datos };
  }
}
