import { ErrorApi } from '../api.js';
import { MEDIOS_PAGO, Producto, Venta } from '../tipos.js';
import { $, datosFormulario, dinero, esc, numeroOpcional } from '../utilidades.js';
import { mostrarComprobante } from './comprobante.js';
import { Vista } from './vista.js';

/**
 * Punto de venta (HU-08). El lector de código de barras funciona como teclado y
 * envía Enter; también se puede buscar por nombre. La API valida existencias y
 * registra la venta completa o nada.
 */
export class VistaPuntoDeVenta extends Vista {
  readonly titulo = 'Punto de venta';
  private entrada!: HTMLInputElement;
  private sugerencias!: HTMLElement;
  private pago!: HTMLFormElement;

  async mostrar(el: HTMLElement): Promise<void> {
    el.innerHTML = `
      <div class="pos-layout">
        <section class="card">
          <form id="scan" class="scan" autocomplete="off">
            <input name="q" id="scan-input" placeholder="Escanee el código de barras o escriba el nombre del producto" aria-label="Buscar producto">
            <button class="btn primary" type="submit">Agregar</button>
          </form>
          <div id="suggest" class="suggest"></div>
          <table class="table cart">
            <thead><tr><th>Producto</th><th class="num">Disp. local</th><th class="num">Precio</th><th class="num">Cant.</th><th class="num">Subtotal</th><th></th></tr></thead>
            <tbody id="cart-body"></tbody>
          </table>
        </section>
        <section class="card checkout">
          <h2>Cobro</h2>
          <div class="total-box"><span>Total</span><strong id="cart-total">$ 0</strong><small id="cart-items">0 artículos</small></div>
          <form id="pay">
            <label>Cliente<input name="cliente" placeholder="Consumidor final"></label>
            <label>Medio de pago<select name="medioPago">${Object.entries(MEDIOS_PAGO).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
            <label id="received-wrap">Efectivo recibido<input name="recibido" type="number" min="0" step="50" inputmode="numeric"></label>
            <p class="change" id="change"></p>
            <button class="btn primary block lg" type="submit">Registrar venta</button>
            <button class="btn ghost block" type="button" id="clear-cart">Vaciar</button>
          </form>
        </section>
      </div>`;

    this.entrada = $<HTMLInputElement>('#scan-input', el);
    this.sugerencias = $('#suggest', el);
    this.pago = $<HTMLFormElement>('#pay', el);

    $('#scan', el).addEventListener('submit', (ev) => { ev.preventDefault(); void this.buscar(); });
    this.entrada.addEventListener('input', () => void this.sugerir());
    this.sugerencias.addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-p]');
      const p = b && this.ultimasSugerencias.find((x) => x.id === b.dataset.p);
      if (p) this.agregar(p);
    });
    const cuerpo = $('#cart-body', el);
    cuerpo.addEventListener('change', (ev) => {
      const input = ev.target as HTMLInputElement;
      if (input.matches('.qty')) {
        this.entorno.carrito[Number(input.dataset.i)].cantidad = Math.max(1, parseInt(input.value, 10) || 1);
        this.dibujarCarrito();
      }
    });
    cuerpo.addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-del]');
      if (b) { this.entorno.carrito.splice(Number(b.dataset.del), 1); this.dibujarCarrito(); }
    });
    this.pago.addEventListener('input', () => this.dibujarCarrito());
    $('#clear-cart', el).addEventListener('click', () => { this.entorno.carrito = []; this.dibujarCarrito(); this.entrada.focus(); });
    this.pago.addEventListener('submit', (ev) => { ev.preventDefault(); void this.cobrar(); });

    this.dibujarCarrito();
    this.entrada.focus();
  }

  private ultimasSugerencias: Producto[] = [];

  /** Enter del lector: primero coincidencia exacta por código; si no, búsqueda por nombre. */
  private async buscar(): Promise<void> {
    const q = this.entrada.value.trim();
    if (!q) return;
    try {
      return this.agregar(await this.api.get<Producto>(`/productos/codigo/${encodeURIComponent(q)}`));
    } catch (e) {
      if (!(e instanceof ErrorApi) || e.estado !== 404) return this.entorno.aviso((e as Error).message, 'error');
    }
    const encontrados = await this.api.get<Producto[]>('/productos', { q, soloActivos: true });
    if (encontrados.length === 1) return this.agregar(encontrados[0]);
    if (!encontrados.length) this.entorno.aviso(`No se encontró ningún producto con "${q}".`, 'error');
  }

  private async sugerir(): Promise<void> {
    const q = this.entrada.value.trim();
    if (q.length < 2 || /^\d{6,}$/.test(q)) { this.sugerencias.innerHTML = ''; return; }
    const encontrados = (await this.api.get<Producto[]>('/productos', { q, soloActivos: true })).slice(0, 6);
    if (this.entrada.value.trim() !== q) return; // el usuario siguió escribiendo
    this.ultimasSugerencias = encontrados;
    this.sugerencias.innerHTML = encontrados.map((p) => `<button type="button" data-p="${esc(p.id)}"><span>${esc(p.nombre)}</span><small>Local ${p.existencias.local} · Bodega ${p.existencias.bodega} · ${dinero(p.precio)}</small></button>`).join('');
  }

  private agregar(p: Producto): void {
    const linea = this.entorno.carrito.find((l) => l.producto.id === p.id);
    if (linea) { linea.cantidad += 1; linea.producto = p; } else this.entorno.carrito.push({ producto: p, cantidad: 1 });
    this.entrada.value = '';
    this.sugerencias.innerHTML = '';
    this.dibujarCarrito();
    this.entrada.focus();
  }

  private dibujarCarrito(): void {
    const carrito = this.entorno.carrito;
    const cuerpo = $('#cart-body');
    cuerpo.innerHTML = carrito.length ? carrito.map(({ producto: p, cantidad }, i) => {
      const falta = cantidad > p.existencias.local;
      return `<tr class="${falta ? 'row-warn' : ''}">
        <td><strong>${esc(p.nombre)}</strong><br><small>${esc(p.codigoBarras)}${falta && p.existencias.bodega ? ` · hay ${p.existencias.bodega} en ${esc(p.ubicacion)}` : ''}</small></td>
        <td class="num">${p.existencias.local}</td><td class="num">${dinero(p.precio)}</td>
        <td class="num"><input class="qty" type="number" min="1" value="${cantidad}" data-i="${i}" aria-label="Cantidad"></td>
        <td class="num">${dinero(p.precio * cantidad)}</td>
        <td><button class="icon-btn" data-del="${i}" title="Quitar" aria-label="Quitar">×</button></td></tr>`;
    }).join('') : '<tr><td colspan="6" class="empty">Escanee un producto para comenzar la venta.</td></tr>';

    const total = carrito.reduce((s, l) => s + l.producto.precio * l.cantidad, 0);
    const unidades = carrito.reduce((s, l) => s + l.cantidad, 0);
    $('#cart-total').textContent = dinero(total);
    $('#cart-items').textContent = unidades + (unidades === 1 ? ' artículo' : ' artículos');
    const d = datosFormulario(this.pago);
    const recibido = Number(d.recibido || 0);
    const efectivo = d.medioPago === 'efectivo';
    $('#received-wrap').hidden = !efectivo;
    $('#change').textContent = efectivo && recibido
      ? (recibido >= total ? 'Cambio: ' + dinero(recibido - total) : 'Falta: ' + dinero(total - recibido))
      : '';
  }

  private async cobrar(): Promise<void> {
    const d = datosFormulario(this.pago);
    const venta = await this.intentar(() => this.api.post<Venta>('/ventas', {
      lineas: this.entorno.carrito.map((l) => ({ productoId: l.producto.id, cantidad: l.cantidad })),
      medioPago: d.medioPago,
      recibido: d.medioPago === 'efectivo' ? numeroOpcional(d.recibido) : undefined,
      cliente: d.cliente,
    }), (v) => `Venta registrada. Comprobante N.º ${v.numero}.`);
    if (!venta) return;
    this.entorno.carrito = [];
    this.pago.reset();
    this.dibujarCarrito();
    mostrarComprobante(this.entorno, venta);
  }
}
