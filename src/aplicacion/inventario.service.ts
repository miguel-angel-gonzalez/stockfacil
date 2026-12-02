import { Inject, Injectable } from '@nestjs/common';
import { TipoMovimiento, Ubicacion, UBICACIONES } from '../dominio/constantes';
import { ErrorDominio, ErrorNoEncontrado } from '../dominio/errores';
import { aIso } from '../dominio/fechas';
import { Movimiento } from '../dominio/entidades/movimiento';
import { Producto } from '../dominio/entidades/producto';
import {
  REPOSITORIO_MOVIMIENTOS, REPOSITORIO_PRODUCTOS, REPOSITORIO_PROVEEDORES, RepositorioMovimientos,
  RepositorioProductos, RepositorioProveedores, SECUENCIAS, Secuencias, UNIDAD_DE_TRABAJO, UnidadDeTrabajo,
} from '../dominio/puertos';
import { requerirEnteroPositivo, requerirNoNegativo, requerirTexto, requerirUbicacion, textoOpcional } from '../dominio/validaciones';

/** Quién registra la operación (queda en el kárdex). */
export interface Actor {
  id: string;
}

export type Fecha = Date | string | number;

export interface MetaMovimiento {
  usuario?: Actor | null;
  fecha?: Fecha;
  costoUnitario?: number;
  referencia?: string;
  nota?: string;
}

export interface EntradaCompra {
  productoId: string;
  cantidad: number | string;
  proveedorId: string;
  costoUnitario?: number | string | null;
  ubicacion?: string;
  referencia?: string;
}

export interface EntradaDevolucion {
  productoId: string;
  cantidad: number | string;
  ubicacion?: string;
  referencia?: string;
  nota?: string;
}

export interface EntradaTraslado {
  productoId: string;
  cantidad: number | string;
  desde: string;
  hacia: string;
  nota?: string;
}

export interface EntradaAjuste {
  productoId: string;
  ubicacion: string;
  contado: number | string;
  nota: string;
}

/**
 * Movimientos de inventario y kárdex (HU-04 a HU-07). Toda variación de
 * existencias pasa por aplicarMovimiento, que deja la línea del kárdex con el saldo.
 */
@Injectable()
export class InventarioService {
  constructor(
    @Inject(REPOSITORIO_PRODUCTOS) private readonly productos: RepositorioProductos,
    @Inject(REPOSITORIO_PROVEEDORES) private readonly proveedores: RepositorioProveedores,
    @Inject(REPOSITORIO_MOVIMIENTOS) private readonly movimientos: RepositorioMovimientos,
    @Inject(SECUENCIAS) private readonly secuencias: Secuencias,
    @Inject(UNIDAD_DE_TRABAJO) private readonly uow: UnidadDeTrabajo,
  ) {}

  async obtenerProducto(id: string): Promise<Producto> {
    const p = await this.productos.buscarPorId(id);
    if (!p) throw new ErrorNoEncontrado('Producto no encontrado.');
    return p;
  }

  /**
   * Aplica una variación de existencias y registra la línea del kárdex.
   * Debe llamarse dentro de una unidad de trabajo.
   */
  async aplicarMovimiento(producto: Producto, tipo: TipoMovimiento, ubicacion: Ubicacion, cantidad: number, meta: MetaMovimiento = {}): Promise<Movimiento> {
    producto.moverExistencias(ubicacion, cantidad);
    const m = Movimiento.registrar({
      id: 'M' + (await this.secuencias.siguiente('movimiento')),
      fecha: aIso(meta.fecha),
      productoId: producto.id,
      tipo,
      ubicacion,
      cantidad,
      costoUnitario: meta.costoUnitario ?? producto.costo,
      saldo: producto.existencias.total,
      saldoUbicacion: producto.existencias.en(ubicacion),
      referencia: meta.referencia ?? '',
      nota: meta.nota ?? '',
      usuarioId: meta.usuario?.id ?? '',
    });
    await this.productos.guardar(producto);
    await this.movimientos.agregar(m);
    return m;
  }

  /** Entrada por compra: suma existencias (por defecto en bodega) y actualiza el último costo. */
  registrarCompra(d: EntradaCompra, usuario?: Actor | null, fecha?: Fecha): Promise<Movimiento> {
    return this.uow.ejecutar(async () => {
      const p = await this.obtenerProducto(d.productoId);
      const cantidad = requerirEnteroPositivo(d.cantidad, 'La cantidad');
      const ubicacion = requerirUbicacion(d.ubicacion || 'bodega');
      const costoUnitario = d.costoUnitario === '' || d.costoUnitario == null
        ? p.costo
        : requerirNoNegativo(d.costoUnitario, 'El costo unitario');
      const proveedor = d.proveedorId ? await this.proveedores.buscarPorId(d.proveedorId) : null;
      if (!proveedor) throw new ErrorDominio('Seleccione el proveedor de la compra.');
      p.registrarCosto(costoUnitario);
      const referencia = (d.referencia ? `Factura ${d.referencia} · ` : '') + proveedor.nombre;
      return this.aplicarMovimiento(p, 'COMPRA', ubicacion, cantidad, { usuario, fecha, costoUnitario, referencia });
    });
  }

  /** Devolución de un cliente: reingresa la mercancía (por defecto al local). */
  registrarDevolucion(d: EntradaDevolucion, usuario?: Actor | null, fecha?: Fecha): Promise<Movimiento> {
    return this.uow.ejecutar(async () => {
      const p = await this.obtenerProducto(d.productoId);
      const cantidad = requerirEnteroPositivo(d.cantidad, 'La cantidad');
      const ubicacion = requerirUbicacion(d.ubicacion || 'local');
      return this.aplicarMovimiento(p, 'DEVOLUCION', ubicacion, cantidad, {
        usuario, fecha, referencia: d.referencia ? `Venta ${d.referencia}` : '', nota: textoOpcional(d.nota),
      });
    });
  }

  /** Traslado entre bodega y local: dos líneas en el kárdex con el mismo saldo total. */
  trasladar(d: EntradaTraslado, usuario?: Actor | null, fecha?: Fecha): Promise<[Movimiento, Movimiento]> {
    return this.uow.ejecutar(async () => {
      const p = await this.obtenerProducto(d.productoId);
      const cantidad = requerirEnteroPositivo(d.cantidad, 'La cantidad');
      const desde = requerirUbicacion(d.desde);
      const hacia = requerirUbicacion(d.hacia);
      if (desde === hacia) throw new ErrorDominio('El origen y el destino del traslado deben ser distintos.');
      const referencia = `${UBICACIONES[desde]} → ${UBICACIONES[hacia]}`;
      const nota = textoOpcional(d.nota);
      const salida = await this.aplicarMovimiento(p, 'TRASLADO', desde, -cantidad, { usuario, fecha, referencia, nota });
      const entrada = await this.aplicarMovimiento(p, 'TRASLADO', hacia, cantidad, { usuario, fecha, referencia, nota });
      salida.igualarSaldoTotal(entrada.saldo);
      await this.movimientos.actualizar(salida);
      return [salida, entrada];
    });
  }

  /** Ajuste por conteo físico: registra la diferencia entre lo contado y el sistema. */
  ajustar(d: EntradaAjuste, usuario?: Actor | null, fecha?: Fecha): Promise<Movimiento> {
    return this.uow.ejecutar(async () => {
      const p = await this.obtenerProducto(d.productoId);
      const ubicacion = requerirUbicacion(d.ubicacion);
      const contado = Number(d.contado);
      if (d.contado === '' || d.contado == null || !Number.isInteger(contado) || contado < 0) {
        throw new ErrorDominio('La cantidad contada debe ser un entero mayor o igual a cero.');
      }
      const diferencia = contado - p.existencias.en(ubicacion);
      if (diferencia === 0) throw new ErrorDominio('La cantidad contada coincide con el sistema; no hay ajuste que registrar.');
      const nota = requerirTexto(d.nota, 'motivo del ajuste');
      return this.aplicarMovimiento(p, 'AJUSTE', ubicacion, diferencia, { usuario, fecha, referencia: `Conteo: ${contado}`, nota });
    });
  }

  /** Kárdex del producto en orden cronológico; cada línea trae su saldo. */
  async kardex(productoId: string): Promise<Movimiento[]> {
    await this.obtenerProducto(productoId);
    return (await this.movimientos.listarPorProducto(productoId)).sort(Movimiento.comparar);
  }

  /** Movimientos más recientes, del más nuevo al más antiguo. */
  async recientes(limite: number, excluirVentas = false): Promise<Movimiento[]> {
    const lista = await this.movimientos.ultimos(limite, excluirVentas ? (m) => m.tipo !== 'VENTA' : undefined);
    return lista.reverse();
  }
}
