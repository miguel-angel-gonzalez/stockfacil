import { Inject, Injectable } from '@nestjs/common';
import { ErrorConflicto, ErrorDominio, ErrorNoAutorizado, ErrorNoEncontrado } from '../dominio/errores';
import { Usuario } from '../dominio/entidades/usuario';
import {
  CIFRADOR_CONTRASENAS, CifradorContrasenas, REPOSITORIO_USUARIOS, RepositorioUsuarios,
  SECUENCIAS, Secuencias, UNIDAD_DE_TRABAJO, UnidadDeTrabajo,
} from '../dominio/puertos';

export interface EntradaUsuario {
  id?: string;
  usuario: string;
  nombre: string;
  rol: string;
  contrasena?: string;
  activo?: boolean;
}

/** Casos de uso de usuarios: autenticación y administración (HU-01). */
@Injectable()
export class UsuariosService {
  constructor(
    @Inject(REPOSITORIO_USUARIOS) private readonly usuarios: RepositorioUsuarios,
    @Inject(SECUENCIAS) private readonly secuencias: Secuencias,
    @Inject(UNIDAD_DE_TRABAJO) private readonly uow: UnidadDeTrabajo,
    @Inject(CIFRADOR_CONTRASENAS) private readonly cifrador: CifradorContrasenas,
  ) {}

  async autenticar(usuario: string, contrasena: string): Promise<Usuario> {
    const u = await this.usuarios.buscarPorUsuario(String(usuario ?? '').trim().toLowerCase());
    if (!u || !this.cifrador.verificar(String(contrasena ?? ''), u.hashContrasena)) {
      throw new ErrorNoAutorizado('Usuario o contraseña incorrectos.');
    }
    if (!u.activo) throw new ErrorNoAutorizado('El usuario está inactivo. Consulte al administrador.');
    return u;
  }

  listar(): Promise<Usuario[]> {
    return this.usuarios.listar();
  }

  async obtener(id: string): Promise<Usuario> {
    const u = await this.usuarios.buscarPorId(id);
    if (!u) throw new ErrorNoEncontrado('Usuario no encontrado.');
    return u;
  }

  /** Crea o actualiza un usuario. Siempre debe quedar al menos un administrador activo. */
  guardar(datos: EntradaUsuario): Promise<Usuario> {
    return this.uow.ejecutar(async () => {
      const perfil = Usuario.validarPerfil(datos);
      const choque = await this.usuarios.buscarPorUsuario(perfil.usuario);
      if (choque && choque.id !== datos.id) throw new ErrorConflicto('Ya existe un usuario con ese nombre de acceso.');

      if (datos.id) {
        const u = await this.obtener(datos.id);
        const activo = datos.activo !== false;
        const otrosAdmins = (await this.usuarios.listar()).filter((x) => x.esAdministradorActivo && x.id !== u.id);
        if (u.rol === 'admin' && (perfil.rol !== 'admin' || !activo) && otrosAdmins.length === 0) {
          throw new ErrorDominio('Debe quedar al menos un administrador activo.');
        }
        u.actualizarPerfil(perfil, activo);
        if (datos.contrasena) u.cambiarHashContrasena(this.cifrador.cifrar(Usuario.validarContrasena(datos.contrasena)));
        await this.usuarios.guardar(u);
        return u;
      }

      const contrasena = Usuario.validarContrasena(datos.contrasena);
      const u = Usuario.desdeDatos({
        id: 'U' + (await this.secuencias.siguiente('usuario')),
        ...perfil,
        hashContrasena: this.cifrador.cifrar(contrasena),
        activo: true,
      });
      await this.usuarios.guardar(u);
      return u;
    });
  }
}
