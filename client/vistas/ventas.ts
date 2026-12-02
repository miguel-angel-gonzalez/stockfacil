import { Venta } from '../tipos.js';
import { $, datosFormulario, dinero, esc, fechaHora } from '../utilidades.js';
import { mostrarComprobante } from './comprobante.js';
import { Vista } from './vista.js';

/** Consulta de ventas por periodo con acceso al comprobante. */
export class VistaVentas extends Vista {
  readonly titulo = 'Ventas';

  async mostrar(el: HTMLElement, params: URLSearchParams): Promise<void> {
    const r = await this.api.get<{ desde: string; hasta: string; total: number; ventas: Venta[] }>('/ventas', {
      desde: params.get('desde') ?? undefined, hasta: params.get('hasta') ?? undefined,
    });
    el.innerHTML = `
      <form class="toolbar" id="range"><label>Desde<input type="date" name="desde" value="${r.desde}"></label><label>Hasta<input type="date" name="hasta" value="${r.hasta}"></label><button class="btn">Filtrar</button>
      <span class="spacer"></span><span class="muted">${r.ventas.length} ventas · ${dinero(r.total)}</span></form>
      <section class="card"><table class="table">
        <thead><tr><th>N.º</th><th>Fecha</th><th>Cliente</th><th class="num">Artículos</th><th>Pago</th><th>Cajero</th><th class="num">Total</th><th></th></tr></thead>
        <tbody>${r.ventas.map((v) => `<tr><td>${v.numero}</td><td>${fechaHora(v.fecha)}</td><td>${esc(v.cliente)}</td><td class="num">${v.articulos}</td><td>${esc(v.medioPagoNombre)}</td><td>${esc(v.usuarioNombre)}</td><td class="num">${dinero(v.total)}</td><td><button class="btn sm ghost" data-sale="${esc(v.id)}">Comprobante</button></td></tr>`).join('') || '<tr><td colspan="8" class="empty">No hay ventas en el periodo.</td></tr>'}</tbody>
      </table></section>`;
    $('#range', el).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = datosFormulario(ev.target as HTMLFormElement);
      this.entorno.navegar(`#/ventas?desde=${d.desde}&hasta=${d.hasta}`);
    });
    el.addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-sale]');
      const venta = b && r.ventas.find((v) => v.id === b.dataset.sale);
      if (venta) mostrarComprobante(this.entorno, venta);
    });
  }
}
