import { Inject, Injectable } from '@nestjs/common';
import { MEDIOS_PAGO } from '../dominio/constantes';
import { Movimiento } from '../dominio/entidades/movimiento';
import { Producto } from '../dominio/entidades/producto';
import { Proveedor } from '../dominio/entidades/proveedor';
import { Usuario } from '../dominio/entidades/usuario';
import { Venta } from '../dominio/entidades/venta';
import {
  REPOSITORIO_PRODUCTOS, REPOSITORIO_PROVEEDORES, REPOSITORIO_USUARIOS,
  RepositorioProductos, RepositorioProveedores, RepositorioUsuarios,
} from '../dominio/puertos';

/** Nombres para mostrar en lugar de los identificadores internos. */
export interface Nombres {
  usuario(id: string): string;
  producto(id: string): string;
  proveedor(id: string): string;
}

/**
 * Convierte las entidades del dominio en las respuestas JSON de la API,
 * con los nombres y los campos calculados que necesita la interfaz.
 */
@Injectable()
export class Presentador {
  constructor(
    @Inject(REPOSITORIO_USUARIOS) private readonly usuarios: RepositorioUsuarios,
    @Inject(REPOSITORIO_PRODUCTOS) private readonly productos: RepositorioProductos,
    @Inject(REPOSITORIO_PROVEEDORES) private readonly proveedores: RepositorioProveedores,
  ) {}

  async nombres(): Promise<Nombres> {
    const mapa = <T extends { id: string; nombre: string }>(lista: T[]) => new Map(lista.map((x) => [x.id, x.nombre]));
    const u = mapa(await this.usuarios.listar());
    const p = mapa(await this.productos.listar());
    const s = mapa(await this.proveedores.listar());
    return {
      usuario: (id) => u.get(id) ?? '',
      producto: (id) => p.get(id) ?? '',
      proveedor: (id) => s.get(id) ?? '',
    };
  }

  static producto(p: Producto, n?: Nombres) {
    return {
      ...p.toJSON(),
      total: p.existencias.total,
      estado: p.estadoExistencias,
      pedidoSugerido: p.pedidoSugerido,
      valorAlCosto: p.valorAlCosto,
      proveedorNombre: n ? n.proveedor(p.proveedorId) : undefined,
    };
  }

  static movimiento(m: Movimiento, n: Nombres) {
    return {
      ...m.toJSON(),
      tipoNombre: m.tipoNombre,
      ubicacionNombre: m.ubicacionNombre,
      entrada: m.entrada,
      salida: m.salida,
      productoNombre: n.producto(m.productoId),
      usuarioNombre: n.usuario(m.usuarioId),
    };
  }

  static venta(v: Venta, n: Nombres) {
    return {
      ...v.toJSON(),
      articulos: v.articulos,
      medioPagoNombre: MEDIOS_PAGO[v.medioPago],
      usuarioNombre: n.usuario(v.usuarioId),
    };
  }

  static usuario(u: Usuario) {
    return { ...u.aPublico(), vistas: u.vistas };
  }

  static proveedor(p: Proveedor, cantidadProductos: number) {
    return { ...p.toJSON(), cantidadProductos };
  }
}
