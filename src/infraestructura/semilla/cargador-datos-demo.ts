import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ErrorDominio } from '../../dominio/errores';
import { Producto } from '../../dominio/entidades/producto';
import { Usuario } from '../../dominio/entidades/usuario';
import { ADMINISTRADOR_DATOS, AdministradorDatos, UNIDAD_DE_TRABAJO, UnidadDeTrabajo } from '../../dominio/puertos';
import { InventarioService } from '../../aplicacion/inventario.service';
import { ProductosService } from '../../aplicacion/productos.service';
import { ProveedoresService } from '../../aplicacion/proveedores.service';
import { UsuariosService } from '../../aplicacion/usuarios.service';
import { VentasService } from '../../aplicacion/ventas.service';
import { OPCIONES_STOCKFACIL, OpcionesStockFacil } from '../configuracion';
import { PESOS_VENTA, PRODUCTOS_DEMO, PROVEEDORES_DEMO, SEMILLA, USUARIOS_DEMO } from './catalogo-demo';
import { CalendarioBogota, GeneradorAleatorio } from './generador-aleatorio';

/**
 * Carga los datos de demostración: usuarios, proveedores, catálogo y tres semanas
 * de traslados, compras y ventas simuladas con semilla fija. Usa los mismos casos
 * de uso que la API, así los datos cumplen todas las reglas de negocio.
 */
@Injectable()
export class CargadorDatosDemo implements OnApplicationBootstrap {
  private readonly registro = new Logger('DatosDemo');

  constructor(
    @Inject(OPCIONES_STOCKFACIL) private readonly opciones: OpcionesStockFacil,
    @Inject(UNIDAD_DE_TRABAJO) private readonly uow: UnidadDeTrabajo,
    @Inject(ADMINISTRADOR_DATOS) private readonly datos: AdministradorDatos,
    private readonly usuarios: UsuariosService,
    private readonly proveedores: ProveedoresService,
    private readonly productos: ProductosService,
    private readonly inventario: InventarioService,
    private readonly ventas: VentasService,
  ) {}

  /** Al iniciar el servidor, si no hay datos guardados se cargan los de demostración. */
  async onApplicationBootstrap(): Promise<void> {
    if (await this.datos.estaVacio()) {
      await this.cargar(new Date(this.opciones.fechaDemo));
      this.registro.log(`Datos de demostración cargados (fecha base ${this.opciones.fechaDemo}).`);
    }
  }

  /** Borra todo y vuelve a cargar los datos de demostración (opción del administrador). */
  restablecer(): Promise<void> {
    return this.uow.ejecutar(async () => {
      await this.datos.vaciar();
      await this.cargar(new Date(this.opciones.fechaDemo));
    });
  }

  /** Genera los datos tomando `hoy` como último día de operación. Todo en una sola transacción. */
  cargar(hoy: Date): Promise<void> {
    return this.uow.ejecutar(() => this.generar(hoy));
  }

  private async generar(hoy: Date): Promise<void> {
    const cal = new CalendarioBogota(hoy);
    const usuarios: Usuario[] = [];
    for (const u of USUARIOS_DEMO) usuarios.push(await this.usuarios.guardar(u));
    const [admin, bodega, caja] = usuarios;

    const proveedores = [];
    for (const p of PROVEEDORES_DEMO) proveedores.push(await this.proveedores.guardar(p));

    const inicio = cal.aLaHora(22, 7, 30);
    const productos: Producto[] = [];
    for (const r of PRODUCTOS_DEMO) {
      productos.push(await this.productos.guardar({
        codigo: r[0], codigoBarras: r[1], nombre: r[2], categoria: r[3], unidad: r[4], costo: r[5], precio: r[6],
        stockMinimo: r[7], ubicacion: r[8], proveedorId: proveedores[r[9]].id, existenciaInicialLocal: r[10], existenciaInicialBodega: r[11],
      }, admin, inicio));
    }

    const azar = new GeneradorAleatorio(SEMILLA);
    const rand = () => azar.siguiente();
    const sumaPesos = PESOS_VENTA.reduce((a, b) => a + b, 0);
    const elegir = (): Producto => {
      let x = rand() * sumaPesos;
      for (let i = 0; i < PESOS_VENTA.length; i++) {
        x -= PESOS_VENTA[i];
        if (x <= 0) return productos[i];
      }
      return productos[0];
    };

    for (let dia = 21; dia >= 0; dia--) {
      const diaSemana = cal.diaSemana(dia);
      const domingo = diaSemana === 0; // los domingos solo se abre en la mañana

      // Cada mañana el bodeguero surte el local con lo que se agotó.
      for (const p of productos) {
        const { enLocal, enBodega } = p.existencias;
        if (enLocal <= Math.max(1, Math.round(p.stockMinimo * 0.3)) && enBodega > 0 && rand() < 0.8) {
          const cantidad = Math.min(enBodega, Math.max(1, Math.round(p.stockMinimo * 0.8)));
          await this.inventario.trasladar({ productoId: p.id, desde: 'bodega', hacia: 'local', cantidad }, bodega, cal.aLaHora(dia, 7, 15));
        }
      }

      // Compras a proveedores los martes y viernes.
      if (diaSemana === 2 || diaSemana === 5) {
        for (const [i, p] of productos.entries()) {
          if (p.existencias.total < p.stockMinimo * 1.5 && i !== 0 && i !== 8 && rand() < 0.6) {
            await this.inventario.registrarCompra({
              productoId: p.id, cantidad: Math.round(p.stockMinimo * 2), ubicacion: 'bodega', costoUnitario: p.costo,
              proveedorId: p.proveedorId, referencia: 'FE-' + (3000 + Math.floor(rand() * 900)),
            }, bodega, cal.aLaHora(dia, 7, 40));
          }
        }
      }

      const ventasDelDia = domingo || dia === 0 ? 4 : 7 + Math.floor(rand() * 6);
      const horasAbierto = domingo || dia === 0 ? 3 : 10;
      for (let n = 0; n < ventasDelDia; n++) {
        const lineas: { productoId: string; cantidad: number }[] = [];
        const numeroLineas = 1 + Math.floor(rand() * 3);
        for (let k = 0; k < numeroLineas; k++) {
          const p = elegir();
          if (lineas.some((l) => l.productoId === p.id)) continue;
          const maximo = p.unidad === 'Metro' ? 15 : p.unidad === 'Bulto' ? 4 : 3;
          lineas.push({ productoId: p.id, cantidad: 1 + Math.floor(rand() * maximo) });
        }
        const medioPago = rand() < 0.6 ? 'efectivo' : rand() < 0.7 ? 'tarjeta' : 'transferencia';
        const minutos = Math.floor(((n + rand()) * horasAbierto * 60) / ventasDelDia);
        try {
          await this.ventas.registrar({ lineas, medioPago }, caja, cal.aLaHora(dia, 8, minutos));
        } catch (e) {
          // Sin existencias en el local: en la vida real el cliente se va sin comprar.
          if (!(e instanceof ErrorDominio)) throw e;
        }
      }

      // Conteo físico de mostrador con una diferencia en la cinta aislante.
      const cinta = productos[8];
      if (dia === 4 && cinta.existencias.enLocal > 0) {
        await this.inventario.ajustar({
          productoId: cinta.id, ubicacion: 'local', contado: cinta.existencias.enLocal - 1,
          nota: 'Conteo semanal de mostrador; una unidad averiada',
        }, bodega, cal.aLaHora(dia, 18, 10));
      }
    }
  }
}
