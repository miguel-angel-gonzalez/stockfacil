import { Movimiento, Producto } from '../tipos.js';
import { $, datosFormulario, dinero, esc, etiquetaEstado, fechaHora, opcionesProductos } from '../utilidades.js';
import { Vista } from './vista.js';

/** Kárdex por producto con saldo y exportación a Excel (HU-07). */
export class VistaKardex extends Vista {
  readonly titulo = 'Kárdex';

  async mostrar(el: HTMLElement, params: URLSearchParams): Promise<void> {
    const productos = await this.api.get<Producto[]>('/productos', { soloActivos: true });
    const id = params.get('p') || productos[0]?.id;
    const k = id ? await this.api.get<{ producto: Producto; movimientos: Movimiento[] }>(`/kardex/${encodeURIComponent(id)}`) : null;
    const p = k?.producto;

    el.innerHTML = `
      <form class="toolbar" id="kf"><select name="p" class="grow">${opcionesProductos(productos, id)}</select><button class="btn">Consultar</button><span class="spacer"></span><button class="btn ghost" type="button" id="kx">Exportar a Excel (CSV)</button></form>
      ${p ? `<div class="kpis small">
        <div class="kpi"><span>Local</span><strong>${p.existencias.local}</strong></div>
        <div class="kpi"><span>Bodega</span><strong>${p.existencias.bodega}</strong><small>${esc(p.ubicacion)}</small></div>
        <div class="kpi"><span>Total</span><strong>${p.total}</strong><small>Mínimo ${p.stockMinimo} · ${etiquetaEstado(p)}</small></div>
        <div class="kpi"><span>Valor al costo</span><strong>${dinero(p.valorAlCosto)}</strong><small>${dinero(p.costo)} c/u</small></div>
      </div>` : ''}
      <section class="card"><table class="table">
        <thead><tr><th>Fecha</th><th>Movimiento</th><th>Ubicación</th><th class="num">Entrada</th><th class="num">Salida</th><th class="num">Saldo total</th><th>Referencia</th><th>Usuario</th></tr></thead>
        <tbody>${(k?.movimientos ?? []).slice().reverse().map((m) => `<tr><td>${fechaHora(m.fecha)}</td><td>${esc(m.tipoNombre)}</td><td>${esc(m.ubicacionNombre)}</td><td class="num pos">${m.entrada || ''}</td><td class="num neg">${m.salida || ''}</td><td class="num"><strong>${m.saldo}</strong></td><td>${esc(m.referencia)}${m.nota ? ' · ' + esc(m.nota) : ''}</td><td>${esc(m.usuarioNombre)}</td></tr>`).join('')}</tbody>
      </table></section>`;

    $('#kf', el).addEventListener('submit', (ev) => {
      ev.preventDefault();
      this.entorno.navegar('#/kardex?p=' + encodeURIComponent(datosFormulario(ev.target as HTMLFormElement).p));
    });
    $('#kx', el).addEventListener('click', () => {
      if (p) void this.intentar(() => this.api.descargar(`/kardex/${encodeURIComponent(p.id)}/csv`));
    });
  }
}
