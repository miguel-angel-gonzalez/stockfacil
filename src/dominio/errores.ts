/**
 * Errores de negocio. La capa de API los traduce a respuestas HTTP
 * (400, 404 y 409) con el mensaje en español para el usuario.
 */
export class ErrorDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

/** El recurso solicitado no existe (HTTP 404). */
export class ErrorNoEncontrado extends ErrorDominio {}

/** El dato choca con uno existente, por ejemplo un código repetido (HTTP 409). */
export class ErrorConflicto extends ErrorDominio {}

/** Credenciales incorrectas o usuario inactivo (HTTP 401). */
export class ErrorNoAutorizado extends ErrorDominio {}
