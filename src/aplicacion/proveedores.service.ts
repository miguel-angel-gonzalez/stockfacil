import { Inject, Injectable } from '@nestjs/common';
import { ErrorConflicto, ErrorNoEncontrado } from '../dominio/errores';
import { Proveedor } from '../dominio/entidades/proveedor';
import {
  REPOSITORIO_PROVEEDORES, RepositorioProveedores, SECUENCIAS, Secuencias, UNIDAD_DE_TRABAJO, UnidadDeTrabajo,
} from '../dominio/puertos';

export interface EntradaProveedor {
  id?: string;
  nit: string;
  nombre: string;
  contacto?: string;
  telefono?: string;
  correo?: string;
}

/** Casos de uso de proveedores (HU-03). */
@Injectable()
export class ProveedoresService {
  constructor(
    @Inject(REPOSITORIO_PROVEEDORES) private readonly proveedores: RepositorioProveedores,
    @Inject(SECUENCIAS) private readonly secuencias: Secuencias,
    @Inject(UNIDAD_DE_TRABAJO) private readonly uow: UnidadDeTrabajo,
  ) {}

  listar(): Promise<Proveedor[]> {
    return this.proveedores.listar();
  }

  async obtener(id: string): Promise<Proveedor> {
    const p = await this.proveedores.buscarPorId(id);
    if (!p) throw new ErrorNoEncontrado('Proveedor no encontrado.');
    return p;
  }

  guardar(datos: EntradaProveedor): Promise<Proveedor> {
    return this.uow.ejecutar(async () => {
      const campos = Proveedor.validar({ ...datos });
      const choque = await this.proveedores.buscarPorNit(campos.nit);
      if (choque && choque.id !== datos.id) throw new ErrorConflicto('Ya existe un proveedor con ese NIT.');
      if (datos.id) {
        const p = await this.obtener(datos.id);
        p.actualizar(campos);
        await this.proveedores.guardar(p);
        return p;
      }
      const p = Proveedor.crear('P' + (await this.secuencias.siguiente('proveedor')), campos);
      await this.proveedores.guardar(p);
      return p;
    });
  }
}
