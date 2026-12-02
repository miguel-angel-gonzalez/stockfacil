import { AdministradorDatos } from '../../dominio/puertos';
import { AlmacenJson, estadoVacio } from './almacen-json';

/** Mantenimiento del almacén JSON. Vaciar se usa dentro de una unidad de trabajo. */
export class AdministradorDatosJson implements AdministradorDatos {
  constructor(private readonly almacen: AlmacenJson) {}

  async estaVacio(): Promise<boolean> {
    return this.almacen.usuarios.size === 0;
  }

  async vaciar(): Promise<void> {
    this.almacen.reemplazar(estadoVacio());
  }
}
