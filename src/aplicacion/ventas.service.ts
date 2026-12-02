import { Inject, Injectable } from '@nestjs/common';
import { esMedioPago } from '../dominio/constantes';
import { ErrorDominio, ErrorNoEncontrado } from '../dominio/errores';
import { aIso, enRango } from '../dominio/fechas';
import { Producto } from '../dominio/entidades/producto';
import { Venta } from '../dominio/entidades/venta';
import {
  REPOSITORIO_VENTAS, RepositorioVentas, SECUENCIAS, Secuencias, UNIDAD_DE_TRABAJO, UnidadDeTrabajo,
} from '../dominio/puertos';
import { requerirEnteroPositivo } from '../dominio/validaciones';
import { Actor, Fecha, InventarioService } from './inventario.service';

export interface EntradaLineaVenta {
  productoId: string;
  cantidad: number | string;
}

export interface EntradaVenta {
  lineas: EntradaLineaVenta[];
  medioPago: string;
  recibido?: number | string | null;
  cliente?: string;
}

/** Punto de venta (HU-08): registra comprobantes y descuenta existencias del local. */
@Injectable()
export class VentasService {
  constructor(
    @Inject(REPOSITORIO_VENTAS) private readonly ventas: RepositorioVentas,
    @Inject(SECUENCIAS) private readonly secuencias: Secuencias,
    @Inject(UNIDAD_DE_TRABAJO) private readonly uow: UnidadDeTrabajo,
    private readonly inventario: InventarioService,
  ) {}

  /**
   * Registra una venta de forma atómica: primero valida todas las líneas y las
   * existencias del local; solo si todo es correcto numera el comprobante y descuenta.
   * Si algo falla, la unidad de trabajo descarta cualquier cambio parcial.
   */
  registrar(datos: EntradaVenta, usuario?: Actor | null, fecha?: Fecha): Promise<Venta> {
    return this.uow.ejecutar(async () => {
      const items = (datos.lineas || []).filter((l) => Number(l.cantidad) > 0);
      if (!items.length) throw new ErrorDominio('Agregue al menos un producto a la venta.');
      if (!esMedioPago(datos.medioPago)) throw new ErrorDominio('Seleccione el medio de pago.');

      const lineas: { producto: Producto; cantidad: number }[] = [];
      for (const item of items) {
        const producto = await this.inventario.obtenerProducto(item.productoId);
        const cantidad = requerirEnteroPositivo(item.cantidad, `La cantidad de "${producto.nombre}"`);
        if (!producto.activo) throw new ErrorDominio(`"${producto.nombre}" está inactivo.`);
        lineas.push({ producto, cantidad });
      }

      // Un mismo producto puede venir en varias líneas: se valida la suma contra el local.
      const requerido = new Map<Producto, number>();
      for (const l of lineas) requerido.set(l.producto, (requerido.get(l.producto) ?? 0) + l.cantidad);
      for (const [p, cantidad] of requerido) {
        if (cantidad > p.existencias.enLocal) {
          const pista = p.existencias.enBodega > 0
            ? ` Hay ${p.existencias.enBodega} en bodega${p.ubicacion ? ` (${p.ubicacion})` : ''}; registre un traslado.`
            : '';
          throw new ErrorDominio(`No hay existencias suficientes de "${p.nombre}" en el local (disponible: ${p.existencias.enLocal}).${pista}`);
        }
      }

      const fechaIso = aIso(fecha);
      const venta = Venta.crear({
        numero: await this.secuencias.siguiente('venta'),
        fecha: fechaIso,
        lineas: lineas.map((l) => ({
          productoId: l.producto.id, nombre: l.producto.nombre, cantidad: l.cantidad, precio: l.producto.precio, costo: l.producto.costo,
        })),
        medioPago: datos.medioPago,
        recibido: datos.medioPago === 'efectivo' ? datos.recibido : undefined,
        cliente: datos.cliente,
        usuarioId: usuario?.id ?? '',
      });
      for (const l of lineas) {
        await this.inventario.aplicarMovimiento(l.producto, 'VENTA', 'local', -l.cantidad, {
          usuario, fecha: fechaIso, referencia: `Comprobante ${venta.numero}`,
        });
      }
      await this.ventas.agregar(venta);
      return venta;
    });
  }

  async obtener(id: string): Promise<Venta> {
    const v = await this.ventas.buscarPorId(id);
    if (!v) throw new ErrorNoEncontrado('Venta no encontrada.');
    return v;
  }

  /** Ventas del periodo (días calendario en Colombia, inclusive). */
  async listar(desde?: string, hasta?: string): Promise<Venta[]> {
    return (await this.ventas.listar()).filter((v) => enRango(v.fecha, desde, hasta));
  }
}
