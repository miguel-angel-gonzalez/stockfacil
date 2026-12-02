import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Rol } from '../../dominio/constantes';

export interface CargaToken {
  sub: string;
  rol: Rol;
  iat: number;
  exp: number;
}

const base64url = (b: Buffer | string) => Buffer.from(b).toString('base64url');

/**
 * Emite y verifica tokens JWT firmados con HMAC-SHA256 (HS256).
 * La clave se toma de la variable STOCKFACIL_SECRETO; si no existe se genera una
 * aleatoria al iniciar (las sesiones abiertas se cierran al reiniciar el servidor).
 */
export class ServicioTokens {
  private readonly clave: Buffer;

  constructor(
    secreto: string | undefined = process.env.STOCKFACIL_SECRETO,
    private readonly duracionSegundos = 8 * 60 * 60,
  ) {
    this.clave = secreto ? Buffer.from(secreto, 'utf8') : randomBytes(32);
  }

  emitir(usuarioId: string, rol: Rol, ahora = Date.now()): string {
    const iat = Math.floor(ahora / 1000);
    const carga: CargaToken = { sub: usuarioId, rol, iat, exp: iat + this.duracionSegundos };
    const cuerpo = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' })) + '.' + base64url(JSON.stringify(carga));
    return cuerpo + '.' + this.firmar(cuerpo);
  }

  /** Devuelve la carga si la firma es válida y el token no ha vencido; si no, null. */
  verificar(token: string, ahora = Date.now()): CargaToken | null {
    const partes = String(token).split('.');
    if (partes.length !== 3) return null;
    const [cabecera, carga, firma] = partes;
    const esperada = Buffer.from(this.firmar(cabecera + '.' + carga));
    const recibida = Buffer.from(firma);
    if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;
    try {
      const datos = JSON.parse(Buffer.from(carga, 'base64url').toString('utf8')) as CargaToken;
      if (typeof datos.exp !== 'number' || datos.exp * 1000 < ahora) return null;
      return datos;
    } catch {
      return null;
    }
  }

  private firmar(texto: string): string {
    return createHmac('sha256', this.clave).update(texto).digest('base64url');
  }
}
