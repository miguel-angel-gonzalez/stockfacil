/**
 * Pruebas de aceptación: una por cada criterio Dado/Cuando/Entonces de las historias
 * de usuario HU-01 a HU-11 (los mismos 37 criterios del prototipo de la Actividad 4).
 */
import { PERMISOS } from '../../src/dominio/constantes';
import { ErrorDominio } from '../../src/dominio/errores';
import { diaDe } from '../../src/dominio/fechas';
import { ReporteKardex } from '../../src/dominio/reportes/reportes-csv';
import { escenario, fallaCon } from '../utilidades/contexto';

const ids = (lista: { id: string }[]) => lista.map((x) => x.id);

describe('HU-01 Acceso por roles', () => {
  test('HU-01.1 un usuario activo entra y ve solo las vistas de su rol', async () => {
    const e = await escenario();
    const u = await e.usuarios.autenticar('CAJA', 'secreto1');
    expect(u.rol).toBe('cajero');
    expect(PERMISOS.cajero).toEqual(['inicio', 'pos', 'ventas', 'productos', 'alertas']);
    expect(u.vistas).toEqual(PERMISOS.cajero);
  });

  test('HU-01.2 una contraseña incorrecta no abre la sesión', async () => {
    const e = await escenario();
    await fallaCon(e.usuarios.autenticar('caja', 'otra'), /incorrectos/);
  });

  test('HU-01.3 el cajero no puede abrir reportes ni usuarios', async () => {
    const { cajero } = await escenario();
    expect(cajero.puedeAcceder('reportes')).toBe(false);
    expect(cajero.puedeAcceder('usuarios')).toBe(false);
  });

  test('HU-01.4 no se puede quitar el rol al único administrador activo', async () => {
    const e = await escenario();
    await fallaCon(e.usuarios.guardar({ id: e.admin.id, usuario: 'admin', nombre: 'Admin', rol: 'cajero' }), /administrador activo/);
  });
});

describe('HU-02 Catálogo de productos', () => {
  test('HU-02.1 crear un producto deja su saldo inicial en el kárdex', async () => {
    const e = await escenario();
    expect(e.producto.codigo).toBe('PIN-1');
    expect(await e.inventario.kardex(e.producto.id)).toHaveLength(2);
    expect(e.producto.existencias.total).toBe(13);
  });

  test('HU-02.2 un código de barras repetido se rechaza', async () => {
    const e = await escenario();
    await fallaCon(e.productos.guardar({
      codigo: 'X', codigoBarras: '770001', nombre: 'N', categoria: 'C', unidad: 'U', costo: 1, precio: 2, stockMinimo: 1,
    }), /Ya existe/);
  });

  test('HU-02.3 el precio de venta no puede ser menor que el costo', async () => {
    const e = await escenario();
    await fallaCon(e.productos.guardar({
      codigo: 'X', codigoBarras: '9', nombre: 'N', categoria: 'C', unidad: 'U', costo: 5, precio: 2, stockMinimo: 1,
    }), /menor que el costo/);
  });

  test('HU-02.4 la búsqueda encuentra por nombre, código o estante', async () => {
    const e = await escenario();
    expect(await e.productos.buscar('vinilo')).toHaveLength(1);
    expect(await e.productos.buscar('b-07')).toHaveLength(1);
    expect(await e.productos.buscar('zzz')).toHaveLength(0);
  });
});

describe('HU-03 Proveedores', () => {
  test('HU-03.1 se registra un proveedor con NIT y razón social', async () => {
    const e = await escenario();
    const x = await e.proveedores.guardar({ nit: '800.2', nombre: 'Tornifix', telefono: '6015550000' });
    expect(ids(await e.proveedores.listar())).toContain(x.id);
  });

  test('HU-03.2 un NIT repetido se rechaza', async () => {
    const e = await escenario();
    await fallaCon(e.proveedores.guardar({ nit: '900.1', nombre: 'Otro' }), /NIT/);
  });

  test('HU-03.3 el producto queda asociado a su proveedor', async () => {
    const e = await escenario();
    const asociado = await e.proveedores.obtener(e.producto.proveedorId);
    expect(asociado.id).toBe(e.proveedor.id);
    expect(asociado.nombre).toBe('Pinturas Andinas');
  });
});

describe('HU-04 Entradas por compra', () => {
  test('HU-04.1 la compra suma a bodega, actualiza el costo y guarda la factura', async () => {
    const e = await escenario();
    const m = await e.inventario.registrarCompra(
      { productoId: e.producto.id, cantidad: 10, costoUnitario: 1100, proveedorId: e.proveedor.id, referencia: 'F-55' }, e.admin);
    const p = await e.leer();
    expect(p.existencias.enBodega).toBe(22);
    expect(p.costo).toBe(1100);
    expect(m.referencia).toMatch(/F-55/);
  });

  test('HU-04.2 la compra sin proveedor se rechaza', async () => {
    const e = await escenario();
    await fallaCon(e.inventario.registrarCompra({ productoId: e.producto.id, cantidad: 1, proveedorId: '' }, e.admin), /proveedor/);
  });

  test('HU-04.3 la cantidad debe ser un entero positivo', async () => {
    const e = await escenario();
    await fallaCon(e.inventario.registrarCompra({ productoId: e.producto.id, cantidad: 0, proveedorId: e.proveedor.id }, e.admin));
  });
});

describe('HU-05 Traslados', () => {
  test('HU-05.1 el traslado mueve existencias sin cambiar el total', async () => {
    const e = await escenario();
    const [salida, entrada] = await e.inventario.trasladar({ productoId: e.producto.id, cantidad: 6, desde: 'bodega', hacia: 'local' }, e.admin);
    const p = await e.leer();
    expect(p.existencias.enLocal).toBe(7);
    expect(p.existencias.enBodega).toBe(6);
    expect(salida.saldo).toBe(13);
    expect(entrada.saldo).toBe(13);
  });

  test('HU-05.2 no se traslada más de lo que hay en el origen', async () => {
    const e = await escenario();
    await fallaCon(e.inventario.trasladar({ productoId: e.producto.id, cantidad: 50, desde: 'bodega', hacia: 'local' }, e.admin), /insuficientes/);
    expect((await e.leer()).existencias.enBodega).toBe(12);
  });

  test('HU-05.3 origen y destino deben ser distintos', async () => {
    const e = await escenario();
    await fallaCon(e.inventario.trasladar({ productoId: e.producto.id, cantidad: 1, desde: 'local', hacia: 'local' }, e.admin), /distintos/);
  });
});

describe('HU-06 Ajustes y devoluciones', () => {
  test('HU-06.1 el ajuste registra la diferencia entre lo contado y el sistema', async () => {
    const e = await escenario();
    const m = await e.inventario.ajustar({ productoId: e.producto.id, ubicacion: 'bodega', contado: 11, nota: 'Galón roto' }, e.admin);
    expect(m.cantidad).toBe(-1);
    expect((await e.leer()).existencias.enBodega).toBe(11);
  });

  test('HU-06.2 el ajuste exige motivo', async () => {
    const e = await escenario();
    await fallaCon(e.inventario.ajustar({ productoId: e.producto.id, ubicacion: 'bodega', contado: 3, nota: '' }, e.admin), /motivo/);
  });

  test('HU-06.3 si el conteo coincide no hay ajuste que registrar', async () => {
    const e = await escenario();
    await fallaCon(e.inventario.ajustar({ productoId: e.producto.id, ubicacion: 'bodega', contado: 12, nota: 'x' }, e.admin), /coincide/);
  });

  test('HU-06.4 la devolución suma al local con el número de comprobante', async () => {
    const e = await escenario();
    const m = await e.inventario.registrarDevolucion({ productoId: e.producto.id, cantidad: 1, referencia: '1043' }, e.admin);
    expect((await e.leer()).existencias.enLocal).toBe(2);
    expect(m.referencia).toBe('Venta 1043');
  });
});

describe('HU-07 Kárdex', () => {
  test('HU-07.1 el kárdex lista los movimientos en orden con saldo, referencia y usuario', async () => {
    const e = await escenario();
    await e.inventario.trasladar({ productoId: e.producto.id, cantidad: 1, desde: 'bodega', hacia: 'local' }, e.admin);
    const k = await e.inventario.kardex(e.producto.id);
    k.forEach((m, i) => { if (i) expect(k[i - 1].fecha <= m.fecha).toBe(true); });
    k.forEach((m) => {
      expect(typeof m.saldo).toBe('number');
      expect(typeof m.referencia).toBe('string');
      expect(m.usuarioId).toBe(e.admin.id);
    });
  });

  test('HU-07.2 la exportación genera un CSV que abre Excel', async () => {
    const e = await escenario();
    await e.inventario.trasladar({ productoId: e.producto.id, cantidad: 1, desde: 'bodega', hacia: 'local' }, e.admin);
    const csv = new ReporteKardex(e.producto.codigo, await e.inventario.kardex(e.producto.id), () => 'Admin').aCsv();
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toMatch(/Fecha;Movimiento/);
    expect(csv).toMatch(/;Traslado;/);
  });

  test('HU-07.3 el traslado aparece en dos líneas con el mismo saldo total', async () => {
    const e = await escenario();
    await e.inventario.trasladar({ productoId: e.producto.id, cantidad: 6, desde: 'bodega', hacia: 'local' }, e.admin);
    const t = (await e.inventario.kardex(e.producto.id)).filter((m) => m.tipo === 'TRASLADO');
    expect(t).toHaveLength(2);
    expect(t[0].saldo).toBe(t[1].saldo);
  });
});

describe('HU-08 Punto de venta', () => {
  test('HU-08.1 el código escaneado encuentra el producto', async () => {
    const e = await escenario();
    expect((await e.productos.buscarPorCodigo('770001'))?.id).toBe(e.producto.id);
    expect((await e.productos.buscarPorCodigo('pin-1'))?.id).toBe(e.producto.id);
  });

  test('HU-08.2 la venta descuenta el local, queda en el kárdex y calcula el cambio', async () => {
    const e = await escenario();
    const v = await e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 1 }], medioPago: 'efectivo', recibido: 2000 }, e.cajero);
    expect((await e.leer()).existencias.enLocal).toBe(0);
    expect((await e.inventario.kardex(e.producto.id)).at(-1)?.tipo).toBe('VENTA');
    expect(v.cambio).toBe(500);
  });

  test('HU-08.3 sin existencias en el local la venta se rechaza completa e indica la bodega', async () => {
    const e = await escenario();
    await fallaCon(e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 5 }], medioPago: 'efectivo' }, e.cajero),
      /Hay 12 en bodega \(B-07\)/);
    expect(await e.ventas.listar()).toHaveLength(0);
    expect((await e.leer()).existencias.enLocal).toBe(1);
  });

  test('HU-08.4 el efectivo recibido debe cubrir el total', async () => {
    const e = await escenario();
    await fallaCon(e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 1 }], medioPago: 'efectivo', recibido: 1000 }, e.cajero),
      /no cubre/);
  });
});

describe('HU-09 Alertas', () => {
  test('HU-09.1 el producto aparece en alertas cuando llega a su mínimo', async () => {
    const e = await escenario();
    expect(ids(await e.alertas.bajoMinimo())).not.toContain(e.producto.id);
    await e.inventario.ajustar({ productoId: e.producto.id, ubicacion: 'bodega', contado: 4, nota: 'Conteo' }, e.admin);
    expect(ids(await e.alertas.bajoMinimo())).toContain(e.producto.id);
  });

  test('HU-09.2 el pedido sugerido lleva el producto al doble del mínimo', async () => {
    const e = await escenario();
    await e.inventario.ajustar({ productoId: e.producto.id, ubicacion: 'bodega', contado: 2, nota: 'Conteo' }, e.admin);
    expect((await e.leer()).pedidoSugerido).toBe(7);
  });

  test('HU-09.3 se listan los agotados en el local que tienen existencias en bodega', async () => {
    const e = await escenario();
    await e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 1 }], medioPago: 'tarjeta' }, e.cajero);
    expect(ids(await e.alertas.agotadosEnLocal())).toContain(e.producto.id);
  });
});

describe('HU-10 Reportes', () => {
  test('HU-10.1 el reporte del periodo suma ventas, comprobantes y margen', async () => {
    const e = await escenario();
    await e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 1 }], medioPago: 'tarjeta' }, e.cajero,
      new Date('2026-10-05T10:00:00-05:00'));
    const r = await e.reportes.resumenVentas('2026-10-01', '2026-10-11');
    expect(r.comprobantes).toBe(1);
    expect(r.ventas).toBe(1500);
    expect(r.margen).toBe(500);
  });

  test('HU-10.2 la rotación y las existencias valorizadas se pueden exportar', async () => {
    const e = await escenario();
    await e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 1 }], medioPago: 'tarjeta' }, e.cajero);
    const r = await e.reportes.reporte();
    expect(r.rotacion).toHaveLength(1);
    expect(r.existencias.total).toBe(12 * 1000);
    expect((await e.reportes.rotacionCsv()).aCsv()).toMatch(/Vinilo blanco;1;1500;1000;500/);
    expect((await e.reportes.existenciasCsv()).aCsv()).toMatch(/PIN-1;Vinilo blanco;Pinturas;0;12;12;1000;12000/);
  });

  test('HU-10.3 una venta de las 7:30 p. m. cuenta en el día de Colombia', async () => {
    const e = await escenario();
    const v = await e.ventas.registrar({ lineas: [{ productoId: e.producto.id, cantidad: 1 }], medioPago: 'tarjeta' }, e.cajero,
      new Date('2026-10-09T19:30:00-05:00'));
    expect(diaDe(v.fecha)).toBe('2026-10-09');
  });
});

describe('HU-11 Migración desde Excel', () => {
  const ENCABEZADO = 'codigo,codigo_barras,nombre,categoria,unidad,costo,precio,stock_minimo,ubicacion,existencia_local,existencia_bodega';

  test('HU-11.1 cada fila válida crea un producto con su saldo inicial', async () => {
    const e = await escenario();
    const r = await e.importacion.importarTexto(ENCABEZADO + '\nT-1,111,Tornillo 10 x 2",Tornillería,Caja,100,150,2,A-1,3,4', e.admin);
    expect(r.creados).toBe(1);
    expect((await e.productos.buscarPorCodigo('111'))?.existencias.total).toBe(7);
  });

  test('HU-11.2 las filas con error se informan sin detener la carga', async () => {
    const e = await escenario();
    const r = await e.importacion.importarTexto(
      ENCABEZADO + '\nT-2,770001,Repetido,X,U,1,2,1,,0,0\nT-3,333,Brocha,Pinturas,Unidad,2000,3500,4,C-2,5,0', e.admin);
    expect(r.creados).toBe(1);
    expect(r.errores[0]).toMatch(/^Fila 2:/);
  });

  test('HU-11.3 un archivo sin las columnas de la plantilla se rechaza', async () => {
    const e = await escenario();
    await expect(e.importacion.importarFilas([['codigo', 'nombre']], e.admin)).rejects.toThrow(ErrorDominio);
    await fallaCon(e.importacion.importarFilas([['codigo', 'nombre']], e.admin), /Faltan columnas/);
  });
});
