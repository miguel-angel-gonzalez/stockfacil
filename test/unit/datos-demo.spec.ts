/** Los datos de demostración reproducen las cifras del prototipo de la Actividad 4. */
import { crearContexto, Contexto } from '../utilidades/contexto';

describe('Datos de demostración (fecha base 11 de octubre de 2026)', () => {
  let c: Contexto;

  beforeAll(async () => {
    c = crearContexto();
    await c.datosDemo.cargar(new Date('2026-10-11T12:00:00-05:00'));
  });

  test('cargan 3 usuarios, 4 proveedores y 26 productos', async () => {
    expect((await c.usuarios.listar()).map((u) => u.usuario)).toEqual(['hrincon', 'jpulido', 'lcastro']);
    expect(await c.proveedores.listar()).toHaveLength(4);
    expect(await c.productos.buscar()).toHaveLength(26);
  });

  test('el reporte del 1 al 11 de octubre suma COP 5.711.200 en 78 comprobantes con margen de 33,5 %', async () => {
    // Datos generados: 77 comprobantes. Las cifras del documento incluyen la venta de
    // ejemplo N.º 1202 (COP 58.400, cambio de 41.600) registrada en el punto de venta.
    const generado = await c.reportes.resumenVentas('2026-10-01', '2026-10-11');
    expect(generado.ventas).toBe(5652800);
    expect(generado.comprobantes).toBe(77);

    const destornilladores = (await c.productos.buscarPorCodigo('HER-DEST'))!;
    const bombillo = (await c.productos.buscarPorCodigo('ELE-LED9'))!;
    const cajera = (await c.usuarios.listar()).find((u) => u.usuario === 'lcastro')!;
    const venta = await c.ventas.registrar({
      lineas: [{ productoId: destornilladores.id, cantidad: 1 }, { productoId: bombillo.id, cantidad: 3 }],
      medioPago: 'efectivo', recibido: 100000,
    }, cajera, new Date('2026-10-11T11:20:00-05:00'));
    expect(venta.numero).toBe(1202);
    expect(venta.total).toBe(58400);
    expect(venta.cambio).toBe(41600);

    const r = await c.reportes.resumenVentas('2026-10-01', '2026-10-11');
    expect(r.ventas).toBe(5711200);
    expect(r.comprobantes).toBe(78);
    expect(r.margenPorcentaje).toBeCloseTo(0.335, 3);
  });

  test('el cemento gris es el de mayor venta y el de menor margen (18,4 %)', async () => {
    const rotacion = (await c.reportes.reporte('2026-10-01', '2026-10-11')).rotacion;
    const porVentas = [...rotacion].sort((a, b) => b.ventas - a.ventas);
    const margen = (r: { ventas: number; costo: number }) => (r.ventas - r.costo) / r.ventas;
    expect(porVentas[0].nombre).toBe('Cemento gris uso general 50 kg');
    expect(margen(porVentas[0])).toBeCloseTo(0.184, 3);
    expect(Math.min(...rotacion.map(margen))).toBe(margen(porVentas[0]));
  });

  test('los comprobantes se numeran desde el 1043 sin saltos', async () => {
    const numeros = (await c.ventas.listar()).map((v) => v.numero);
    expect(numeros[0]).toBe(1043);
    numeros.forEach((n, i) => expect(n).toBe(1043 + i));
  });

  test('el vinilo queda con 1 unidad en el local y 12 en bodega (B-07)', async () => {
    const vinilo = (await c.productos.buscarPorCodigo('PIN-VIN1'))!;
    expect(vinilo.existencias.toJSON()).toEqual({ local: 1, bodega: 12 });
    expect(vinilo.ubicacion).toBe('Bodega B-07');
  });

  test('restablecer descarta los cambios y vuelve a dejar los datos generados', async () => {
    const vinilo = (await c.productos.buscarPorCodigo('PIN-VIN1'))!;
    await c.inventario.trasladar({ productoId: vinilo.id, cantidad: 6, desde: 'bodega', hacia: 'local' }, null);
    await c.datosDemo.restablecer();
    const r = await c.reportes.resumenVentas('2026-10-01', '2026-10-11');
    expect([r.ventas, r.comprobantes]).toEqual([5652800, 77]);
    expect((await c.productos.buscarPorCodigo('PIN-VIN1'))!.existencias.toJSON()).toEqual({ local: 1, bodega: 12 });
  });
});
