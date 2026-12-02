import { DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AlertasService } from './aplicacion/alertas.service';
import { ImportacionService } from './aplicacion/importacion.service';
import { InventarioService } from './aplicacion/inventario.service';
import { ProductosService } from './aplicacion/productos.service';
import { ProveedoresService } from './aplicacion/proveedores.service';
import { ReportesService } from './aplicacion/reportes.service';
import { UsuariosService } from './aplicacion/usuarios.service';
import { VentasService } from './aplicacion/ventas.service';
import { OpcionesStockFacil } from './infraestructura/configuracion';
import { InfraestructuraModule } from './infraestructura/infraestructura.module';
import { CargadorDatosDemo } from './infraestructura/semilla/cargador-datos-demo';
import { ImportacionController, SistemaController, UsuariosController } from './presentacion/controladores/administracion.controller';
import { AutenticacionController } from './presentacion/controladores/autenticacion.controller';
import { AlertasController, ReportesController, TableroController } from './presentacion/controladores/consultas.controller';
import { KardexController, MovimientosController } from './presentacion/controladores/movimientos.controller';
import { ProductosController } from './presentacion/controladores/productos.controller';
import { ProveedoresController } from './presentacion/controladores/proveedores.controller';
import { VentasController } from './presentacion/controladores/ventas.controller';
import { FiltroErrores } from './presentacion/filtro-errores';
import { Presentador } from './presentacion/presentadores';
import { AutenticacionGuard } from './presentacion/seguridad/autenticacion.guard';
import { RolesGuard } from './presentacion/seguridad/roles.guard';

/** Módulo raíz: casos de uso, controladores REST, guards y filtro de errores. */
@Module({})
export class AppModule {
  static registrar(opciones: OpcionesStockFacil): DynamicModule {
    return {
      module: AppModule,
      imports: [InfraestructuraModule.registrar(opciones)],
      controllers: [
        AutenticacionController, TableroController, ProductosController, ProveedoresController,
        MovimientosController, KardexController, VentasController, AlertasController,
        ReportesController, UsuariosController, ImportacionController, SistemaController,
      ],
      providers: [
        UsuariosService, ProveedoresService, InventarioService, ProductosService, VentasService,
        AlertasService, ReportesService, ImportacionService, CargadorDatosDemo, Presentador,
        // El orden importa: primero se identifica al usuario y después se revisa su rol.
        { provide: APP_GUARD, useClass: AutenticacionGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_FILTER, useClass: FiltroErrores },
      ],
    };
  }
}
