import { DynamicModule, Global, Module, Provider } from '@nestjs/common';
import {
  ADMINISTRADOR_DATOS, CIFRADOR_CONTRASENAS, REPOSITORIO_MOVIMIENTOS, REPOSITORIO_PRODUCTOS, REPOSITORIO_PROVEEDORES,
  REPOSITORIO_USUARIOS, REPOSITORIO_VENTAS, SECUENCIAS, UNIDAD_DE_TRABAJO,
} from '../dominio/puertos';
import { OPCIONES_STOCKFACIL, OpcionesStockFacil } from './configuracion';
import { AdministradorDatosJson } from './persistencia/administrador-datos-json';
import { AlmacenJson } from './persistencia/almacen-json';
import {
  RepositorioMovimientosJson, RepositorioProductosJson, RepositorioProveedoresJson, RepositorioUsuariosJson,
  RepositorioVentasJson, SecuenciasJson,
} from './persistencia/repositorios-json';
import { UnidadDeTrabajoJson } from './persistencia/unidad-de-trabajo-json';
import { CifradorScrypt } from './seguridad/cifrador-scrypt';
import { ServicioTokens } from './seguridad/servicio-tokens';

/** Adaptador que se construye a partir del almacén JSON. */
const sobreAlmacen = (provide: symbol, Clase: new (a: AlmacenJson) => unknown): Provider => ({
  provide,
  useFactory: (almacen: AlmacenJson) => new Clase(almacen),
  inject: [AlmacenJson],
});

/**
 * Conecta los puertos del dominio con sus adaptadores (persistencia JSON y seguridad).
 * Para cambiar de motor de datos basta con registrar otros adaptadores aquí.
 */
@Global()
@Module({})
export class InfraestructuraModule {
  static registrar(opciones: OpcionesStockFacil): DynamicModule {
    const proveedores: Provider[] = [
      { provide: OPCIONES_STOCKFACIL, useValue: opciones },
      {
        provide: AlmacenJson,
        useFactory: () => {
          const almacen = new AlmacenJson(opciones.rutaDatos);
          almacen.cargar();
          return almacen;
        },
      },
      sobreAlmacen(REPOSITORIO_USUARIOS, RepositorioUsuariosJson),
      sobreAlmacen(REPOSITORIO_PROVEEDORES, RepositorioProveedoresJson),
      sobreAlmacen(REPOSITORIO_PRODUCTOS, RepositorioProductosJson),
      sobreAlmacen(REPOSITORIO_MOVIMIENTOS, RepositorioMovimientosJson),
      sobreAlmacen(REPOSITORIO_VENTAS, RepositorioVentasJson),
      sobreAlmacen(SECUENCIAS, SecuenciasJson),
      sobreAlmacen(UNIDAD_DE_TRABAJO, UnidadDeTrabajoJson),
      sobreAlmacen(ADMINISTRADOR_DATOS, AdministradorDatosJson),
      { provide: CIFRADOR_CONTRASENAS, useClass: CifradorScrypt },
      { provide: ServicioTokens, useFactory: () => new ServicioTokens(opciones.secretoTokens) },
    ];
    return {
      module: InfraestructuraModule,
      providers: proveedores,
      exports: proveedores.map((p) => (typeof p === 'function' ? p : p.provide)),
    };
  }
}
