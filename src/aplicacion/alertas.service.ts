import { Inject, Injectable } from '@nestjs/common';
import { Producto } from '../dominio/entidades/producto';
import { REPOSITORIO_PRODUCTOS, RepositorioProductos } from '../dominio/puertos';

/** Alertas de reposición (HU-09). */
@Injectable()
export class AlertasService {
  constructor(@Inject(REPOSITORIO_PRODUCTOS) private readonly productos: RepositorioProductos) {}

  /** Productos activos en o por debajo del stock mínimo, los más críticos primero. */
  async bajoMinimo(): Promise<Producto[]> {
    const proporcion = (p: Producto) => p.existencias.total / (p.stockMinimo || 1);
    return (await this.productos.listar())
      .filter((p) => p.estaBajoMinimo)
      .sort((a, b) => proporcion(a) - proporcion(b));
  }

  /** Agotados en el local que sí tienen existencias en bodega. */
  async agotadosEnLocal(): Promise<Producto[]> {
    return (await this.productos.listar()).filter((p) => p.requiereTrasladoAlLocal);
  }
}
