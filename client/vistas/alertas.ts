import { Alertas } from '../tipos.js';
import { esc } from '../utilidades.js';
import { Vista } from './vista.js';

/** Alertas de stock mínimo con pedido sugerido y agotados en el local (HU-09). */
export class VistaAlertas extends Vista {
  readonly titulo = 'Alertas de stock';

  async mostrar(el: HTMLElement): Promise<void> {
    const { bajoMinimo, agotadosEnLocal } = await this.api.get<Alertas>('/alertas');
    const puedeMover = this.entorno.puede('movimientos');
    el.innerHTML = `
      <section class="card"><h2>Productos en o por debajo del stock mínimo</h2>
        <table class="table"><thead><tr><th>Producto</th><th class="num">Local</th><th class="num">Bodega</th><th class="num">Total</th><th class="num">Mínimo</th><th class="num">Pedido sugerido</th><th>Proveedor</th><th></th></tr></thead>
        <tbody>${bajoMinimo.map((p) => `<tr><td>${esc(p.nombre)}<br><small>${esc(p.codigo)}</small></td><td class="num">${p.existencias.local}</td><td class="num">${p.existencias.bodega}</td><td class="num"><strong>${p.total}</strong></td><td class="num">${p.stockMinimo}</td><td class="num">${p.pedidoSugerido} ${esc(p.unidad.toLowerCase())}</td><td>${esc(p.proveedorNombre)}</td>
          <td>${puedeMover ? `<a class="btn sm" href="#/movimientos?tab=compra&p=${esc(p.id)}">Registrar compra</a>` : ''}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">No hay productos bajo el mínimo.</td></tr>'}</tbody></table>
        <p class="hint">El pedido sugerido lleva el producto al doble de su stock mínimo.</p>
      </section>
      <section class="card"><h2>Agotados en el local con existencias en bodega</h2>
        <table class="table"><thead><tr><th>Producto</th><th>Ubicación en bodega</th><th class="num">Bodega</th><th></th></tr></thead>
        <tbody>${agotadosEnLocal.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${esc(p.ubicacion)}</td><td class="num">${p.existencias.bodega}</td><td>${puedeMover ? `<a class="btn sm" href="#/movimientos?tab=traslado&p=${esc(p.id)}">Trasladar al local</a>` : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Ningún producto en esta situación.</td></tr>'}</tbody></table>
      </section>`;
  }
}
