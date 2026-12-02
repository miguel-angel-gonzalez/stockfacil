import { AsyncLocalStorage } from 'node:async_hooks';
import { UnidadDeTrabajo } from '../../dominio/puertos';
import { AlmacenJson } from './almacen-json';

/**
 * Transacciones sobre el almacén JSON.
 * - Serializa las operaciones de escritura (una a la vez), como un bloqueo de tabla.
 * - Toma una copia del estado antes de empezar; si la operación falla, la restaura
 *   (rollback) y no escribe nada en disco. Si termina bien, escribe el archivo (commit).
 * - Las llamadas anidadas se ejecutan dentro de la transacción que ya está abierta.
 */
export class UnidadDeTrabajoJson implements UnidadDeTrabajo {
  private cola: Promise<unknown> = Promise.resolve();
  private readonly contexto = new AsyncLocalStorage<boolean>();

  constructor(private readonly almacen: AlmacenJson) {}

  ejecutar<T>(operacion: () => Promise<T>): Promise<T> {
    if (this.contexto.getStore()) return operacion();
    const resultado = this.cola.then(() => this.contexto.run(true, () => this.transaccion(operacion)));
    this.cola = resultado.catch(() => undefined);
    return resultado;
  }

  private async transaccion<T>(operacion: () => Promise<T>): Promise<T> {
    const copia = this.almacen.exportar();
    try {
      const r = await operacion();
      this.almacen.persistir();
      return r;
    } catch (e) {
      this.almacen.reemplazar(copia);
      throw e;
    }
  }
}
