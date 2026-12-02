import { Movimiento, Producto, Proveedor, UBICACIONES } from '../tipos.js';
import { $, datosFormulario, dinero, esc, fechaHora, numeroOpcional, opcionesProductos } from '../utilidades.js';
import { Vista } from './vista.js';

type Pestana = 'compra' | 'traslado' | 'ajuste' | 'devolucion';

const PESTANAS: Record<Pestana, string> = {
  compra: 'Entrada por compra', traslado: 'Traslado', ajuste: 'Ajuste por conteo', devolucion: 'Devolución',
};

/** Movimientos de inventario: compras, traslados, ajustes y devoluciones (HU-04 a HU-06). */
export class VistaMovimientos extends Vista {
  readonly titulo = 'Movimientos de inventario';

  async mostrar(el: HTMLElement, params: URLSearchParams): Promise<void> {
    const pestana = (params.get('tab') as Pestana) in PESTANAS ? (params.get('tab') as Pestana) : 'compra';
    const pre = params.get('p') ?? '';
    const [productos, proveedores, recientes] = await Promise.all([
      this.api.get<Producto[]>('/productos', { soloActivos: true }),
      this.api.get<Proveedor[]>('/proveedores'),
      this.api.get<Movimiento[]>('/movimientos/recientes', { limite: 12 }),
    ]);
    const ubic = (sel: string) => Object.entries(UBICACIONES).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v}</option>`).join('');
    const producto = `<label class="span-2">Producto<select name="productoId" required>${opcionesProductos(productos, pre)}</select></label>`;
    const formularios: Record<Pestana, string> = {
      compra: `${producto}
        <label>Proveedor<select name="proveedorId" required><option value="">Seleccione</option>${proveedores.map((s) => `<option value="${esc(s.id)}">${esc(s.nombre)}</option>`).join('')}</select></label>
        <label>N.º de factura del proveedor<input name="referencia" placeholder="FE-3418"></label>
        <label>Cantidad<input name="cantidad" type="number" min="1" required></label>
        <label>Costo unitario (COP)<input name="costoUnitario" type="number" min="0" placeholder="Último costo"></label>
        <label>Ubicación de destino<select name="ubicacion">${ubic('bodega')}</select></label>`,
      traslado: `${producto}
        <label>Desde<select name="desde">${ubic('bodega')}</select></label>
        <label>Hacia<select name="hacia">${ubic('local')}</select></label>
        <label>Cantidad<input name="cantidad" type="number" min="1" required></label>
        <label>Observación<input name="nota"></label>`,
      ajuste: `${producto}
        <label>Ubicación contada<select name="ubicacion">${ubic('local')}</select></label>
        <label>Cantidad contada físicamente<input name="contado" type="number" min="0" required></label>
        <label class="span-2">Motivo<input name="nota" required placeholder="Conteo semanal, producto averiado, etc."></label>`,
      devolucion: `${producto}
        <label>N.º de comprobante de venta<input name="referencia"></label>
        <label>Cantidad devuelta<input name="cantidad" type="number" min="1" required></label>
        <label>Reingresa a<select name="ubicacion">${ubic('local')}</select></label>
        <label>Motivo<input name="nota"></label>`,
    };

    el.innerHTML = `
      <div class="tabs">${(Object.keys(PESTANAS) as Pestana[]).map((k) => `<a href="#/movimientos?tab=${k}${pre ? '&p=' + encodeURIComponent(pre) : ''}" class="${k === pestana ? 'active' : ''}">${PESTANAS[k]}</a>`).join('')}</div>
      <section class="card">
        <form id="mf" class="form-grid">${formularios[pestana]}
          <p class="hint span-2" id="mf-hint"></p>
          <div class="modal-actions span-2"><button class="btn primary">Registrar ${PESTANAS[pestana].toLowerCase()}</button></div>
        </form>
      </section>
      <section class="card"><h2>Movimientos recientes (sin ventas)</h2><table class="table">
        <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th>Ubicación</th><th class="num">Cantidad</th><th>Referencia</th><th>Usuario</th></tr></thead>
        <tbody>${recientes.map((m) => `<tr><td>${fechaHora(m.fecha)}</td><td>${esc(m.productoNombre)}</td><td>${esc(m.tipoNombre)}</td><td>${esc(m.ubicacionNombre)}</td><td class="num ${m.cantidad < 0 ? 'neg' : 'pos'}">${m.cantidad > 0 ? '+' : ''}${m.cantidad}</td><td>${esc(m.referencia)}${m.nota ? ' · ' + esc(m.nota) : ''}</td><td>${esc(m.usuarioNombre)}</td></tr>`).join('')}</tbody>
      </table></section>`;

    const form = $<HTMLFormElement>('#mf', el);
    const seleccion = form.elements.namedItem('productoId') as HTMLSelectElement;
    const pista = () => {
      const p = productos.find((x) => x.id === seleccion.value);
      $('#mf-hint', el).textContent = p
        ? `Existencias actuales: local ${p.existencias.local}, bodega ${p.existencias.bodega} (${p.ubicacion}). Mínimo ${p.stockMinimo}. Último costo ${dinero(p.costo)}.`
        : '';
    };
    seleccion.addEventListener('change', pista);
    pista();

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const d = datosFormulario(form);
      const solicitudes: Record<Pestana, () => Promise<unknown>> = {
        compra: () => this.api.post('/movimientos/compras', {
          productoId: d.productoId, proveedorId: d.proveedorId, referencia: d.referencia, cantidad: Number(d.cantidad),
          costoUnitario: numeroOpcional(d.costoUnitario), ubicacion: d.ubicacion,
        }),
        traslado: () => this.api.post('/movimientos/traslados', {
          productoId: d.productoId, desde: d.desde, hacia: d.hacia, cantidad: Number(d.cantidad), nota: d.nota,
        }),
        ajuste: () => this.api.post('/movimientos/ajustes', {
          productoId: d.productoId, ubicacion: d.ubicacion, contado: Number(d.contado), nota: d.nota,
        }),
        devolucion: () => this.api.post('/movimientos/devoluciones', {
          productoId: d.productoId, referencia: d.referencia, cantidad: Number(d.cantidad), ubicacion: d.ubicacion, nota: d.nota,
        }),
      };
      if (await this.intentar(solicitudes[pestana], `${PESTANAS[pestana]} registrado en el kárdex.`)) this.entorno.refrescar();
    });
  }
}
