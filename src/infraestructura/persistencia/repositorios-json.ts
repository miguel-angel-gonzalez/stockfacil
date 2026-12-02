import { Movimiento } from '../../dominio/entidades/movimiento';
import { Producto } from '../../dominio/entidades/producto';
import { Proveedor } from '../../dominio/entidades/proveedor';
import { Usuario } from '../../dominio/entidades/usuario';
import { Venta } from '../../dominio/entidades/venta';
import {
  RepositorioMovimientos, RepositorioProductos, RepositorioProveedores, RepositorioUsuarios,
  RepositorioVentas, Secuencias, TipoSecuencia,
} from '../../dominio/puertos';
import { AlmacenJson } from './almacen-json';

/** Implementaciones de los repositorios sobre el almacén JSON. */

export class RepositorioUsuariosJson implements RepositorioUsuarios {
  constructor(private readonly almacen: AlmacenJson) {}

  async listar(): Promise<Usuario[]> {
    return [...this.almacen.usuarios.values()];
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.almacen.usuarios.get(id) ?? null;
  }

  async buscarPorUsuario(usuario: string): Promise<Usuario | null> {
    return [...this.almacen.usuarios.values()].find((u) => u.usuario === usuario) ?? null;
  }

  async guardar(u: Usuario): Promise<void> {
    this.almacen.usuarios.set(u.id, u);
  }
}

export class RepositorioProveedoresJson implements RepositorioProveedores {
  constructor(private readonly almacen: AlmacenJson) {}

  async listar(): Promise<Proveedor[]> {
    return [...this.almacen.proveedores.values()];
  }

  async buscarPorId(id: string): Promise<Proveedor | null> {
    return this.almacen.proveedores.get(id) ?? null;
  }

  async buscarPorNit(nit: string): Promise<Proveedor | null> {
    return [...this.almacen.proveedores.values()].find((p) => p.nit === nit) ?? null;
  }

  async guardar(p: Proveedor): Promise<void> {
    this.almacen.proveedores.set(p.id, p);
  }
}

export class RepositorioProductosJson implements RepositorioProductos {
  constructor(private readonly almacen: AlmacenJson) {}

  async listar(): Promise<Producto[]> {
    return [...this.almacen.productos.values()];
  }

  async buscarPorId(id: string): Promise<Producto | null> {
    return this.almacen.productos.get(id) ?? null;
  }

  async buscarPorCodigoOBarras(codigo: string, codigoBarras: string): Promise<Producto[]> {
    return [...this.almacen.productos.values()].filter((p) => p.codigo === codigo || p.codigoBarras === codigoBarras);
  }

  async guardar(p: Producto): Promise<void> {
    this.almacen.productos.set(p.id, p);
  }
}

export class RepositorioMovimientosJson implements RepositorioMovimientos {
  constructor(private readonly almacen: AlmacenJson) {}

  async agregar(m: Movimiento): Promise<void> {
    this.almacen.movimientos.push(m);
    this.almacen.movimientosPorId.set(m.id, m);
  }

  async actualizar(m: Movimiento): Promise<void> {
    const i = this.almacen.movimientos.findIndex((x) => x.id === m.id);
    if (i >= 0) this.almacen.movimientos[i] = m;
    this.almacen.movimientosPorId.set(m.id, m);
  }

  async listarPorProducto(productoId: string): Promise<Movimiento[]> {
    return this.almacen.movimientos.filter((m) => m.productoId === productoId);
  }

  async ultimos(limite: number, filtro?: (m: Movimiento) => boolean): Promise<Movimiento[]> {
    const lista = filtro ? this.almacen.movimientos.filter(filtro) : this.almacen.movimientos;
    return lista.slice(-limite);
  }
}

export class RepositorioVentasJson implements RepositorioVentas {
  constructor(private readonly almacen: AlmacenJson) {}

  async agregar(v: Venta): Promise<void> {
    this.almacen.ventas.push(v);
  }

  async buscarPorId(id: string): Promise<Venta | null> {
    return this.almacen.ventas.find((v) => v.id === id) ?? null;
  }

  async listar(): Promise<Venta[]> {
    return [...this.almacen.ventas];
  }
}

export class SecuenciasJson implements Secuencias {
  constructor(private readonly almacen: AlmacenJson) {}

  async siguiente(tipo: TipoSecuencia): Promise<number> {
    this.almacen.secuencias[tipo] = (this.almacen.secuencias[tipo] || 0) + 1;
    return this.almacen.secuencias[tipo];
  }
}
