import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationError } from 'class-validator';
import { join } from 'node:path';

/** Primer mensaje de cada campo con error (también en objetos anidados, como las líneas de la venta). */
function mensajes(errores: ValidationError[]): string[] {
  return errores.flatMap((e) => [
    ...Object.values(e.constraints ?? {}).slice(0, 1),
    ...mensajes(e.children ?? []),
  ]);
}

/**
 * Configuración común del servidor y de las pruebas e2e: prefijo /api, validación
 * de los DTO, límite del cuerpo (para la migración CSV) y archivos del cliente web.
 */
export function configurarAplicacion(app: NestExpressApplication): NestExpressApplication {
  app.setGlobalPrefix('api');
  app.useBodyParser('json', { limit: '5mb' });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    exceptionFactory: (errores) => new BadRequestException(mensajes(errores).join(' ')),
  }));
  app.useStaticAssets(join(__dirname, '..', '..', 'public'));
  return app;
}
