import { Tablero } from '../tipos.js';
import { diaLegible, dinero, esc, fechaHora, pct } from '../utilidades.js';
import { Vista } from './vista.js';

/** Tablero de inicio: indicadores, ventas de 14 días, alertas y últimos movimientos. */
export class VistaInicio extends Vista {
  readonly titulo = 'Inicio';

  async mostrar(el: HTMLElement): Promise<void> {
    const t = await this.api.get<Tablero>('/tablero');
    const max = Math.max(1, ...t.serie.map((s) => s.total));
    const bajo = t.bajoMinimo;
    const local = t.agotadosEnLocal;

    el.innerHTML = `
      <div class="kpis">
        <div class="kpi"><span>Ventas del día (${diaLegible(t.dia)})</span><strong>${dinero(t.ventasDia.ventas)}</strong><small>${t.ventasDia.comprobantes} comprobantes</small></div>
        <div class="kpi"><span>Ventas del mes</span><strong>${dinero(t.ventasMes.ventas)}</strong><small>Margen ${pct(t.ventasMes.margenPorcentaje)}</small></div>
        <div class="kpi"><span>Inventario valorizado</span><strong>${dinero(t.inventarioValorizado)}</strong><small>${t.referenciasActivas} referencias activas</small></div>
        <div class="kpi ${bajo.length ? 'kpi-warn' : ''}"><span>Bajo stock mínimo</span><strong>${bajo.length}</strong><small>${local.length} agotados en local con existencias en bodega</small></div>
      </div>
      <div class="grid-2">
        <section class="card">
          <h2>Ventas de los últimos 14 días</h2>
          <div class="bars">${t.serie.map((s) => `<div class="bar" title="${s.dia}: ${dinero(s.total)}"><i style="height:${Math.round((s.total / max) * 100)}%"></i><span>${s.dia.slice(8)}</span></div>`).join('')}</div>
        </section>
        <section class="card">
          <h2>Requieren atención</h2>
          ${bajo.length || local.length ? `<ul class="plain">
            ${bajo.slice(0, 5).map((p) => `<li><span class="badge ${p.total ? 'warn' : 'danger'}">${p.total} / mín. ${p.stockMinimo}</span> ${esc(p.nombre)}</li>`).join('')}
            ${local.slice(0, 4).map((p) => `<li><span class="badge info">Bodega ${p.existencias.bodega}</span> ${esc(p.nombre)} <small>agotado en el local · ${esc(p.ubicacion)}</small></li>`).join('')}
          </ul>` : '<p class="empty">Todo el inventario está por encima del mínimo.</p>'}
          ${this.entorno.puede('alertas') ? '<a class="link" href="#/alertas">Ver todas las alertas</a>' : ''}
        </section>
      </div>
      <section class="card">
        <h2>Últimos movimientos</h2>
        <table class="table">
          <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th>Ubicación</th><th class="num">Cantidad</th><th>Referencia</th></tr></thead>
          <tbody>${t.recientes.map((m) => `<tr><td>${fechaHora(m.fecha)}</td><td>${esc(m.productoNombre)}</td><td>${esc(m.tipoNombre)}</td><td>${esc(m.ubicacionNombre)}</td><td class="num ${m.cantidad < 0 ? 'neg' : 'pos'}">${m.cantidad > 0 ? '+' : ''}${m.cantidad}</td><td>${esc(m.referencia)}</td></tr>`).join('')}</tbody>
        </table>
      </section>`;
  }
}
