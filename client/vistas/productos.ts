import { Producto, Proveedor } from '../tipos.js';
import { $, datosFormulario, dinero, esc, etiquetaEstado, numeroOpcional } from '../utilidades.js';
import { Vista } from './vista.js';

/** Catálogo de productos con existencias por ubicación (HU-02). */
export class VistaProductos extends Vista {
  readonly titulo = 'Productos';

  /** El cajero consulta; el administrador y el bodeguero también crean y editan. */
  private get puedeEditar(): boolean {
    return this.entorno.usuario.rol !== 'cajero';
  }

  async mostrar(el: HTMLElement, params: URLSearchParams): Promise<void> {
    const q = params.get('q') ?? '';
    const cat = params.get('cat') ?? '';
    const [lista, categorias] = await Promise.all([
      this.api.get<Producto[]>('/productos', { q, categoria: cat }),
      this.api.get<string[]>('/productos/categorias'),
    ]);
    el.innerHTML = `
      <form class="toolbar" id="filter">
        <input name="q" value="${esc(q)}" placeholder="Buscar por código, nombre o ubicación" class="grow">
        <select name="cat"><option value="">Todas las categorías</option>${categorias.map((c) => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <button class="btn">Buscar</button>
        ${this.puedeEditar ? '<span class="spacer"></span><button class="btn primary" type="button" id="new-product">Nuevo producto</button>' : ''}
      </form>
      <section class="card"><table class="table">
        <thead><tr><th>Código</th><th>Producto</th><th>Categoría</th><th>Ubicación</th><th class="num">Local</th><th class="num">Bodega</th><th class="num">Mín.</th><th class="num">Precio</th><th>Estado</th><th></th></tr></thead>
        <tbody>${lista.map((p) => `<tr>
          <td><code>${esc(p.codigo)}</code></td><td>${esc(p.nombre)}<br><small>${esc(p.codigoBarras)}</small></td><td>${esc(p.categoria)}</td><td>${esc(p.ubicacion)}</td>
          <td class="num">${p.existencias.local}</td><td class="num">${p.existencias.bodega}</td><td class="num">${p.stockMinimo}</td><td class="num">${dinero(p.precio)}</td><td>${etiquetaEstado(p)}</td>
          <td class="actions">${this.puedeEditar ? `<button class="btn sm ghost" data-edit="${esc(p.id)}">Editar</button><a class="btn sm ghost" href="#/kardex?p=${esc(p.id)}">Kárdex</a>` : ''}</td></tr>`).join('') || '<tr><td colspan="10" class="empty">No hay productos que coincidan.</td></tr>'}</tbody>
      </table></section>`;

    $('#filter', el).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = datosFormulario(ev.target as HTMLFormElement);
      this.entorno.navegar(`#/productos?q=${encodeURIComponent(d.q)}&cat=${encodeURIComponent(d.cat)}`);
    });
    if (this.puedeEditar) {
      $('#new-product', el).addEventListener('click', () => void this.formulario(categorias));
      el.addEventListener('click', (ev) => {
        const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-edit]');
        const p = b && lista.find((x) => x.id === b.dataset.edit);
        if (p) void this.formulario(categorias, p);
      });
    }
  }

  private async formulario(categorias: string[], p?: Producto): Promise<void> {
    const proveedores = await this.api.get<Proveedor[]>('/proveedores');
    const nuevo = !p;
    const v = p ?? { codigo: '', codigoBarras: '', nombre: '', categoria: '', unidad: 'Unidad', costo: '', precio: '', stockMinimo: '', ubicacion: '', proveedorId: '', activo: true };
    this.entorno.abrirModal(`<div class="modal-head"><h2>${nuevo ? 'Nuevo producto' : 'Editar producto'}</h2><button class="icon-btn" data-close aria-label="Cerrar">×</button></div>
      <form id="pf" class="form-grid">
        <label>Código interno<input name="codigo" value="${esc(v.codigo)}" required></label>
        <label>Código de barras<input name="codigoBarras" value="${esc(v.codigoBarras)}" required></label>
        <label class="span-2">Nombre<input name="nombre" value="${esc(v.nombre)}" required></label>
        <label>Categoría<input name="categoria" value="${esc(v.categoria)}" list="cats" required><datalist id="cats">${categorias.map((c) => `<option value="${esc(c)}">`).join('')}</datalist></label>
        <label>Unidad<input name="unidad" value="${esc(v.unidad)}" required></label>
        <label>Costo (COP)<input name="costo" type="number" min="0" value="${v.costo}" required></label>
        <label>Precio de venta (COP)<input name="precio" type="number" min="0" value="${v.precio}" required></label>
        <label>Stock mínimo<input name="stockMinimo" type="number" min="0" value="${v.stockMinimo}" required></label>
        <label>Ubicación (estante)<input name="ubicacion" value="${esc(v.ubicacion)}" placeholder="Bodega B-02"></label>
        <label class="span-2">Proveedor habitual<select name="proveedorId"><option value="">Sin proveedor</option>${proveedores.map((s) => `<option value="${esc(s.id)}" ${s.id === v.proveedorId ? 'selected' : ''}>${esc(s.nombre)}</option>`).join('')}</select></label>
        ${nuevo ? '<label>Existencia inicial en local<input name="existenciaInicialLocal" type="number" min="0" value="0"></label><label>Existencia inicial en bodega<input name="existenciaInicialBodega" type="number" min="0" value="0"></label>'
          : `<label class="check span-2"><input type="checkbox" name="activo" ${v.activo ? 'checked' : ''}> Producto activo</label>`}
        <div class="modal-actions span-2"><button class="btn ghost" type="button" data-close>Cancelar</button><button class="btn primary">Guardar</button></div>
      </form>`, () => {
      const form = $<HTMLFormElement>('#pf');
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const d = datosFormulario(form);
        const cuerpo = {
          codigo: d.codigo, codigoBarras: d.codigoBarras, nombre: d.nombre, categoria: d.categoria, unidad: d.unidad,
          costo: Number(d.costo), precio: Number(d.precio), stockMinimo: Number(d.stockMinimo),
          ubicacion: d.ubicacion, proveedorId: d.proveedorId,
          ...(nuevo
            ? { existenciaInicialLocal: numeroOpcional(d.existenciaInicialLocal), existenciaInicialBodega: numeroOpcional(d.existenciaInicialBodega) }
            : { activo: (form.elements.namedItem('activo') as HTMLInputElement).checked }),
        };
        const ok = await this.intentar(() => (nuevo ? this.api.post('/productos', cuerpo) : this.api.put(`/productos/${p!.id}`, cuerpo)), 'Producto guardado.');
        if (ok) { this.entorno.cerrarModal(); this.entorno.refrescar(); }
      });
    });
  }
}
