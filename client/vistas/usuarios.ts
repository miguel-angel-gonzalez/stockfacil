import { Rol, ROLES, UsuarioSesion } from '../tipos.js';
import { $, datosFormulario, esc } from '../utilidades.js';
import { Vista } from './vista.js';

/** Administración de usuarios y restablecimiento de los datos de demostración. */
export class VistaUsuarios extends Vista {
  readonly titulo = 'Usuarios';

  async mostrar(el: HTMLElement): Promise<void> {
    const lista = await this.api.get<UsuarioSesion[]>('/usuarios');
    el.innerHTML = `
      <div class="toolbar"><span class="muted">Los permisos dependen del rol: el cajero vende y consulta, el bodeguero administra el inventario y el administrador accede a todo.</span><span class="spacer"></span><button class="btn primary" id="new-user">Nuevo usuario</button></div>
      <section class="card"><table class="table">
        <thead><tr><th>Usuario</th><th>Nombre</th><th>Rol</th><th>Estado</th><th></th></tr></thead>
        <tbody>${lista.map((u) => `<tr><td><code>${esc(u.usuario)}</code></td><td>${esc(u.nombre)}</td><td>${esc(u.rolNombre)}</td><td>${u.activo ? '<span class="badge ok">Activo</span>' : '<span class="badge muted">Inactivo</span>'}</td><td><button class="btn sm ghost" data-edit="${esc(u.id)}">Editar</button></td></tr>`).join('')}</tbody>
      </table></section>
      <section class="card danger-zone"><h2>Datos de demostración</h2><p>Restablece el catálogo, los proveedores, las ventas y los movimientos de ejemplo. Se pierden los cambios guardados en el servidor.</p><button class="btn danger" id="reset">Restablecer datos</button></section>`;

    $('#new-user', el).addEventListener('click', () => this.formulario());
    el.addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-edit]');
      const u = b && lista.find((x) => x.id === b.dataset.edit);
      if (u) this.formulario(u);
    });
    $('#reset', el).addEventListener('click', async () => {
      if (!confirm('¿Restablecer todos los datos de demostración?')) return;
      this.entorno.carrito = [];
      if (await this.intentar(() => this.api.post('/sistema/restablecer'), 'Datos restablecidos.')) this.entorno.refrescar();
    });
  }

  private formulario(u?: UsuarioSesion): void {
    const rol: Rol = u?.rol ?? 'cajero';
    this.entorno.abrirModal(`<div class="modal-head"><h2>${u ? 'Editar usuario' : 'Nuevo usuario'}</h2><button class="icon-btn" data-close aria-label="Cerrar">×</button></div>
      <form id="uf" class="form-grid">
        <label>Usuario<input name="usuario" value="${esc(u?.usuario)}" required></label>
        <label>Nombre completo<input name="nombre" value="${esc(u?.nombre)}" required></label>
        <label>Rol<select name="rol">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${k === rol ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>${u ? 'Nueva contraseña (opcional)' : 'Contraseña'}<input name="contrasena" type="password" ${u ? '' : 'required minlength="6"'}></label>
        ${u ? `<label class="check span-2"><input type="checkbox" name="activo" ${u.activo ? 'checked' : ''}> Usuario activo</label>` : ''}
        <div class="modal-actions span-2"><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn primary">Guardar</button></div>
      </form>`, () => {
      const form = $<HTMLFormElement>('#uf');
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const d = datosFormulario(form);
        const cuerpo = {
          usuario: d.usuario, nombre: d.nombre, rol: d.rol, contrasena: d.contrasena || undefined,
          ...(u ? { activo: (form.elements.namedItem('activo') as HTMLInputElement).checked } : {}),
        };
        const ok = await this.intentar(() => (u ? this.api.put(`/usuarios/${u.id}`, cuerpo) : this.api.post('/usuarios', cuerpo)), 'Usuario guardado.');
        if (ok) { this.entorno.cerrarModal(); this.entorno.refrescar(); }
      });
    });
  }
}
