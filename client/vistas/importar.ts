import { $, esc } from '../utilidades.js';
import { Vista } from './vista.js';

const COLUMNAS = 'codigo, codigo_barras, nombre, categoria, unidad, costo, precio, stock_minimo, ubicacion, existencia_local, existencia_bodega';

/** Migración desde Excel: carga masiva de productos con un archivo CSV (HU-11). */
export class VistaImportar extends Vista {
  readonly titulo = 'Migración desde Excel';

  async mostrar(el: HTMLElement): Promise<void> {
    el.innerHTML = `
      <section class="card">
        <h2>Cargar productos desde un archivo CSV</h2>
        <p>Guarde la hoja de Excel del inventario como «CSV (delimitado por comas)» o «CSV UTF-8» con las columnas de la plantilla. Cada fila crea un producto con su saldo inicial en el kárdex. Las filas con errores se informan y no detienen la carga.</p>
        <div class="toolbar"><button class="btn ghost" id="tpl">Descargar plantilla</button><input type="file" id="file" accept=".csv,text/csv"><button class="btn primary" id="run">Importar</button></div>
        <p class="hint">Columnas: ${COLUMNAS}.</p>
        <div id="result"></div>
      </section>`;

    $('#tpl', el).addEventListener('click', () => void this.intentar(() => this.api.descargar('/importacion/plantilla')));
    $('#run', el).addEventListener('click', async () => {
      const archivo = $<HTMLInputElement>('#file', el).files?.[0];
      if (!archivo) return this.entorno.aviso('Seleccione un archivo CSV.', 'error');
      const contenido = await archivo.text();
      const r = await this.intentar(
        () => this.api.post<{ creados: number; errores: string[] }>('/importacion/productos', { contenido }),
        (x) => `Importación terminada: ${x.creados} productos.`,
      );
      if (!r) return;
      $('#result', el).innerHTML = `<p><strong>${r.creados}</strong> productos creados${r.errores.length ? ` y <strong>${r.errores.length}</strong> filas con errores:` : '.'}</p>${r.errores.length ? `<ul class="errors">${r.errores.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}`;
    });
  }
}
