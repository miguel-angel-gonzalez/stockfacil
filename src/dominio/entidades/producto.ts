import { ErrorDominio } from '../errores';
import { Ubicacion, UBICACIONES } from '../constantes';
import { requerirNoNegativo, requerirTexto, textoOpcional } from '../validaciones';
import { DatosExistencia, Existencia } from './existencia';

export interface CamposProducto {
  codigo: string;
  codigoBarras: string;
  nombre: string;
  categoria: string;
  unidad: string;
  costo: number;
  precio: number;
  stockMinimo: number;
  ubicacion: string;
  proveedorId: string;
}

export interface DatosProducto extends CamposProducto {
  id: string;
  activo: boolean;
  existencias: DatosExistencia;
}

export type EstadoExistencias = 'inactivo' | 'agotado' | 'bajo_minimo' | 'normal';

/** Producto del catálogo de la ferretería con sus existencias por ubicación. */
export class Producto {
  private constructor(
    private datos: Omit<DatosProducto, 'existencias'>,
    private readonly existencia: Existencia,
  ) {}

  static desdeDatos(d: DatosProducto): Producto {
    const { existencias, ...resto } = d;
    return new Producto({ ...resto }, Existencia.desdeDatos(existencias));
  }

  /** Valida y normaliza los campos editables (el código interno se guarda en mayúsculas). */
  static validar(entrada: Record<string, unknown>): CamposProducto {
    const campos: CamposProducto = {
      codigo: requerirTexto(entrada.codigo, 'código interno').toUpperCase(),
      codigoBarras: requerirTexto(entrada.codigoBarras, 'código de barras'),
      nombre: requerirTexto(entrada.nombre, 'nombre'),
      categoria: requerirTexto(entrada.categoria, 'categoría'),
      unidad: requerirTexto(entrada.unidad, 'unidad'),
      costo: requerirNoNegativo(entrada.costo, 'El costo'),
      precio: requerirNoNegativo(entrada.precio, 'El precio de venta'),
      stockMinimo: requerirNoNegativo(entrada.stockMinimo, 'El stock mínimo'),
      ubicacion: textoOpcional(entrada.ubicacion),
      proveedorId: textoOpcional(entrada.proveedorId),
    };
    if (campos.precio < campos.costo) throw new ErrorDominio('El precio de venta no puede ser menor que el costo.');
    return campos;
  }

  static crear(id: string, campos: CamposProducto): Producto {
    return new Producto({ id, ...campos, activo: true }, new Existencia());
  }

  get id(): string { return this.datos.id; }
  get codigo(): string { return this.datos.codigo; }
  get codigoBarras(): string { return this.datos.codigoBarras; }
  get nombre(): string { return this.datos.nombre; }
  get categoria(): string { return this.datos.categoria; }
  get unidad(): string { return this.datos.unidad; }
  get costo(): number { return this.datos.costo; }
  get precio(): number { return this.datos.precio; }
  get stockMinimo(): number { return this.datos.stockMinimo; }
  get ubicacion(): string { return this.datos.ubicacion; }
  get proveedorId(): string { return this.datos.proveedorId; }
  get activo(): boolean { return this.datos.activo; }
  get existencias(): Existencia { return this.existencia; }

  actualizar(campos: CamposProducto, activo: boolean): void {
    Object.assign(this.datos, campos, { activo });
  }

  /** Una compra actualiza el último costo del producto. */
  registrarCosto(costo: number): void {
    this.datos.costo = costo;
  }

  /**
   * Suma o resta existencias en una ubicación. Nunca deja saldo negativo:
   * si no alcanza, rechaza la operación sin modificar nada.
   */
  moverExistencias(ubicacion: Ubicacion, cantidad: number): void {
    if (this.existencia.quedariaNegativa(ubicacion, cantidad)) {
      throw new ErrorDominio(`Existencias insuficientes de "${this.nombre}" en ${UBICACIONES[ubicacion]}.`);
    }
    this.existencia.aplicar(ubicacion, cantidad);
  }

  /** Coincidencia exacta por código de barras o código interno (lector del punto de venta). */
  tieneCodigo(codigo: string): boolean {
    const c = codigo.trim().toLowerCase();
    return !!c && (this.codigoBarras.toLowerCase() === c || this.codigo.toLowerCase() === c);
  }

  /** Búsqueda libre por código, código de barras, nombre, categoría o estante. */
  coincideCon(texto: string): boolean {
    const q = texto.trim().toLowerCase();
    if (!q) return true;
    return [this.codigo, this.codigoBarras, this.nombre, this.categoria, this.ubicacion]
      .some((campo) => campo.toLowerCase().includes(q));
  }

  /** Alerta de reposición: el total de la empresa llegó al stock mínimo. */
  get estaBajoMinimo(): boolean {
    return this.activo && this.existencia.total <= this.stockMinimo;
  }

  /** Pedido sugerido: lleva el producto al doble de su stock mínimo (al menos una unidad). */
  get pedidoSugerido(): number {
    return Math.max(this.stockMinimo * 2 - this.existencia.total, 1);
  }

  /** Agotado en el local pero con existencias en bodega: hay que trasladar. */
  get requiereTrasladoAlLocal(): boolean {
    return this.activo && this.existencia.enLocal === 0 && this.existencia.enBodega > 0;
  }

  get estadoExistencias(): EstadoExistencias {
    if (!this.activo) return 'inactivo';
    if (this.existencia.total === 0) return 'agotado';
    if (this.existencia.total <= this.stockMinimo) return 'bajo_minimo';
    return 'normal';
  }

  get valorAlCosto(): number {
    return this.existencia.total * this.costo;
  }

  toJSON(): DatosProducto {
    return { ...this.datos, existencias: this.existencia.toJSON() };
  }
}
