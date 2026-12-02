/** Pruebas de la API REST completa (Nest + Express) con los datos de demostración en memoria. */
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { FECHA_DEMO_POR_DEFECTO } from '../../src/infraestructura/semilla/catalogo-demo';
import { configurarAplicacion } from '../../src/presentacion/configurar-aplicacion';

describe('API de StockFácil', () => {
  let app: NestExpressApplication;
  const tokens: Record<string, string> = {};
  const servidor = () => app.getHttpServer();
  const como = (usuario: string) => ({ Authorization: `Bearer ${tokens[usuario]}` });

  async function iniciarSesion(usuario: string, contrasena: string): Promise<void> {
    const r = await request(servidor()).post('/api/auth/login').send({ usuario, contrasena }).expect(200);
    tokens[usuario] = r.body.token;
  }

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [AppModule.registrar({ rutaDatos: null, fechaDemo: FECHA_DEMO_POR_DEFECTO, secretoTokens: 'e2e' })],
    }).compile();
    app = configurarAplicacion(modulo.createNestApplication<NestExpressApplication>({ logger: false }));
    await app.init();
    await iniciarSesion('hrincon', 'admin123');
    await iniciarSesion('lcastro', 'caja123');
    await iniciarSesion('jpulido', 'bodega123');
  });

  afterAll(() => app.close());

  test('sirve el cliente web en la raíz', async () => {
    const r = await request(servidor()).get('/').expect(200);
    expect(r.text).toContain('StockFácil');
    await request(servidor()).get('/css/styles.css').expect(200);
  });

  test('el inicio de sesión devuelve el token y las vistas del rol; una clave errada responde 401', async () => {
    const r = await request(servidor()).post('/api/auth/login').send({ usuario: 'LCASTRO', contrasena: 'caja123' }).expect(200);
    expect(r.body.usuario).toMatchObject({ usuario: 'lcastro', rol: 'cajero', vistas: ['inicio', 'pos', 'ventas', 'productos', 'alertas'] });
    expect(r.body.usuario).not.toHaveProperty('hashContrasena');
    const mal = await request(servidor()).post('/api/auth/login').send({ usuario: 'lcastro', contrasena: 'otra' }).expect(401);
    expect(mal.body.mensaje).toBe('Usuario o contraseña incorrectos.');
  });

  test('sin token la API responde 401 y con un rol sin permiso responde 403', async () => {
    await request(servidor()).get('/api/productos').expect(401);
    await request(servidor()).get('/api/reportes').set(como('lcastro')).expect(403);
    await request(servidor()).post('/api/ventas').set(como('jpulido')).send({ lineas: [], medioPago: 'tarjeta' }).expect(403);
    const r = await request(servidor()).get('/api/productos').set(como('lcastro')).expect(200);
    expect(r.body).toHaveLength(26);
  });

  test('el reporte del 1 al 11 de octubre coincide con los datos de demostración', async () => {
    const r = await request(servidor()).get('/api/reportes?desde=2026-10-01&hasta=2026-10-11').set(como('hrincon')).expect(200);
    expect(r.body.resumen).toMatchObject({ ventas: 5652800, comprobantes: 77 });
    expect(r.body.margenPorCategoria[0].categoria).toBe('Materiales de construcción');
  });

  test('la venta sin existencias en el local se rechaza e indica la bodega', async () => {
    const vinilo = (await request(servidor()).get('/api/productos/codigo/7701340100114').set(como('lcastro')).expect(200)).body;
    const r = await request(servidor()).post('/api/ventas').set(como('lcastro'))
      .send({ lineas: [{ productoId: vinilo.id, cantidad: 5 }], medioPago: 'efectivo' }).expect(400);
    expect(r.body.mensaje).toContain('Hay 12 en bodega (Bodega B-07); registre un traslado.');
  });

  test('una venta en efectivo devuelve el comprobante con el cambio y queda en el kárdex', async () => {
    const dest = (await request(servidor()).get('/api/productos/codigo/HER-DEST').set(como('lcastro'))).body;
    const led = (await request(servidor()).get('/api/productos/codigo/7707215009108').set(como('lcastro'))).body;
    const r = await request(servidor()).post('/api/ventas').set(como('lcastro')).send({
      lineas: [{ productoId: dest.id, cantidad: 1 }, { productoId: led.id, cantidad: 3 }], medioPago: 'efectivo', recibido: 100000,
    }).expect(201);
    expect(r.body).toMatchObject({ numero: 1202, total: 58400, cambio: 41600, usuarioNombre: 'Luz Marina Castro' });

    await request(servidor()).get(`/api/kardex/${led.id}`).set(como('lcastro')).expect(403);
    const k = await request(servidor()).get(`/api/kardex/${led.id}`).set(como('jpulido')).expect(200);
    expect(k.body.movimientos.at(-1)).toMatchObject({ tipo: 'VENTA', cantidad: -3, referencia: 'Comprobante 1202' });
  });

  test('los DTO validan los tipos con mensajes en español', async () => {
    const r = await request(servidor()).post('/api/movimientos/traslados').set(como('jpulido'))
      .send({ productoId: 'PR1', cantidad: 'muchos', desde: 'bodega', hacia: 'local' }).expect(400);
    expect(r.body.mensaje).toBe('El campo «cantidad» debe ser un número.');
  });

  test('las reglas de negocio responden 400, 404 y 409 según el error del dominio', async () => {
    const traslado = await request(servidor()).post('/api/movimientos/traslados').set(como('jpulido'))
      .send({ productoId: 'PR10', cantidad: 6, desde: 'bodega', hacia: 'local' }).expect(201);
    expect(traslado.body).toHaveLength(2);
    expect(traslado.body[0].saldo).toBe(traslado.body[1].saldo);
    await request(servidor()).get('/api/productos/PR999').set(como('jpulido')).expect(404);
    const duplicado = await request(servidor()).post('/api/proveedores').set(como('jpulido'))
      .send({ nit: '900.218.775-1', nombre: 'Repetido' }).expect(409);
    expect(duplicado.body.mensaje).toBe('Ya existe un proveedor con ese NIT.');
  });

  test('siempre queda al menos un administrador activo', async () => {
    const r = await request(servidor()).put('/api/usuarios/U1').set(como('hrincon'))
      .send({ usuario: 'hrincon', nombre: 'Hernando Rincón', rol: 'admin', activo: false }).expect(400);
    expect(r.body.mensaje).toBe('Debe quedar al menos un administrador activo.');
  });

  test('la migración CSV informa las filas con error y los reportes se descargan en CSV', async () => {
    const plantilla = await request(servidor()).get('/api/importacion/plantilla').set(como('hrincon')).expect(200);
    const contenido = plantilla.text + '\r\nTOR-0612;999;Repetido;X;U;1;2;1;;0;0';
    const r = await request(servidor()).post('/api/importacion/productos').set(como('hrincon')).send({ contenido }).expect(200);
    expect(r.body.creados).toBe(1);
    expect(r.body.errores).toEqual([expect.stringMatching(/^Fila 3: Ya existe un producto/)]);

    const csv = await request(servidor()).get('/api/reportes/existencias.csv').set(como('hrincon')).expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.headers['content-disposition']).toMatch(/attachment; filename="existencias_\d{4}-\d{2}-\d{2}\.csv"/);
  });

  test('el tablero muestra el día de referencia, las alertas y los últimos movimientos', async () => {
    const r = await request(servidor()).get('/api/tablero?dia=2026-10-11').set(como('lcastro')).expect(200);
    expect(r.body.dia).toBe('2026-10-11');
    expect(r.body.serie.at(-1).dia).toBe('2026-10-11');
    expect(r.body.serie).toHaveLength(14);
    expect(r.body.recientes).toHaveLength(8);
    expect(r.body.bajoMinimo.length).toBeGreaterThan(0);
  });
});
