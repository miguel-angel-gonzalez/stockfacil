import { IsOptional, Matches } from 'class-validator';

/** Mensajes de validación en español para los DTO. */
export const texto = (campo: string) => ({ message: `El campo «${campo}» debe ser un texto.` });
export const numero = (campo: string) => ({ message: `El campo «${campo}» debe ser un número.` });
export const booleano = (campo: string) => ({ message: `El campo «${campo}» debe ser verdadero o falso.` });
export const obligatorio = (campo: string) => ({ message: `El campo «${campo}» es obligatorio.` });

const FORMATO_DIA = /^\d{4}-\d{2}-\d{2}$/;
const mensajeDia = (campo: string) => ({ message: `La fecha «${campo}» debe tener el formato AAAA-MM-DD.` });

/** Periodo de consulta: ?desde=AAAA-MM-DD&hasta=AAAA-MM-DD (ambos opcionales). */
export class PeriodoDto {
  @IsOptional() @Matches(FORMATO_DIA, mensajeDia('desde'))
  desde?: string;

  @IsOptional() @Matches(FORMATO_DIA, mensajeDia('hasta'))
  hasta?: string;
}
