import { MEDIOS_PAGO, MedioPago, Reporte } from '../tipos.js';
import { $, $$, datosFormulario, dinero, entero, esc, pct } from '../utilidades.js';
import { Vista } from './vista.js';

/** Reportes del periodo: ventas, margen, ticket, rotación, categorías y existencias (HU-10). */
export class VistaReportes extends Vista {
  readonly titulo = 'Reportes';

  async mostrar(el: HTMLElement, params: URLSearchParams): Promise<void> {
    const r = await this.api.get<Reporte>('/reportes', { desde: params.get('desde') ?? undefined, hasta: params.get('hasta') ?? undefined });
    const s = r.resumen;
    const pagos = (Object.entries(s.porMedioPago) as [MedioPago, number][])
      .map(([k, v]) => `${MEDIOS_PAGO[k]} ${pct(v / (s.ventas || 1))}`).join(' · ');

    el.innerHTML = `
      <form class="toolbar no-print" id="rf"><label>Desde<input type="date" name="desde" value="${r.desde}"></label><label>Hasta<input type="date" name="hasta" value="${r.hasta}"></label><button class="btn">Generar</button>
        <span class="spacer"></span><button class="btn ghost" type="button" data-x="rotacion">Rotación (CSV)</button><button class="btn ghost" type="button" data-x="existencias">Existencias (CSV)</button><button class="btn primary" type="button" id="print">Imprimir o guardar PDF</button></form>
      <p class="print-only">Ferretería El Constructor S.A.S. · Reporte de ventas del ${r.desde} al ${r.hasta}</p>
      <div class="kpis">
        <div class="kpi"><span>Ventas</span><strong>${dinero(s.ventas)}</strong><small>${s.comprobantes} comprobantes</small></div>
        <div class="kpi"><span>Costo de lo vendido</span><strong>${dinero(s.costo)}</strong></div>
        <div class="kpi"><span>Margen bruto</span><strong>${dinero(s.margen)}</strong><small>${pct(s.margenPorcentaje)}</small></div>
        <div class="kpi"><span>Ticket promedio</span><strong>${dinero(s.ticketPromedio)}</strong><small>${pagos}</small></div>
      </div>
      <div class="grid-2">
        <section class="card"><h2>Productos de mayor rotación</h2><table class="table">
          <thead><tr><th>Producto</th><th class="num">Unidades</th><th class="num">Ventas</th><th class="num">Margen</th></tr></thead>
          <tbody>${r.rotacion.slice(0, 10).map((x) => `<tr><td>${esc(x.nombre)}</td><td class="num">${entero(x.unidades)}</td><td class="num">${dinero(x.ventas)}</td><td class="num">${pct((x.ventas - x.costo) / (x.ventas || 1))}</td></tr>`).join('')}</tbody></table>
          ${r.sinVentas.length ? `<p class="hint">Sin ventas en el periodo: ${r.sinVentas.map(esc).join(', ')}.</p>` : ''}
        </section>
        <section class="card"><h2>Margen por categoría</h2><table class="table">
          <thead><tr><th>Categoría</th><th class="num">Ventas</th><th class="num">Margen</th><th class="num">%</th></tr></thead>
          <tbody>${r.margenPorCategoria.map((c) => `<tr><td>${esc(c.categoria)}</td><td class="num">${dinero(c.ventas)}</td><td class="num">${dinero(c.margen)}</td><td class="num">${pct(c.margenPorcentaje)}</td></tr>`).join('')}</tbody></table>
        </section>
      </div>
      <section class="card"><h2>Existencias valorizadas al costo · total ${dinero(r.existencias.total)}</h2><table class="table">
        <thead><tr><th>Código</th><th>Producto</th><th>Categoría</th><th class="num">Local</th><th class="num">Bodega</th><th class="num">Costo</th><th class="num">Valor</th></tr></thead>
        <tbody>${r.existencias.filas.slice().sort((a, b) => b.valor - a.valor).map((x) => `<tr><td><code>${esc(x.codigo)}</code></td><td>${esc(x.nombre)}</td><td>${esc(x.categoria)}</td><td class="num">${x.local}</td><td class="num">${x.bodega}</td><td class="num">${dinero(x.costo)}</td><td class="num">${dinero(x.valor)}</td></tr>`).join('')}</tbody></table>
      </section>`;

    $('#rf', el).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = datosFormulario(ev.target as HTMLFormElement);
      this.entorno.navegar(`#/reportes?desde=${d.desde}&hasta=${d.hasta}`);
    });
    $('#print', el).addEventListener('click', () => window.print());
    $$('[data-x]', el).forEach((b) => b.addEventListener('click', () => {
      const ruta = b.dataset.x === 'rotacion'
        ? `/reportes/rotacion.csv?desde=${r.desde}&hasta=${r.hasta}`
        : '/reportes/existencias.csv';
      void this.intentar(() => this.api.descargar(ruta));
    }));
  }
}
