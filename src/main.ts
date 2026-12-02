import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { opcionesDesdeEntorno } from './infraestructura/configuracion';
import { configurarAplicacion } from './presentacion/configurar-aplicacion';

/** Punto de entrada: API REST en /api y cliente web en la raíz. */
async function iniciar(): Promise<void> {
  const opciones = opcionesDesdeEntorno();
  const app = await NestFactory.create<NestExpressApplication>(AppModule.registrar(opciones));
  configurarAplicacion(app);
  const puerto = Number(process.env.PORT) || 3000;
  await app.listen(puerto);
  Logger.log(`StockFácil disponible en http://localhost:${puerto} (datos: ${opciones.rutaDatos})`, 'StockFacil');
}

void iniciar();
