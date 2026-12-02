import { Inject, Injectable } from '@nestjs/common';
import { ErrorConflicto, ErrorDominio } from '../dominio/errores';
import { Producto } from '../dominio/entidades/producto';
import {
  REPOSITORIO_PRODUCTOS, REPOSITORIO_PROVEEDORES, RepositorioProductos, RepositorioProveedores,
  SECUENCIAS, Secuencias, UNIDAD_DE_TRABAJO, UnidadDeTrabajo,
} from '../dominio/puertos';
import { requerirEnteroPositivo } from '../dominio/validaciones';
import { Actor, Fecha, InventarioService } from './inventario.service';

export interface EntradaProducto {
  id?: string;
  codigo: string;
  codigoBarras: string;
  nombre: string;
  categoria: string;
  unidad: string;
  costo: number | string;
  precio: number | string;
  stockMinimo: number | string;
  ubicacion?: string;
  proveedorId?: string;
  activo?: boolean;
  /** Solo al crear: saldo inicial que queda en el kárdex. */
  existenciaInicialLocal?: number | string;
  existenciaInicialBodega?: number | string;
}

export interface FiltroProductos {
  categoria?: string;
  soloActivos?: boolean;
}

/** Catálogo de productos (HU-02) y búsqueda del punto de venta (HU-08). */
@Injectable()
export class ProductosService {
  constructor(
    @Inject(REPOSITORIO_PRODUCTOS) private readonly productos: RepositorioProductos,
    @Inject(REPOSITORIO_PROVEEDORES) private readonly proveedores: RepositorioProveedores,
    @Inject(SECUENCIAS) private readonly secuencias: Secuencias,
    @Inject(UNIDAD_DE_TRABAJO) private readonly uow: UnidadDeTrabajo,
    private readonly inventario: InventarioService,
  ) {}

  obtener(id: string): Promise<Producto> {
    return this.inventario.obtenerProducto(id);
  }

  async buscar(texto = '', filtro: FiltroProductos = {}): Promise<Producto[]> {
    return (await this.productos.listar()).filter((p) => {
      if (filtro.soloActivos && !p.activo) return false;
      if (filtro.categoria && p.categoria !== filtro.categoria) return false;
      return p.coincideCon(String(texto ?? ''));
    });
  }

  /** Lectura del código de barras o del código interno (solo productos activos). */
  async buscarPorCodigo(codigo: string): Promise<Producto | null> {
    if (!String(codigo ?? '').trim()) return null;
    return (await this.productos.listar()).find((p) => p.activo && p.tieneCodigo(codigo)) ?? null;
  }

  async categorias(): Promise<string[]> {
    const todas = (await this.productos.listar()).map((p) => p.categoria);
    return Array.from(new Set(todas)).sort((a, b) => a.localeCompare(b, 'es'));
  }

  /** Crea o actualiza un producto. Al crearlo registra el saldo inicial en el kárdex. */
  guardar(datos: EntradaProducto, usuario?: Actor | null, fecha?: Fecha): Promise<Producto> {
    return this.uow.ejecutar(async () => {
      const campos = Producto.validar({ ...datos });
      const duplicado = (await this.productos.buscarPorCodigoOBarras(campos.codigo, campos.codigoBarras)).find((p) => p.id !== datos.id);
      if (duplicado) throw new ErrorConflicto(`Ya existe un producto con ese código interno o código de barras (${duplicado.nombre}).`);
      if (campos.proveedorId && !(await this.proveedores.buscarPorId(campos.proveedorId))) {
        throw new ErrorDominio('El proveedor seleccionado no existe.');
      }

      if (datos.id) {
        const p = await this.obtener(datos.id);
        p.actualizar(campos, datos.activo !== false);
        await this.productos.guardar(p);
        return p;
      }

      const p = Producto.crear('PR' + (await this.secuencias.siguiente('producto')), campos);
      await this.productos.guardar(p);
      const iniciales = [
        ['local', datos.existenciaInicialLocal, 'La existencia inicial en el local'],
        ['bodega', datos.existenciaInicialBodega, 'La existencia inicial en bodega'],
      ] as const;
      for (const [ubicacion, valor, etiqueta] of iniciales) {
        if (Number(valor || 0) > 0) {
          const cantidad = requerirEnteroPositivo(valor, etiqueta);
          await this.inventario.aplicarMovimiento(p, 'INICIAL', ubicacion, cantidad, { usuario, fecha, referencia: 'Creación' });
        }
      }
      return p;
    });
  }
}
