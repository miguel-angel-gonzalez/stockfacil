# StockFácil

Sistema web de gestión de inventario y ventas para la Ferretería El Constructor S.A.S. (Bogotá).
Corresponde a la entrega final del curso Proyecto de Software (Corporación Universitaria
Iberoamericana): transcribe el prototipo funcional de la Actividad 4 a TypeScript, un lenguaje
orientado a objetos, con un servidor NestJS y un cliente web que conserva el diseño de la interfaz.

Autor: Miguel Ángel González Noreña.

## Requisitos

- Node.js 20 o superior y npm.
- Un navegador actual (Chrome, Edge o Firefox).

No necesita base de datos: los datos se guardan en un archivo JSON (`data/stockfacil.json`).

## Instalación y ejecución

```bash
npm install
npm start
```

`npm start` compila el servidor y el cliente (`npm run build`) e inicia la aplicación en
http://localhost:3000. Para usar otro puerto: `PORT=8080 npm start`.

La primera vez se cargan los datos de demostración: 26 productos, 4 proveedores y tres semanas
de compras, traslados y ventas generados con una semilla fija (los mismos del prototipo, con
fecha base 11 de octubre de 2026). Para volver a ese estado: *Usuarios → Restablecer datos*.

### Usuarios de demostración

| Usuario | Contraseña | Rol | Puede |
|---|---|---|---|
| `hrincon` | `admin123` | Administrador | Todo el sistema |
| `lcastro` | `caja123` | Cajero | Vender, consultar ventas, productos y alertas |
| `jpulido` | `bodega123` | Bodeguero | Productos, movimientos, kárdex, proveedores y alertas |

### Variables de entorno (opcionales)

| Variable | Uso | Valor por defecto |
|---|---|---|
| `PORT` | Puerto HTTP | `3000` |
| `STOCKFACIL_DATOS` | Ruta del archivo de datos | `data/stockfacil.json` |
| `STOCKFACIL_SECRETO` | Clave para firmar los tokens de sesión | Aleatoria en cada inicio |
| `STOCKFACIL_FECHA_DEMO` | Fecha base de los datos de demostración | `2026-10-11T12:00:00-05:00` |

## Funcionalidades

- Inicio de sesión con tres roles; el menú y la API se restringen según los permisos de cada rol.
- Catálogo de productos con código interno, código de barras, categoría, unidad, costo, precio,
  stock mínimo, ubicación en estante y proveedor habitual.
- Existencias separadas por ubicación: local de ventas y bodega.
- Movimientos: entrada por compra, traslado entre bodega y local, ajuste por conteo físico (con
  motivo obligatorio) y devolución de cliente. Todos quedan en el kárdex con fecha, usuario y saldo.
- Kárdex por producto con saldo acumulado y exportación a CSV.
- Punto de venta: lectura de código de barras, búsqueda por nombre, cálculo del cambio y
  comprobante numerado desde el N.º 1043. La venta se registra completa o no se registra; si falta
  mercancía en el local, el sistema indica cuántas unidades hay en bodega y en qué estante.
- Alertas de stock mínimo con pedido sugerido (doble del mínimo) y lista de productos agotados en
  el local que sí tienen existencias en bodega.
- Reportes por periodo: ventas, costo, margen, ticket promedio, rotación, margen por categoría y
  existencias valorizadas; exportación a CSV e impresión o PDF.
- Proveedores y usuarios (siempre queda al menos un administrador activo).
- Migración desde Excel: carga de productos con un archivo CSV y reporte de las filas con error.

## Arquitectura

El código sigue una arquitectura hexagonal (puertos y adaptadores). El dominio no depende de
NestJS ni del almacenamiento; los servicios reciben sus dependencias por inyección.

```
src/
  dominio/            Entidades (Producto, Existencia, Movimiento, Venta, Usuario, Proveedor),
                      errores, validaciones, reportes y puertos (interfaces de repositorios)
  aplicacion/         Casos de uso: usuarios, proveedores, productos, inventario, ventas,
                      alertas, reportes e importación
  infraestructura/    Adaptadores: persistencia JSON con unidad de trabajo (transacciones),
                      contraseñas con scrypt, tokens firmados (HMAC-SHA256) y datos de demostración
  presentacion/       API REST: controladores, DTO con class-validator, guards de autenticación
                      y de roles, filtro de errores y presentadores
  app.module.ts       Módulo raíz de NestJS
  main.ts             Punto de entrada: API en /api y cliente web en la raíz
client/               Cliente web en TypeScript: una clase por pantalla (subclases de Vista)
public/               index.html y css/styles.css del prototipo; js/ es la salida compilada
test/                 Pruebas unitarias, de aceptación y de la API (e2e)
```

Flujo de una petición: el controlador recibe el DTO validado, el guard de autenticación verifica
el token *Bearer* y el guard de roles revisa la matriz de permisos; el servicio ejecuta el caso de
uso dentro de una unidad de trabajo (si algo falla, se descartan todos los cambios) y el filtro de
errores traduce los errores del dominio a HTTP 400, 401, 404 o 409 con el mensaje en español.

## API REST

Todas las rutas llevan el prefijo `/api` y, salvo el inicio de sesión, requieren la cabecera
`Authorization: Bearer <token>`.

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| POST | `/auth/login` | Público | Inicia sesión; devuelve el token y las vistas del rol |
| GET | `/auth/sesion` | Todos | Usuario de la sesión |
| GET | `/tablero` | Todos | Indicadores de inicio (`?dia=AAAA-MM-DD`) |
| GET | `/productos` | Todos | Catálogo (`?q=`, `?categoria=`, `?soloActivos=true`) |
| GET | `/productos/categorias` | Todos | Categorías |
| GET | `/productos/codigo/:codigo` | Administrador, cajero | Lectura de código de barras o código interno |
| GET | `/productos/:id` | Todos | Detalle de un producto |
| POST | `/productos` | Administrador, bodeguero | Crea un producto con su saldo inicial |
| PUT | `/productos/:id` | Administrador, bodeguero | Actualiza un producto |
| GET | `/proveedores` | Administrador, bodeguero | Proveedores |
| POST | `/proveedores` | Administrador, bodeguero | Crea un proveedor |
| PUT | `/proveedores/:id` | Administrador, bodeguero | Actualiza un proveedor |
| POST | `/movimientos/compras` | Administrador, bodeguero | Entrada por compra |
| POST | `/movimientos/traslados` | Administrador, bodeguero | Traslado bodega ↔ local |
| POST | `/movimientos/ajustes` | Administrador, bodeguero | Ajuste por conteo físico |
| POST | `/movimientos/devoluciones` | Administrador, bodeguero | Devolución de cliente |
| GET | `/movimientos/recientes` | Administrador, bodeguero | Últimos movimientos sin ventas (`?limite=`) |
| GET | `/kardex/:productoId` | Administrador, bodeguero | Kárdex con saldo |
| GET | `/kardex/:productoId/csv` | Administrador, bodeguero | Kárdex en CSV |
| POST | `/ventas` | Administrador, cajero | Registra una venta y devuelve el comprobante |
| GET | `/ventas` | Administrador, cajero | Ventas del periodo (`?desde=&hasta=`) |
| GET | `/ventas/:id` | Administrador, cajero | Comprobante |
| GET | `/alertas` | Todos | Bajo mínimo y agotados en el local |
| GET | `/reportes` | Administrador | Reporte del periodo (`?desde=&hasta=`) |
| GET | `/reportes/rotacion.csv` | Administrador | Rotación en CSV |
| GET | `/reportes/existencias.csv` | Administrador | Existencias valorizadas en CSV |
| GET | `/usuarios` | Administrador | Usuarios |
| POST | `/usuarios` | Administrador | Crea un usuario |
| PUT | `/usuarios/:id` | Administrador | Actualiza un usuario |
| GET | `/importacion/plantilla` | Administrador | Plantilla CSV |
| POST | `/importacion/productos` | Administrador | Carga masiva (`{ "contenido": "<texto CSV>" }`) |
| POST | `/sistema/restablecer` | Administrador | Restablece los datos de demostración |

## Pruebas

```bash
npm test              # todas las pruebas
npm run test:unit     # unitarias y de aceptación
npm run test:e2e      # API completa con supertest
```

- `test/aceptacion`: 37 pruebas, una por cada criterio Dado/Cuando/Entonces de las historias de
  usuario HU-01 a HU-11 (el nombre de cada prueba empieza con su identificador, p. ej. `HU-08.3`).
- `test/unit`: núcleo de negocio (equivalente a las 14 pruebas del prototipo), entidades,
  adaptadores y datos de demostración, incluida la verificación de las cifras del documento
  (reporte del 1 al 11 de octubre: COP 5.711.200 en 78 comprobantes, margen 33,5 %).
- `test/e2e`: autenticación, permisos por rol, validación de DTO, códigos HTTP, ventas, kárdex,
  migración CSV y descargas.

## Alcance

El comprobante es un documento interno y no reemplaza la factura electrónica. La persistencia en
archivo JSON es adecuada para un punto de venta; el puerto de repositorios permite reemplazarla
por PostgreSQL sin modificar el dominio ni los casos de uso. En producción se debe publicar detrás
de HTTPS y definir `STOCKFACIL_SECRETO`.
