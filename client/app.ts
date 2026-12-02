import { ClienteApi } from './api.js';
import { Alertas, UsuarioSesion } from './tipos.js';
import { $, $$, datosFormulario, esc } from './utilidades.js';
import { VistaAlertas } from './vistas/alertas.js';
import { VistaImportar } from './vistas/importar.js';
import { VistaInicio } from './vistas/inicio.js';
import { VistaKardex } from './vistas/kardex.js';
import { VistaMovimientos } from './vistas/movimientos.js';
import { VistaProductos } from './vistas/productos.js';
import { VistaProveedores } from './vistas/proveedores.js';
import { VistaPuntoDeVenta } from './vistas/punto-de-venta.js';
import { VistaReportes } from './vistas/reportes.js';
import { VistaUsuarios } from './vistas/usuarios.js';
import { VistaVentas } from './vistas/ventas.js';
import { Entorno, LineaCarrito, Vista } from './vistas/vista.js';

/** Pantallas registradas por ruta, en el orden del menú. */
const VISTAS: Record<string, new (entorno: Entorno) => Vista> = {
  inicio: VistaInicio,
  pos: VistaPuntoDeVenta,
  ventas: VistaVentas,
  productos: VistaProductos,
  movimientos: VistaMovimientos,
  kardex: VistaKardex,
  proveedores: VistaProveedores,
  alertas: VistaAlertas,
  reportes: VistaReportes,
  usuarios: VistaUsuarios,
  importar: VistaImportar,
};

/**
 * Aplicación de una sola página: inicio de sesión, menú según el rol, enrutador
 * por hash (#/vista?parámetros), avisos y ventana modal. Las vistas reciben esta
 * clase como su entorno.
 */
class Aplicacion implements Entorno {
  readonly api = new ClienteApi();
  carrito: LineaCarrito[] = [];
  private sesion: UsuarioSesion | null = null;
  private temporizadorAviso = 0;
  private turno = 0;

  get usuario(): UsuarioSesion {
    if (!this.sesion) throw new Error('No hay sesión abierta.');
    return this.sesion;
  }

  async iniciar(): Promise<void> {
    this.api.alPerderSesion = () => this.mostrarLogin('La sesión expiró. Inicie sesión de nuevo.');
    $('#login-form').addEventListener('submit', (ev) => { ev.preventDefault(); void this.entrar(ev.target as HTMLFormElement); });
    $('#logout').addEventListener('click', () => { this.api.guardarToken(null); this.carrito = []; location.hash = ''; this.mostrarLogin(); });
    window.addEventListener('hashchange', () => void this.dibujar());

    if (this.api.tieneSesion) {
      try {
        return this.abrirSesion(await this.api.get<UsuarioSesion>('/auth/sesion'));
      } catch { /* token vencido: se pide de nuevo el inicio de sesión */ }
    }
    this.mostrarLogin();
  }

  // ---------- Entorno de las vistas ----------

  puede(vista: string): boolean {
    return !!this.sesion && this.sesion.vistas.includes(vista);
  }

  aviso(mensaje: string, tipo: 'ok' | 'error' = 'ok'): void {
    const t = $('#toast');
    t.textContent = mensaje;
    t.className = `toast show ${tipo}`;
    clearTimeout(this.temporizadorAviso);
    this.temporizadorAviso = window.setTimeout(() => { t.className = 'toast'; }, 3200);
  }

  abrirModal(html: string, alAbrir?: (dialogo: HTMLDialogElement) => void): void {
    $('#modal-body').innerHTML = html;
    const dialogo = $<HTMLDialogElement>('#modal');
    if (!dialogo.open) dialogo.showModal();
    $$('[data-close]', dialogo).forEach((b) => b.addEventListener('click', () => this.cerrarModal()));
    alAbrir?.(dialogo);
  }

  cerrarModal(): void {
    const dialogo = $<HTMLDialogElement>('#modal');
    if (dialogo.open) dialogo.close();
  }

  navegar(ruta: string): void {
    if (location.hash === ruta) void this.dibujar();
    else location.hash = ruta;
  }

  refrescar(): void {
    void this.dibujar();
  }

  // ---------- Sesión y navegación ----------

  private async entrar(form: HTMLFormElement): Promise<void> {
    const d = datosFormulario(form);
    try {
      const r = await this.api.post<{ token: string; usuario: UsuarioSesion }>('/auth/login', { usuario: d.usuario, contrasena: d.contrasena });
      this.api.guardarToken(r.token);
      this.abrirSesion(r.usuario);
    } catch (e) {
      $('#login-error').textContent = (e as Error).message;
    }
  }

  private mostrarLogin(mensaje = ''): void {
    this.sesion = null;
    this.cerrarModal();
    $('#app').hidden = true;
    $('#login').hidden = false;
    $<HTMLFormElement>('#login-form').reset();
    $('#login-error').textContent = mensaje;
    setTimeout(() => $<HTMLInputElement>('#login-form [name=usuario]').focus(), 0);
  }

  private abrirSesion(u: UsuarioSesion): void {
    this.sesion = u;
    $('#login').hidden = true;
    $('#app').hidden = false;
    $('#who-name').textContent = u.nombre;
    $('#who-role').textContent = u.rolNombre;
    if (!location.hash || !this.puede(this.ruta().vista)) location.hash = u.rol === 'cajero' ? '#/pos' : '#/inicio';
    void this.dibujar();
  }

  private ruta(): { vista: string; parametros: URLSearchParams } {
    const [camino, consulta] = location.hash.replace(/^#\/?/, '').split('?');
    return { vista: camino || 'inicio', parametros: new URLSearchParams(consulta ?? '') };
  }

  /** Menú lateral según el rol, fecha y contador de alertas. */
  private async actualizarMarco(vista: string): Promise<void> {
    const bajo = this.puede('alertas') ? (await this.api.get<Alertas>('/alertas')).bajoMinimo.length : 0;
    const pildora = $('#alert-pill');
    pildora.hidden = bajo === 0;
    pildora.textContent = bajo + (bajo === 1 ? ' producto bajo mínimo' : ' productos bajo mínimo');
    $('#nav').innerHTML = Object.keys(VISTAS).filter((v) => this.puede(v)).map((v) => {
      const titulo = new VISTAS[v](this).titulo;
      return `<a href="#/${v}" class="${v === vista ? 'active' : ''}">${esc(titulo)}${v === 'alertas' && bajo ? `<span class="count">${bajo}</span>` : ''}</a>`;
    }).join('');
    const hoy = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#today').textContent = hoy.charAt(0).toUpperCase() + hoy.slice(1);
  }

  private async dibujar(): Promise<void> {
    if (!this.sesion) return;
    const { vista, parametros } = this.ruta();
    if (!VISTAS[vista] || !this.puede(vista)) {
      location.hash = '#/inicio';
      return;
    }
    const turno = ++this.turno;
    const pantalla = new VISTAS[vista](this);
    $('#view-title').textContent = pantalla.titulo;
    document.title = `${pantalla.titulo} · StockFácil`;
    // Contenedor nuevo para que los eventos de la vista anterior no se acumulen.
    const anterior = $('#view');
    const contenedor = anterior.cloneNode(false) as HTMLElement;
    anterior.replaceWith(contenedor);
    try {
      await Promise.all([this.actualizarMarco(vista), pantalla.mostrar(contenedor, parametros)]);
    } catch (e) {
      if (turno === this.turno && this.sesion) {
        contenedor.innerHTML = `<section class="card"><p class="empty">${esc((e as Error).message)}</p></section>`;
      }
    }
  }
}

void new Aplicacion().iniciar();
