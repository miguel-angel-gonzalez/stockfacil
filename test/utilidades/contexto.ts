import { AlertasService } from '../../src/aplicacion/alertas.service';
import { ImportacionService } from '../../src/aplicacion/importacion.service';
import { InventarioService } from '../../src/aplicacion/inventario.service';
import { ProductosService } from '../../src/aplicacion/productos.service';
import { ProveedoresService } from '../../src/aplicacion/proveedores.service';
import { ReportesService } from '../../src/aplicacion/reportes.service';
import { UsuariosService } from '../../src/aplicacion/usuarios.service';
import { VentasService } from '../../src/aplicacion/ventas.service';
import { ErrorDominio } from '../../src/dominio/errores';
import { Producto } from '../../src/dominio/entidades/producto';
import { Proveedor } from '../../src/dominio/entidades/proveedor';
import { Usuario } from '../../src/dominio/entidades/usuario';
import { FECHA_DEMO_POR_DEFECTO } from '../../src/infraestructura/semilla/catalogo-demo';
import { CargadorDatosDemo } from '../../src/infraestructura/semilla/cargador-datos-demo';
import { AdministradorDatosJson } from '../../src/infraestructura/persistencia/administrador-datos-json';
import { AlmacenJson } from '../../src/infraestructura/persistencia/almacen-json';
import {
  RepositorioMovimientosJson, RepositorioProductosJson, RepositorioProveedoresJson, RepositorioUsuariosJson,
  RepositorioVentasJson, SecuenciasJson,
} from '../../src/infraestructura/persistencia/repositorios-json';
import { UnidadDeTrabajoJson } from '../../src/infraestructura/persistencia/unidad-de-trabajo-json';
import { CifradorScrypt } from '../../src/infraestructura/seguridad/cifrador-scrypt';

/**
 * Arma los casos de uso sobre un almacén en memoria, con las mismas dependencias que
 * inyecta Nest. Permite probar el dominio y los servicios sin levantar el servidor.
 */
export function crearContexto() {
  const almacen = new AlmacenJson(null);
  const repos = {
    usuarios: new RepositorioUsuariosJson(almacen),
    proveedores: new RepositorioProveedoresJson(almacen),
    productos: new RepositorioProductosJson(almacen),
    movimientos: new RepositorioMovimientosJson(almacen),
    ventas: new RepositorioVentasJson(almacen),
  };
  const secuencias = new SecuenciasJson(almacen);
  const uow = new UnidadDeTrabajoJson(almacen);
  const usuarios = new UsuariosService(repos.usuarios, secuencias, uow, new CifradorScrypt());
  const proveedores = new ProveedoresService(repos.proveedores, secuencias, uow);
  const inventario = new InventarioService(repos.productos, repos.proveedores, repos.movimientos, secuencias, uow);
  const productos = new ProductosService(repos.productos, repos.proveedores, secuencias, uow, inventario);
  const ventas = new VentasService(repos.ventas, secuencias, uow, inventario);
  const alertas = new AlertasService(repos.productos);
  const reportes = new ReportesService(repos.productos, repos.ventas, ventas, alertas, inventario);
  const importacion = new ImportacionService(productos);
  const datosDemo = new CargadorDatosDemo(
    { rutaDatos: null, fechaDemo: FECHA_DEMO_POR_DEFECTO }, uow, new AdministradorDatosJson(almacen),
    usuarios, proveedores, productos, inventario, ventas,
  );
  return { almacen, repos, uow, usuarios, proveedores, inventario, productos, ventas, alertas, reportes, importacion, datosDemo };
}

export type Contexto = ReturnType<typeof crearContexto>;

export interface Escenario extends Contexto {
  admin: Usuario;
  cajero: Usuario;
  proveedor: Proveedor;
  producto: Producto;
  /** Vuelve a leer el producto del repositorio (después de una transacción fallida). */
  leer(id?: string): Promise<Producto>;
}

/**
 * Escenario base de las historias de usuario: un administrador, una cajera, un proveedor
 * y un galón de vinilo con 1 unidad en el local y 12 en bodega (estante B-07).
 */
export async function escenario(): Promise<Escenario> {
  const c = crearContexto();
  const admin = await c.usuarios.guardar({ usuario: 'admin', nombre: 'Admin', rol: 'admin', contrasena: 'secreto1' });
  const cajero = await c.usuarios.guardar({ usuario: 'caja', nombre: 'Cajera', rol: 'cajero', contrasena: 'secreto1' });
  const proveedor = await c.proveedores.guardar({ nit: '900.1', nombre: 'Pinturas Andinas' });
  const producto = await c.productos.guardar({
    codigo: 'pin-1', codigoBarras: '770001', nombre: 'Vinilo blanco', categoria: 'Pinturas', unidad: 'Galón',
    costo: 1000, precio: 1500, stockMinimo: 5, ubicacion: 'B-07', proveedorId: proveedor.id,
    existenciaInicialLocal: 1, existenciaInicialBodega: 12,
  }, admin);
  return { ...c, admin, cajero, proveedor, producto, leer: (id = producto.id) => c.productos.obtener(id) };
}

/** Verifica que la promesa falle con un error de negocio cuyo mensaje cumpla el patrón. */
export async function fallaCon(promesa: Promise<unknown>, patron: RegExp = /.*/): Promise<ErrorDominio> {
  const error = await promesa.then(() => null, (e: unknown) => e);
  expect(error).toBeInstanceOf(ErrorDominio);
  expect((error as ErrorDominio).message).toMatch(patron);
  return error as ErrorDominio;
}
