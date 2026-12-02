import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { CifradorContrasenas } from '../../dominio/puertos';

/**
 * Cifrado de contraseñas con scrypt (módulo crypto de Node) y sal aleatoria de 16 bytes.
 * Formato guardado: scrypt$<sal hex>$<hash hex>.
 */
export class CifradorScrypt implements CifradorContrasenas {
  private static readonly LONGITUD = 32;

  cifrar(contrasena: string): string {
    const sal = randomBytes(16);
    const hash = scryptSync(contrasena, sal, CifradorScrypt.LONGITUD);
    return `scrypt$${sal.toString('hex')}$${hash.toString('hex')}`;
  }

  verificar(contrasena: string, guardado: string): boolean {
    const [algoritmo, salHex, hashHex] = String(guardado).split('$');
    if (algoritmo !== 'scrypt' || !salHex || !hashHex) return false;
    const esperado = Buffer.from(hashHex, 'hex');
    const calculado = scryptSync(contrasena, Buffer.from(salHex, 'hex'), esperado.length);
    return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
  }
}
