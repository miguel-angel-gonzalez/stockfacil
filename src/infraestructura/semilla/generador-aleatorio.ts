/**
 * Generador pseudoaleatorio con semilla fija (algoritmo mulberry32): la misma
 * semilla produce siempre la misma secuencia, así los datos de demostración son
 * reproducibles.
 */
export class GeneradorAleatorio {
  private estado: number;

  constructor(semilla: number) {
    this.estado = semilla >>> 0;
  }

  /** Número en el intervalo [0, 1). */
  siguiente(): number {
    this.estado = (this.estado + 0x6d2b79f5) >>> 0;
    let t = this.estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

/**
 * Calendario de Bogotá (UTC-5, sin horario de verano). Calcula fechas a partir
 * del día base sin depender de la zona horaria del servidor.
 */
export class CalendarioBogota {
  private static readonly DESFASE_HORAS = 5;
  private readonly anio: number;
  private readonly mes: number;
  private readonly dia: number;

  constructor(base: Date) {
    const local = new Date(base.getTime() - CalendarioBogota.DESFASE_HORAS * 3600_000);
    this.anio = local.getUTCFullYear();
    this.mes = local.getUTCMonth();
    this.dia = local.getUTCDate();
  }

  /** Fecha y hora de Bogotá, `diasAtras` días antes del día base. Los minutos pueden pasar de 59. */
  aLaHora(diasAtras: number, hora: number, minuto: number): Date {
    return new Date(Date.UTC(this.anio, this.mes, this.dia - diasAtras, hora + CalendarioBogota.DESFASE_HORAS, minuto));
  }

  /** Día de la semana (0 = domingo). */
  diaSemana(diasAtras: number): number {
    return new Date(Date.UTC(this.anio, this.mes, this.dia - diasAtras)).getUTCDay();
  }
}
