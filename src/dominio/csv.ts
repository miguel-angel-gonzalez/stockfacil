/**
 * Lectura y escritura de CSV compatibles con Excel en español:
 * detecta el separador (coma o punto y coma), acepta campos entre comillas y
 * pulgadas (") dentro de campos sin comillas, y exporta con BOM y punto y coma.
 */
export class Csv {
  static leer(texto: string): string[][] {
    const src = String(texto).replace(/^﻿/, '');
    const primeraLinea = src.split(/\r?\n/)[0] || '';
    const sep = (primeraLinea.match(/;/g) || []).length > (primeraLinea.match(/,/g) || []).length ? ';' : ',';
    const filas: string[][] = [];
    let fila: string[] = [];
    let campo = '';
    let entreComillas = false;
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (entreComillas) {
        if (ch === '"' && src[i + 1] === '"') { campo += '"'; i++; }
        else if (ch === '"') entreComillas = false;
        else campo += ch;
      } else if (ch === '"' && campo === '') entreComillas = true;
      else if (ch === sep) { fila.push(campo); campo = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && src[i + 1] === '\n') i++;
        fila.push(campo); filas.push(fila); fila = []; campo = '';
      } else campo += ch;
    }
    if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
    return filas.filter((f) => f.some((c) => c.trim() !== ''));
  }

  static escribir(filas: ReadonlyArray<ReadonlyArray<unknown>>): string {
    return '﻿' + filas.map((f) => f.map((c) => {
      const s = String(c ?? '');
      return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(';')).join('\r\n');
  }
}
