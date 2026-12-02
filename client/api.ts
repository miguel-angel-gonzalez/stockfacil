/** Error devuelto por la API, con el mensaje en español para mostrar al usuario. */
export class ErrorApi extends Error {
  constructor(readonly estado: number, mensaje: string) {
    super(mensaje);
  }
}

/**
 * Cliente HTTP de la API REST. Guarda el token de la sesión en sessionStorage
 * y lo envía en la cabecera Authorization de cada petición.
 */
export class ClienteApi {
  private static readonly CLAVE_SESION = 'stockfacil.token';
  private token: string | null = sessionStorage.getItem(ClienteApi.CLAVE_SESION);

  /** Se invoca cuando la API responde 401 (sesión vencida o usuario desactivado). */
  alPerderSesion: () => void = () => undefined;

  constructor(private readonly base = '/api') {}

  get tieneSesion(): boolean {
    return !!this.token;
  }

  guardarToken(token: string | null): void {
    this.token = token;
    if (token) sessionStorage.setItem(ClienteApi.CLAVE_SESION, token);
    else sessionStorage.removeItem(ClienteApi.CLAVE_SESION);
  }

  get<T>(ruta: string, consulta?: Record<string, string | number | boolean | undefined>): Promise<T> {
    const params = new URLSearchParams();
    Object.entries(consulta ?? {}).forEach(([k, v]) => { if (v !== undefined && v !== '') params.set(k, String(v)); });
    const qs = params.toString();
    return this.enviar<T>('GET', qs ? `${ruta}?${qs}` : ruta);
  }

  post<T>(ruta: string, cuerpo?: unknown): Promise<T> {
    return this.enviar<T>('POST', ruta, cuerpo);
  }

  put<T>(ruta: string, cuerpo: unknown): Promise<T> {
    return this.enviar<T>('PUT', ruta, cuerpo);
  }

  /** Descarga un CSV protegido (el enlace directo no llevaría el token). */
  async descargar(ruta: string): Promise<void> {
    const r = await this.pedir('GET', ruta);
    const nombre = /filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') ?? '')?.[1] ?? 'reporte.csv';
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(await r.blob());
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    setTimeout(() => { URL.revokeObjectURL(enlace.href); enlace.remove(); }, 0);
  }

  private async enviar<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
    const r = await this.pedir(metodo, ruta, cuerpo);
    return (await r.json()) as T;
  }

  private async pedir(metodo: string, ruta: string, cuerpo?: unknown): Promise<Response> {
    const cabeceras: Record<string, string> = {};
    if (this.token) cabeceras.Authorization = `Bearer ${this.token}`;
    if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
    let r: Response;
    try {
      r = await fetch(this.base + ruta, { method: metodo, headers: cabeceras, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
    } catch {
      throw new ErrorApi(0, 'No hay conexión con el servidor de StockFácil.');
    }
    if (!r.ok) {
      const datos = (await r.json().catch(() => ({}))) as { mensaje?: string };
      if (r.status === 401 && ruta !== '/auth/login') {
        this.guardarToken(null);
        this.alPerderSesion();
      }
      throw new ErrorApi(r.status, datos.mensaje ?? `Error ${r.status}.`);
    }
    return r;
  }
}
