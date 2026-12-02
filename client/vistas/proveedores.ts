import { Proveedor } from '../tipos.js';
import { $, datosFormulario, esc } from '../utilidades.js';
import { Vista } from './vista.js';

/** Proveedores (HU-03). */
export class VistaProveedores extends Vista {
  readonly titulo = 'Proveedores';

  async mostrar(el: HTMLElement): Promise<void> {
    const lista = await this.api.get<Proveedor[]>('/proveedores');
    el.innerHTML = `
      <div class="toolbar"><span class="muted">${lista.length} proveedores registrados</span><span class="spacer"></span><button class="btn primary" id="new-sup">Nuevo proveedor</button></div>
      <section class="card"><table class="table">
        <thead><tr><th>NIT</th><th>Razón social</th><th>Contacto</th><th>Teléfono</th><th>Correo</th><th class="num">Productos</th><th></th></tr></thead>
        <tbody>${lista.map((s) => `<tr><td>${esc(s.nit)}</td><td>${esc(s.nombre)}</td><td>${esc(s.contacto)}</td><td>${esc(s.telefono)}</td><td>${esc(s.correo)}</td><td class="num">${s.cantidadProductos}</td><td><button class="btn sm ghost" data-edit="${esc(s.id)}">Editar</button></td></tr>`).join('')}</tbody>
      </table></section>`;
    $('#new-sup', el).addEventListener('click', () => this.formulario());
    el.addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-edit]');
      const s = b && lista.find((x) => x.id === b.dataset.edit);
      if (s) this.formulario(s);
    });
  }

  private formulario(s?: Proveedor): void {
    this.entorno.abrirModal(`<div class="modal-head"><h2>${s ? 'Editar proveedor' : 'Nuevo proveedor'}</h2><button class="icon-btn" data-close aria-label="Cerrar">×</button></div>
      <form id="sf" class="form-grid">
        <label>NIT<input name="nit" value="${esc(s?.nit)}" required></label>
        <label>Razón social<input name="nombre" value="${esc(s?.nombre)}" required></label>
        <label>Contacto<input name="contacto" value="${esc(s?.contacto)}"></label>
        <label>Teléfono<input name="telefono" value="${esc(s?.telefono)}"></label>
        <label class="span-2">Correo<input name="correo" type="email" value="${esc(s?.correo)}"></label>
        <div class="modal-actions span-2"><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn primary">Guardar</button></div>
      </form>`, () => {
      const form = $<HTMLFormElement>('#sf');
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const d = datosFormulario(form);
        const ok = await this.intentar(() => (s ? this.api.put(`/proveedores/${s.id}`, d) : this.api.post('/proveedores', d)), 'Proveedor guardado.');
        if (ok) { this.entorno.cerrarModal(); this.entorno.refrescar(); }
      });
    });
  }
}
