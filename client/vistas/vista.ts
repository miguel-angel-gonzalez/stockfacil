import { ClienteApi, ErrorApi } from '../api.js';
import { Producto, UsuarioSesion } from '../tipos.js';

/** Línea del carrito del punto de venta (se conserva al cambiar de vista). */
export interface LineaCarrito {
  producto: Producto;
  cantidad: number;
}

/** Servicios que la aplicación ofrece a cada vista. */
export interface Entorno {
  readonly api: ClienteApi;
  readonly usuario: UsuarioSesion;
  carrito: LineaCarrito[];
  puede(vista: string): boolean;
  aviso(mensaje: string, tipo?: 'ok' | 'error'): void;
  abrirModal(html: string, alAbrir?: (dialogo: HTMLDialogElement) => void): void;
  cerrarModal(): void;
  navegar(ruta: string): void;
  /** Vuelve a dibujar la vista actual con datos frescos de la API. */
  refrescar(): void;
}

/**
 * Pantalla de la aplicación. Cada subclase sabe dibujarse en el contenedor y
 * conectar sus eventos; la aplicación solo conoce esta interfaz común.
 */
export abstract class Vista {
  abstract readonly titulo: string;

  constructor(protected readonly entorno: Entorno) {}

  abstract mostrar(contenedor: HTMLElement, parametros: URLSearchParams): Promise<void>;

  protected get api(): ClienteApi {
    return this.entorno.api;
  }

  /**
   * Ejecuta una operación contra la API y muestra el aviso de éxito o el mensaje
   * de error del servidor. Devuelve undefined si la operación falló.
   */
  protected async intentar<T>(operacion: () => Promise<T>, exito?: string | ((r: T) => string)): Promise<T | undefined> {
    try {
      const r = await operacion();
      if (exito) this.entorno.aviso(typeof exito === 'function' ? exito(r) : exito);
      return r;
    } catch (e) {
      if (!(e instanceof ErrorApi)) console.error(e);
      this.entorno.aviso(e instanceof Error ? e.message : String(e), 'error');
      return undefined;
    }
  }
}
