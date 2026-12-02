import { Rol } from '../../dominio/constantes';

/**
 * Datos de demostración de la Ferretería El Constructor S.A.S. Son los mismos del
 * prototipo de la Actividad 4, para que las cifras de los reportes coincidan.
 */

export const USUARIOS_DEMO: { usuario: string; nombre: string; rol: Rol; contrasena: string }[] = [
  { usuario: 'hrincon', nombre: 'Hernando Rincón', rol: 'admin', contrasena: 'admin123' },
  { usuario: 'jpulido', nombre: 'Jairo Pulido', rol: 'bodeguero', contrasena: 'bodega123' },
  { usuario: 'lcastro', nombre: 'Luz Marina Castro', rol: 'cajero', contrasena: 'caja123' },
];

export const PROVEEDORES_DEMO = [
  { nit: '860.512.330-4', nombre: 'Distribuidora Tornillos y Fijaciones S.A.S.', contacto: 'Óscar Medina', telefono: '601 412 8890', correo: 'ventas@tornifix.com.co' },
  { nit: '900.218.775-1', nombre: 'Eléctricos del Norte Ltda.', contacto: 'Paola Ríos', telefono: '601 745 2210', correo: 'pedidos@electronorte.co' },
  { nit: '830.044.219-8', nombre: 'Pinturas Andinas S.A.', contacto: 'Felipe Ardila', telefono: '601 288 1034', correo: 'comercial@pinturasandinas.co' },
  { nit: '901.377.642-0', nombre: 'Cementos y Agregados La Sabana S.A.S.', contacto: 'Marcela Gil', telefono: '310 555 7782', correo: 'despachos@lasabana.co' },
];

/** código, código de barras, nombre, categoría, unidad, costo, precio, mínimo, estante, proveedor, local, bodega */
export type FilaProductoDemo = [string, string, string, string, string, number, number, number, string, number, number, number];

export const PRODUCTOS_DEMO: FilaProductoDemo[] = [
  ['TOR-0612', '7702041006120', 'Tornillo drywall 6 x 1" (caja x 100)', 'Tornillería', 'Caja', 5200, 8500, 20, 'Bodega B-02', 0, 18, 14],
  ['TOR-0815', '7702041008155', 'Tornillo drywall 8 x 1-1/2" (caja x 100)', 'Tornillería', 'Caja', 7400, 11900, 15, 'Bodega B-02', 0, 10, 30],
  ['TOR-CHAZ', '7702041000815', 'Chazo plástico 1/4" (bolsa x 50)', 'Tornillería', 'Bolsa', 2300, 4200, 25, 'Local L-01', 0, 30, 60],
  ['TOR-PUN2', '7702041002222', 'Puntilla con cabeza 2" (libra)', 'Tornillería', 'Libra', 3100, 5500, 30, 'Local L-01', 0, 25, 70],
  ['ELE-CAB12', '7707215112006', 'Cable THHN calibre 12 (metro)', 'Material eléctrico', 'Metro', 1850, 3200, 100, 'Bodega B-05', 1, 150, 400],
  ['ELE-TOMA', '7707215000214', 'Toma doble con polo a tierra', 'Material eléctrico', 'Unidad', 4300, 7900, 20, 'Local L-03', 1, 26, 30],
  ['ELE-INTS', '7707215000337', 'Interruptor sencillo', 'Material eléctrico', 'Unidad', 3600, 6500, 20, 'Local L-03', 1, 22, 40],
  ['ELE-LED9', '7707215009108', 'Bombillo LED 9 W luz blanca', 'Material eléctrico', 'Unidad', 3900, 7500, 30, 'Local L-03', 1, 40, 20],
  ['ELE-CINT', '7707215000771', 'Cinta aislante negra 18 m', 'Material eléctrico', 'Unidad', 2100, 4000, 25, 'Local L-03', 1, 4, 0],
  ['PIN-VIN1', '7701340100114', 'Pintura vinilo tipo 1 blanco (galón)', 'Pinturas', 'Galón', 38500, 56900, 8, 'Bodega B-07', 2, 6, 14],
  ['PIN-ESM1', '7701340200227', 'Esmalte sintético negro (cuarto)', 'Pinturas', 'Cuarto', 17200, 26500, 6, 'Bodega B-07', 2, 5, 9],
  ['PIN-BRO3', '7701340300038', 'Brocha de cerda 3"', 'Pinturas', 'Unidad', 5400, 9800, 10, 'Local L-04', 2, 12, 15],
  ['PIN-RODI', '7701340300410', 'Rodillo de felpa 9"', 'Pinturas', 'Unidad', 9800, 16500, 6, 'Local L-04', 2, 7, 6],
  ['PIN-THIN', '7701340400118', 'Thinner corriente (galón)', 'Pinturas', 'Galón', 21500, 32000, 6, 'Bodega B-07', 2, 3, 2],
  ['CON-CEM50', '7703320500502', 'Cemento gris uso general 50 kg', 'Materiales de construcción', 'Bulto', 29800, 36500, 40, 'Bodega B-10', 3, 0, 85],
  ['CON-PEGA', '7703320600123', 'Pegante para cerámica 25 kg', 'Materiales de construcción', 'Bulto', 18900, 27500, 15, 'Bodega B-10', 3, 0, 32],
  ['CON-ESTU', '7703320700241', 'Estuco plástico (galón)', 'Materiales de construcción', 'Galón', 14200, 21900, 10, 'Bodega B-09', 3, 4, 20],
  ['CON-ARE', '7703320800050', 'Arena lavada (bulto 40 kg)', 'Materiales de construcción', 'Bulto', 6200, 9900, 20, 'Bodega B-11', 3, 0, 48],
  ['HER-MART', '7709922100162', 'Martillo de uña 16 oz', 'Herramientas', 'Unidad', 19800, 32900, 4, 'Local L-05', 0, 6, 4],
  ['HER-FLEX', '7709922200169', 'Flexómetro 5 m', 'Herramientas', 'Unidad', 9900, 17500, 6, 'Local L-05', 0, 9, 10],
  ['HER-DEST', '7709922300074', 'Juego de destornilladores x 6', 'Herramientas', 'Juego', 21500, 35900, 3, 'Local L-05', 0, 4, 3],
  ['HER-SEGU', '7709922400019', 'Segueta con marco', 'Herramientas', 'Unidad', 14300, 23900, 3, 'Local L-05', 0, 1, 1],
  ['HER-LLAV', '7709922500122', 'Llave expansiva 10"', 'Herramientas', 'Unidad', 24800, 39900, 3, 'Local L-06', 0, 5, 2],
  ['PLO-TUB12', '7704455100125', 'Tubo PVC presión 1/2" x 6 m', 'Plomería', 'Unidad', 11200, 17900, 15, 'Bodega B-04', 1, 6, 28],
  ['PLO-CODO', '7704455200122', 'Codo PVC presión 1/2"', 'Plomería', 'Unidad', 600, 1200, 50, 'Local L-02', 1, 80, 150],
  ['PLO-SOLD', '7704455300112', 'Soldadura PVC 1/32 galón', 'Plomería', 'Unidad', 9200, 15500, 8, 'Local L-02', 1, 9, 6],
];

/** Peso de cada producto al simular qué se vende (mismo orden de PRODUCTOS_DEMO). */
export const PESOS_VENTA = [9, 6, 6, 6, 5, 4, 4, 5, 3, 3, 2, 3, 2, 2, 7, 3, 3, 3, 1, 2, 1, 1, 1, 3, 6, 2];

/** Semilla del generador pseudoaleatorio. */
export const SEMILLA = 20261011;

/** Fecha de los datos de demostración (la de las capturas del prototipo). */
export const FECHA_DEMO_POR_DEFECTO = '2026-10-11T12:00:00-05:00';
