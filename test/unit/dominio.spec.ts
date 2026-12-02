/** Pruebas de las entidades y objetos del dominio, sin servicios ni persistencia. */
import { rolesConVista } from '../../src/dominio/constantes';
import { Existencia } from '../../src/dominio/entidades/existencia';
import { Producto } from '../../src/dominio/entidades/producto';
import { Usuario } from '../../src/dominio/entidades/usuario';
import { Venta } from '../../src/dominio/entidades/venta';
import { ErrorConflicto, ErrorDominio, ErrorNoAutorizado, ErrorNoEncontrado } from '../../src/dominio/errores';
import { diaDe, sumarDias } from '../../src/dominio/fechas';
import { AnalisisVentas } from '../../src/dominio/reportes/analisis-ventas';
import { ExportableCsv, PlantillaImportacion, ReporteExistencias, ReporteRotacion } from '../../src/dominio/reportes/reportes-csv';
import { FiltroErrores } from '../../src/presentacion/filtro-errores';

const campos = {
  codigo: 'x-1', codigoBarras: '7701', nombre: 'Brocha 3"', categoria: 'Pinturas', unidad: 'Unidad',
  costo: 5400, precio: 9800, stockMinimo: 10, ubicacion: 'Local L-04', proveedorId: '',
};

describe('Existencia', () => {
  test('separa el local de la bodega y suma el total', () => {
    const e = new Existencia(3, 10);
    e.aplicar('bodega', -4);
    expect([e.enLocal, e.enBodega, e.total]).toEqual([3, 6, 9]);
    expect(e.quedariaNegativa('local', -4)).toBe(true);
  });
});

describe('Producto', () => {
  test('normaliza el código interno a mayúsculas y exige los campos obligatorios', () => {
    expect(Producto.validar(campos).codigo).toBe('X-1');
    expect(() => Producto.validar({ ...campos, nombre: '  ' })).toThrow('El campo «nombre» es obligatorio.');
  });

  test('nunca deja saldo negativo: rechaza la salida sin modificar las existencias', () => {
    const p = Producto.crear('PR1', Producto.validar(campos));
    p.moverExistencias('local', 2);
    expect(() => p.moverExistencias('local', -3)).toThrow(ErrorDominio);
    expect(p.existencias.enLocal).toBe(2);
  });

  test('calcula el estado, el pedido sugerido y la necesidad de traslado', () => {
    const p = Producto.crear('PR1', Producto.validar(campos));
    expect(p.estadoExistencias).toBe('agotado');
    p.moverExistencias('bodega', 4);
    expect(p.estadoExistencias).toBe('bajo_minimo');
    expect(p.pedidoSugerido).toBe(16);
    expect(p.requiereTrasladoAlLocal).toBe(true);
    p.moverExistencias('bodega', 20);
    expect(p.estadoExistencias).toBe('normal');
    expect(p.pedidoSugerido).toBe(1);
  });
});

describe('Venta', () => {
  const linea = { productoId: 'PR1', nombre: 'Brocha', cantidad: 2, precio: 9800, costo: 5400 };

  test('calcula total, cambio y cliente por defecto', () => {
    const v = Venta.crear({ numero: 1043, fecha: new Date().toISOString(), lineas: [linea], medioPago: 'efectivo', recibido: 20000, usuarioId: 'U1' });
    expect([v.id, v.total, v.cambio, v.cliente, v.costoTotal, v.articulos]).toEqual(['V1043', 19600, 400, 'Consumidor final', 10800, 2]);
  });

  test('con tarjeta se asume el pago exacto', () => {
    const v = Venta.crear({ numero: 1, fecha: new Date().toISOString(), lineas: [linea], medioPago: 'tarjeta', recibido: 5, usuarioId: 'U1' });
    expect(v.recibido).toBe(19600);
    expect(v.cambio).toBe(0);
  });
});

describe('Usuario', () => {
  test('no expone el hash de la contraseña en su representación pública', () => {
    const u = Usuario.desdeDatos({ id: 'U1', usuario: 'lcastro', nombre: 'Luz', rol: 'cajero', hashContrasena: 'scrypt$x$y', activo: true });
    expect(u.aPublico()).not.toHaveProperty('hashContrasena');
    expect(u.aPublico().rolNombre).toBe('Cajero');
  });

  test('la contraseña debe tener al menos seis caracteres', () => {
    expect(() => Usuario.validarContrasena('12345')).toThrow(/al menos 6/);
  });
});

describe('Permisos y fechas', () => {
  test('cada vista se asigna a los roles de la matriz de permisos', () => {
    expect(rolesConVista('pos')).toEqual(['admin', 'cajero']);
    expect(rolesConVista('kardex')).toEqual(['admin', 'bodeguero']);
    expect(rolesConVista('reportes')).toEqual(['admin']);
  });

  test('el día se calcula en Colombia y se puede desplazar', () => {
    expect(diaDe('2026-10-10T03:30:00Z')).toBe('2026-10-09');
    expect(sumarDias('2026-10-01', -1)).toBe('2026-09-30');
  });
});

describe('Reportes', () => {
  const venta = (numero: number, lineas: { productoId: string; nombre: string; cantidad: number; precio: number; costo: number }[]) =>
    Venta.crear({ numero, fecha: '2026-10-05T15:00:00Z', lineas, medioPago: 'tarjeta', usuarioId: 'U1' });

  test('el análisis agrupa por día, medio de pago, producto y categoría', () => {
    const a = new AnalisisVentas([
      venta(1, [{ productoId: 'A', nombre: 'Cemento', cantidad: 2, precio: 36500, costo: 29800 }]),
      venta(2, [{ productoId: 'B', nombre: 'Brocha', cantidad: 3, precio: 9800, costo: 5400 }]),
    ]);
    const r = a.resumen();
    expect([r.comprobantes, r.ventas, r.costo, r.ticketPromedio]).toEqual([2, 102400, 75800, 51200]);
    expect(r.porDia).toEqual({ '2026-10-05': 102400 });
    expect(a.rotacion().map((x) => x.nombre)).toEqual(['Brocha', 'Cemento']);
    const categorias = a.margenPorCategoria((id) => (id === 'A' ? 'Construcción' : 'Pinturas'));
    expect(categorias[0].categoria).toBe('Construcción');
  });

  test('todos los reportes exportables comparten la misma interfaz (polimorfismo)', () => {
    const documentos: ExportableCsv[] = [
      new ReporteRotacion('2026-10-01', '2026-10-11', [{ productoId: 'A', nombre: 'Cemento', unidades: 2, ventas: 73000, costo: 59600 }]),
      new ReporteExistencias('2026-10-11', []),
      new PlantillaImportacion(),
    ];
    expect(documentos.map((d) => d.nombreArchivo)).toEqual(['rotacion_2026-10-01_2026-10-11.csv', 'existencias_2026-10-11.csv', 'plantilla_productos.csv']);
    expect(documentos[0].aCsv()).toBe('﻿Producto;Unidades;Ventas;Costo;Margen\r\nCemento;2;73000;59600;13400');
    expect(documentos[2].aCsv()).toContain('"Tornillo autoperforante 10 x 2"" (caja x 100)"');
  });
});

describe('Jerarquía de errores', () => {
  test('cada tipo de error del dominio se traduce a su código HTTP', () => {
    const filtro = new FiltroErrores();
    expect(filtro.traducir(new ErrorDominio('a'))[0]).toBe(400);
    expect(filtro.traducir(new ErrorNoAutorizado('b'))[0]).toBe(401);
    expect(filtro.traducir(new ErrorNoEncontrado('c'))[0]).toBe(404);
    expect(filtro.traducir(new ErrorConflicto('d'))).toEqual([409, 'd']);
  });
});
