import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ErrorConflicto, ErrorDominio, ErrorNoAutorizado, ErrorNoEncontrado } from '../dominio/errores';

interface RespuestaHttp {
  status(codigo: number): RespuestaHttp;
  json(cuerpo: unknown): void;
}

/**
 * Traduce los errores a respuestas JSON `{ estado, mensaje }`.
 * Los errores de negocio conservan su mensaje en español; los inesperados se registran
 * en el log y el cliente recibe un mensaje genérico.
 */
@Catch()
export class FiltroErrores implements ExceptionFilter {
  private readonly registro = new Logger('Errores');

  catch(error: unknown, host: ArgumentsHost): void {
    const [estado, mensaje] = this.traducir(error);
    host.switchToHttp().getResponse<RespuestaHttp>().status(estado).json({ estado, mensaje });
  }

  traducir(error: unknown): [number, string] {
    if (error instanceof ErrorDominio) return [FiltroErrores.estadoDe(error), error.message];
    if (error instanceof HttpException) {
      const cuerpo = error.getResponse();
      const mensaje = typeof cuerpo === 'string' ? cuerpo : (cuerpo as { message?: string | string[] }).message ?? error.message;
      return [error.getStatus(), Array.isArray(mensaje) ? mensaje.join(' ') : String(mensaje)];
    }
    this.registro.error(error instanceof Error ? error.stack ?? error.message : String(error));
    return [HttpStatus.INTERNAL_SERVER_ERROR, 'Ocurrió un error inesperado. Intente de nuevo.'];
  }

  /** La jerarquía de errores del dominio define el código HTTP. */
  private static estadoDe(error: ErrorDominio): number {
    if (error instanceof ErrorNoAutorizado) return HttpStatus.UNAUTHORIZED;
    if (error instanceof ErrorNoEncontrado) return HttpStatus.NOT_FOUND;
    if (error instanceof ErrorConflicto) return HttpStatus.CONFLICT;
    return HttpStatus.BAD_REQUEST;
  }
}
