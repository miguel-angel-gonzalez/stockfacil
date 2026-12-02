import { join } from 'node:path';
import { FECHA_DEMO_POR_DEFECTO } from './semilla/catalogo-demo';

/** Opciones de arranque de la aplicación. */
export interface OpcionesStockFacil {
  /** Archivo JSON de datos; null para trabajar solo en memoria (pruebas). */
  rutaDatos: string | null;
  /** Fecha base de los datos de demostración que se cargan cuando el almacén está vacío. */
  fechaDemo: string;
  /** Clave para firmar los tokens; si falta se genera una aleatoria al iniciar. */
  secretoTokens?: string;
}

export const OPCIONES_STOCKFACIL = Symbol('OpcionesStockFacil');

/** Lee las opciones de las variables de entorno. */
export function opcionesDesdeEntorno(entorno: NodeJS.ProcessEnv = process.env): OpcionesStockFacil {
  return {
    rutaDatos: entorno.STOCKFACIL_DATOS || join(process.cwd(), 'data', 'stockfacil.json'),
    fechaDemo: entorno.STOCKFACIL_FECHA_DEMO || FECHA_DEMO_POR_DEFECTO,
    secretoTokens: entorno.STOCKFACIL_SECRETO,
  };
}
