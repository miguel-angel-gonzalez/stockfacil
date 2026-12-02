import { Venta } from '../tipos.js';
import { $, dinero, esc, fechaLarga } from '../utilidades.js';
import { Entorno } from './vista.js';

/** Comprobante interno de venta en formato de impresora térmica de 80 mm. */
export function comprobanteHtml(v: Venta): string {
  return `<div class="receipt">
    <h3>Ferretería El Constructor S.A.S.</h3>
    <p>NIT 900.456.781-3<br>Cra. 70 # 74-21, Las Ferias, Bogotá<br>Tel. 601 251 4477</p>
    <p class="r-title">Comprobante de venta N.º ${v.numero}</p>
    <p>${fechaLarga(v.fecha)}<br>Cliente: ${esc(v.cliente)}<br>Atendió: ${esc(v.usuarioNombre)}</p>
    <table>${v.lineas.map((l) => `<tr><td colspan="2">${esc(l.nombre)}</td></tr><tr><td>${l.cantidad} x ${dinero(l.precio)}</td><td class="num">${dinero(l.cantidad * l.precio)}</td></tr>`).join('')}</table>
    <table class="r-total"><tr><td>TOTAL</td><td class="num">${dinero(v.total)}</td></tr>
    <tr><td>${esc(v.medioPagoNombre)}</td><td class="num">${dinero(v.recibido)}</td></tr>
    ${v.medioPago === 'efectivo' ? `<tr><td>Cambio</td><td class="num">${dinero(v.cambio)}</td></tr>` : ''}</table>
    <p class="r-foot">Documento interno de control, no es factura electrónica.<br>Gracias por su compra.</p>
  </div>`;
}

export function mostrarComprobante(entorno: Entorno, v: Venta): void {
  entorno.abrirModal(`<div class="modal-head"><h2>Comprobante N.º ${v.numero}</h2><button class="icon-btn" data-close aria-label="Cerrar">×</button></div>
    ${comprobanteHtml(v)}
    <div class="modal-actions"><button class="btn ghost" data-close>Cerrar</button><button class="btn primary" id="print-receipt">Imprimir</button></div>`, () => {
    $('#print-receipt').addEventListener('click', () => {
      $('#print-area').innerHTML = comprobanteHtml(v);
      document.body.classList.add('print-receipt');
      window.print();
      document.body.classList.remove('print-receipt');
    });
  });
}
