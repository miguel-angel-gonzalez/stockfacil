/** Pruebas del núcleo de negocio (equivalen a las 14 pruebas unitarias del prototipo). */
import { COLUMNAS_IMPORTACION, puedeAcceder } from '../../src/dominio/constantes';
import { Csv } from '../../src/dominio/csv';
import { diaDe } from '../../src/dominio/fechas';
import { crearContexto, fallaCon } from '../utilidades/contexto';

async function escenarioNucleo() {
  const c = crearContexto();
  const admin = await c.usuarios.guardar({ usuario: 'admin', nombre: 'Admin', rol: 'admin', contrasena: 'secreto1' });
  const proveedor = await c.proveedores.guardar({ nit: '900.1', nombre: 'Proveedor Uno' });
  const producto = await c.productos.guardar({
    codigo: 'TOR-1', codigoBarras: '770001', nombre: 'Tornillo', categoria: 'Tornillería', unidad: 'Caja',
    costo: 1000, precio: 1500, stockMinimo: 5, ubicacion: 'Bodega B-01', proveedorId: proveedor.id,
    existenciaInicialLocal: 3, existenciaInicialBodega: 10,
  }, admin);
  return { ...c, admin, proveedor, producto, leer: () => c.productos.obtener(producto.id) };
}

describe('Núcleo de negocio', () => {
  test('CA-01: una venta descuenta las existencias del local y queda en el kárdex', async () => {
    const e = await escenarioNucleo();
    const venta = await e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 2 }], medioPago: 'tarjeta' }, e.admin);
    expect((await e.leer()).existencias.enLocal).toBe(1);
    expect(venta.total).toBe(3000);
    const ultimo = (await e.inventario.kardex(e.producto.id)).at(-1)!;
    expect(ultimo.tipo).toBe('VENTA');
    expect(ultimo.cantidad).toBe(-2);
    expect(ultimo.saldo).toBe(11);
  });

  test('una venta sin existencias en el local se rechaza completa e indica el estante de bodega', async () => {
    const e = await escenarioNucleo();
    await fallaCon(e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 4 }], medioPago: 'efectivo' }, e.admin), /Bodega B-01/);
    expect((await e.leer()).existencias.enLocal).toBe(3);
    expect(await e.ventas.listar()).toHaveLength(0);
  });

  test('el efectivo recibido debe cubrir el total y se calcula el cambio', async () => {
    const e = await escenarioNucleo();
    await fallaCon(e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 1 }], medioPago: 'efectivo', recibido: 1000 }, e.admin));
    const venta = await e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 1 }], medioPago: 'efectivo', recibido: 2000 }, e.admin);
    expect(venta.cambio).toBe(500);
  });

  test('el traslado mueve existencias entre bodega y local sin cambiar el total', async () => {
    const e = await escenarioNucleo();
    const [salida, entrada] = await e.inventario.trasladar({ productoId: e.producto.id, desde: 'bodega', hacia: 'local', cantidad: 4 }, e.admin);
    expect((await e.leer()).existencias.toJSON()).toEqual({ local: 7, bodega: 6 });
    expect(salida.saldo).toBe(13);
    expect(entrada.saldo).toBe(13);
    await fallaCon(e.inventario.trasladar({ productoId: e.producto.id, desde: 'bodega', hacia: 'local', cantidad: 99 }, e.admin), /insuficientes/);
  });

  test('la compra suma a bodega y actualiza el último costo', async () => {
    const e = await escenarioNucleo();
    await e.inventario.registrarCompra({
      productoId: e.producto.id, cantidad: 20, proveedorId: e.proveedor.id, costoUnitario: 1100, ubicacion: 'bodega', referencia: 'FE-1',
    }, e.admin);
    const p = await e.leer();
    expect(p.existencias.enBodega).toBe(30);
    expect(p.costo).toBe(1100);
  });

  test('el ajuste por conteo registra la diferencia y exige motivo', async () => {
    const e = await escenarioNucleo();
    await fallaCon(e.inventario.ajustar({ productoId: e.producto.id, ubicacion: 'local', contado: 2, nota: '' }, e.admin), /motivo/);
    const m = await e.inventario.ajustar({ productoId: e.producto.id, ubicacion: 'local', contado: 2, nota: 'Conteo' }, e.admin);
    expect(m.cantidad).toBe(-1);
    expect((await e.leer()).existencias.enLocal).toBe(2);
  });

  test('CA-05: la alerta aparece cuando el total llega al stock mínimo', async () => {
    const e = await escenarioNucleo();
    expect(await e.alertas.bajoMinimo()).toHaveLength(0);
    await e.inventario.ajustar({ productoId: e.producto.id, ubicacion: 'bodega', contado: 2, nota: 'Conteo' }, e.admin);
    expect((await e.alertas.bajoMinimo()).map((p) => p.id)).toEqual([e.producto.id]);
  });

  test('los permisos dependen del rol', () => {
    expect(puedeAcceder('cajero', 'pos')).toBe(true);
    expect(puedeAcceder('cajero', 'movimientos')).toBe(false);
    expect(puedeAcceder('bodeguero', 'kardex')).toBe(true);
    expect(puedeAcceder('bodeguero', 'reportes')).toBe(false);
  });

  test('no se puede dejar el sistema sin administrador activo', async () => {
    const e = await escenarioNucleo();
    await fallaCon(e.usuarios.guardar({ id: e.admin.id, usuario: 'admin', nombre: 'Admin', rol: 'cajero', contrasena: '' }), /administrador/);
    await fallaCon(e.usuarios.guardar({ id: e.admin.id, usuario: 'admin', nombre: 'Admin', rol: 'admin', activo: false }), /administrador/);
  });

  test('CA-04: la migración desde CSV crea productos y reporta filas con error', async () => {
    const e = await escenarioNucleo();
    const csv = [
      COLUMNAS_IMPORTACION.join(';'),
      'PIN-1;770100;Vinilo blanco;Pinturas;Galón;38.500;56.900;8;Bodega B-07;2;10',
      'PIN-2;770101;Esmalte;Pinturas;Cuarto;20000;15000;4;Bodega B-07;0;5',
    ].join('\n');
    const r = await e.importacion.importarTexto(csv, e.admin);
    expect(r.creados).toBe(1);
    expect(r.errores).toHaveLength(1);
    const p = (await e.productos.buscarPorCodigo('770100'))!;
    expect(p.costo).toBe(38500);
    expect(p.existencias.total).toBe(12);
  });

  test('reportes: ventas, margen y existencias valorizadas', async () => {
    const e = await escenarioNucleo();
    await e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 2 }], medioPago: 'tarjeta' }, e.admin);
    const hoy = diaDe(new Date());
    const r = await e.reportes.resumenVentas(hoy, hoy);
    expect(r.ventas).toBe(3000);
    expect(r.margen).toBe(1000);
    expect((await e.reportes.reporte(hoy, hoy)).existencias.total).toBe(11 * 1000);
  });

  test('los datos de demostración se generan de forma reproducible y coherente', async () => {
    const a = crearContexto();
    const b = crearContexto();
    await a.datosDemo.cargar(new Date('2026-10-11T12:00:00-05:00'));
    await b.datosDemo.cargar(new Date('2026-10-11T12:00:00-05:00'));
    expect((await a.ventas.listar()).length).toBe((await b.ventas.listar()).length);
    expect((await a.ventas.listar()).length).toBeGreaterThan(100);
    for (const p of await a.productos.buscar()) {
      expect(p.existencias.enLocal).toBeGreaterThanOrEqual(0);
      expect(p.existencias.enBodega).toBeGreaterThanOrEqual(0);
      expect((await a.inventario.kardex(p.id)).at(-1)!.saldo).toBe(p.existencias.total);
    }
  });

  test('el lector CSV acepta pulgadas (") dentro de un campo sin comillas y campos entre comillas', () => {
    const filas = Csv.leer('a;b\nTornillo 10 x 2";"Brocha 3"", cerda"\n');
    expect(filas[1]).toEqual(['Tornillo 10 x 2"', 'Brocha 3", cerda']);
  });

  test('una venta de la noche cuenta en el día local, no en el día UTC', async () => {
    const e = await escenarioNucleo();
    await e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 1 }], medioPago: 'tarjeta' }, e.admin,
      new Date('2026-10-10T22:30:00-05:00'));
    expect((await e.reportes.resumenVentas('2026-10-10', '2026-10-10')).comprobantes).toBe(1);
  });
});
