import { Movimiento } from './entidades/movimiento';
import { Producto } from './entidades/producto';
import { Proveedor } from './entidades/proveedor';
import { Usuario } from './entidades/usuario';
import { Venta } from './entidades/venta';

/**
 * Puertos del dominio (arquitectura hexagonal). Los servicios dependen solo de
 * estas interfaces; la infraestructura entrega la implementación concreta
 * (archivo JSON en esta versión; un adaptador PostgreSQL puede reemplazarlo
 * sin cambiar los servicios).
 */

export interface Repositorio<T> {
  listar(): Promise<T[]>;
  buscarPorId(id: string): Promise<T | null>;
  /** Inserta o actualiza la entidad. */
  guardar(entidad: T): Promise<void>;
}

export interface RepositorioUsuarios extends Repositorio<Usuario> {
  buscarPorUsuario(usuario: string): Promise<Usuario | null>;
}

export interface RepositorioProveedores extends Repositorio<Proveedor> {
  buscarPorNit(nit: string): Promise<Proveedor | null>;
}

export interface RepositorioProductos extends Repositorio<Producto> {
  /** Productos que ya usan el código interno o el código de barras indicados. */
  buscarPorCodigoOBarras(codigo: string, codigoBarras: string): Promise<Producto[]>;
}

export interface RepositorioMovimientos {
  agregar(movimiento: Movimiento): Promise<void>;
  actualizar(movimiento: Movimiento): Promise<void>;
  listarPorProducto(productoId: string): Promise<Movimiento[]>;
  /** Últimos movimientos en orden de registro (el más reciente al final). */
  ultimos(limite: number, filtro?: (m: Movimiento) => boolean): Promise<Movimiento[]>;
}

export interface RepositorioVentas {
  agregar(venta: Venta): Promise<void>;
  buscarPorId(id: string): Promise<Venta | null>;
  listar(): Promise<Venta[]>;
}

export type TipoSecuencia = 'usuario' | 'proveedor' | 'producto' | 'movimiento' | 'venta';

/** Consecutivos: U1, P1, PR1, M1 y comprobantes de venta desde el N.º 1043. */
export interface Secuencias {
  siguiente(tipo: TipoSecuencia): Promise<number>;
}

/**
 * Unidad de trabajo: ejecuta una operación de negocio completa o no ejecuta nada.
 * Si la función falla, se descartan todos los cambios (equivale a una transacción).
 */
export interface UnidadDeTrabajo {
  ejecutar<T>(operacion: () => Promise<T>): Promise<T>;
}

/** Cifrado de contraseñas (hash con sal). */
export interface CifradorContrasenas {
  cifrar(contrasena: string): string;
  verificar(contrasena: string, hash: string): boolean;
}

/** Mantenimiento del almacén: saber si está vacío y borrarlo para recargar los datos de demostración. */
export interface AdministradorDatos {
  estaVacio(): Promise<boolean>;
  vaciar(): Promise<void>;
}

/** Tokens de inyección de dependencias para Nest (las interfaces no existen en tiempo de ejecución). */
export const REPOSITORIO_USUARIOS = Symbol('RepositorioUsuarios');
export const REPOSITORIO_PROVEEDORES = Symbol('RepositorioProveedores');
export const REPOSITORIO_PRODUCTOS = Symbol('RepositorioProductos');
export const REPOSITORIO_MOVIMIENTOS = Symbol('RepositorioMovimientos');
export const REPOSITORIO_VENTAS = Symbol('RepositorioVentas');
export const SECUENCIAS = Symbol('Secuencias');
export const UNIDAD_DE_TRABAJO = Symbol('UnidadDeTrabajo');
export const CIFRADOR_CONTRASENAS = Symbol('CifradorContrasenas');
export const ADMINISTRADOR_DATOS = Symbol('AdministradorDatos');
