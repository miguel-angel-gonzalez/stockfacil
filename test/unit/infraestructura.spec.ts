/** Pruebas de los adaptadores: cifrado, tokens y unidad de trabajo. */
import { CifradorScrypt } from '../../src/infraestructura/seguridad/cifrador-scrypt';
import { ServicioTokens } from '../../src/infraestructura/seguridad/servicio-tokens';
import { GeneradorAleatorio } from '../../src/infraestructura/semilla/generador-aleatorio';
import { crearContexto, fallaCon } from '../utilidades/contexto';

describe('CifradorScrypt', () => {
  const cifrador = new CifradorScrypt();

  test('verifica la contraseña correcta y rechaza la incorrecta', () => {
    const hash = cifrador.cifrar('admin123');
    expect(hash).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(cifrador.verificar('admin123', hash)).toBe(true);
    expect(cifrador.verificar('admin124', hash)).toBe(false);
  });

  test('usa una sal distinta cada vez', () => {
    expect(cifrador.cifrar('caja123')).not.toBe(cifrador.cifrar('caja123'));
  });
});

describe('ServicioTokens', () => {
  const tokens = new ServicioTokens('secreto', 60);

  test('emite un token que se verifica con la misma clave', () => {
    const t = tokens.emitir('U1', 'cajero', 1_000_000);
    expect(tokens.verificar(t, 1_000_000)).toMatchObject({ sub: 'U1', rol: 'cajero' });
    expect(new ServicioTokens('otra').verificar(t, 1_000_000)).toBeNull();
  });

  test('rechaza tokens vencidos o alterados', () => {
    const t = tokens.emitir('U1', 'admin', 1_000_000);
    expect(tokens.verificar(t, 1_000_000 + 61_000)).toBeNull();
    const [cabecera, , firma] = t.split('.');
    const falsa = Buffer.from(JSON.stringify({ sub: 'U1', rol: 'admin', iat: 0, exp: 9e9 })).toString('base64url');
    expect(tokens.verificar(`${cabecera}.${falsa}.${firma}`)).toBeNull();
  });
});

describe('UnidadDeTrabajoJson', () => {
  test('si la operación falla, descarta todos los cambios (rollback)', async () => {
    const c = crearContexto();
    await expect(c.uow.ejecutar(async () => {
      await c.proveedores.guardar({ nit: '1', nombre: 'Uno' });
      throw new Error('falla a mitad de camino');
    })).rejects.toThrow('falla a mitad de camino');
    expect(await c.proveedores.listar()).toHaveLength(0);
    // El consecutivo también vuelve atrás.
    expect((await c.proveedores.guardar({ nit: '2', nombre: 'Dos' })).id).toBe('P1');
  });

  test('una venta rechazada no consume número de comprobante', async () => {
    const c = crearContexto();
    const admin = await c.usuarios.guardar({ usuario: 'a', nombre: 'A', rol: 'admin', contrasena: 'secreto1' });
    const p = await c.productos.guardar({
      codigo: 'A', codigoBarras: '1', nombre: 'A', categoria: 'C', unidad: 'U', costo: 1, precio: 2, stockMinimo: 0, existenciaInicialLocal: 5,
    }, admin);
    await fallaCon(c.ventas.registrar({ lineas: [{ productoId: p.id, cantidad: 1 }], medioPago: 'efectivo', recibido: 1 }, admin), /no cubre/);
    const v = await c.ventas.registrar({ lineas: [{ productoId: p.id, cantidad: 1 }], medioPago: 'efectivo' }, admin);
    expect(v.numero).toBe(1043);
  });

  test('exporta y vuelve a cargar el estado sin perder datos', async () => {
    const c = crearContexto();
    await c.datosDemo.cargar(new Date('2026-10-11T12:00:00-05:00'));
    const copia = c.almacen.exportar();
    const otro = crearContexto();
    otro.almacen.reemplazar(JSON.parse(JSON.stringify(copia)));
    expect(await otro.reportes.resumenVentas('2026-10-01', '2026-10-11')).toEqual(await c.reportes.resumenVentas('2026-10-01', '2026-10-11'));
  });
});

describe('GeneradorAleatorio', () => {
  test('la misma semilla produce la misma secuencia', () => {
    const a = new GeneradorAleatorio(20261011);
    const b = new GeneradorAleatorio(20261011);
    const serie = Array.from({ length: 5 }, () => a.siguiente());
    expect(Array.from({ length: 5 }, () => b.siguiente())).toEqual(serie);
    serie.forEach((x) => expect(x >= 0 && x < 1).toBe(true));
  });
});
