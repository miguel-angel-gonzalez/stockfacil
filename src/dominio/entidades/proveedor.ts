import { requerirTexto, textoOpcional } from '../validaciones';

export interface DatosProveedor {
  id: string;
  nit: string;
  nombre: string;
  contacto: string;
  telefono: string;
  correo: string;
}

export type CamposProveedor = Omit<DatosProveedor, 'id'>;

/** Proveedor de mercancía, identificado por su NIT. */
export class Proveedor {
  private constructor(private datos: DatosProveedor) {}

  static desdeDatos(datos: DatosProveedor): Proveedor {
    return new Proveedor({ ...datos });
  }

  static validar(entrada: Record<string, unknown>): CamposProveedor {
    return {
      nit: requerirTexto(entrada.nit, 'NIT'),
      nombre: requerirTexto(entrada.nombre, 'razón social'),
      contacto: textoOpcional(entrada.contacto),
      telefono: textoOpcional(entrada.telefono),
      correo: textoOpcional(entrada.correo),
    };
  }

  static crear(id: string, campos: CamposProveedor): Proveedor {
    return new Proveedor({ id, ...campos });
  }

  get id(): string { return this.datos.id; }
  get nit(): string { return this.datos.nit; }
  get nombre(): string { return this.datos.nombre; }
  get contacto(): string { return this.datos.contacto; }
  get telefono(): string { return this.datos.telefono; }
  get correo(): string { return this.datos.correo; }

  actualizar(campos: CamposProveedor): void {
    Object.assign(this.datos, campos);
  }

  toJSON(): DatosProveedor {
    return { ...this.datos };
  }
}
