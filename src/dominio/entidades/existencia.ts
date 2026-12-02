import { Ubicacion } from '../constantes';

export interface DatosExistencia {
  local: number;
  bodega: number;
}

/**
 * Existencias de un producto separadas por ubicación: el local de ventas
 * (lo que puede vender el cajero) y la bodega.
 */
export class Existencia {
  constructor(private local = 0, private bodega = 0) {}

  static desdeDatos(d: DatosExistencia): Existencia {
    return new Existencia(d.local || 0, d.bodega || 0);
  }

  en(ubicacion: Ubicacion): number {
    return ubicacion === 'local' ? this.local : this.bodega;
  }

  get enLocal(): number { return this.local; }
  get enBodega(): number { return this.bodega; }
  get total(): number { return this.local + this.bodega; }

  /** Indica si al aplicar la variación la ubicación quedaría con saldo negativo. */
  quedariaNegativa(ubicacion: Ubicacion, variacion: number): boolean {
    return this.en(ubicacion) + variacion < 0;
  }

  aplicar(ubicacion: Ubicacion, variacion: number): void {
    if (ubicacion === 'local') this.local += variacion;
    else this.bodega += variacion;
  }

  toJSON(): DatosExistencia {
    return { local: this.local, bodega: this.bodega };
  }
}
