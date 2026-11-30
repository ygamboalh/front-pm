# Front PM · Control de encargos y ventas

Frontend en **React + Vite** para la gestión de encargos, compras, productos e impuestos.
Consume la API de **Strapi v5** ubicada en `../pm-backend-strapi`.

## Requisitos

- Node.js 20+ (probado con Node 22)
- Strapi v5 corriendo en `http://localhost:1337`

## Puesta en marcha

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar la URL del backend (ya incluida en .env)
# VITE_API_URL=http://localhost:1337

# 3. Levantar el frontend
npm run dev
# → http://localhost:5173
```

### Backend

```bash
cd ../pm-backend-strapi
npm run develop
```

Crea tu usuario en el panel de Strapi (`http://localhost:1337/admin`) y asígnale el rol
**Authenticated**. En *Settings → Users & Permissions → Roles → Authenticated* habilita los
permisos (`find`, `findOne`, `create`, `update`, `delete`) de los content types que vayas a usar:
`Configuration`, `Encargo`, `Shopping`, `Product` y `Tax`.

> Strapi tiene CORS abierto por defecto (`strapi::cors`), por lo que `http://localhost:5173`
> funciona sin cambios. Si lo restringes, añade ese origen en `config/middlewares.js`.

## Scripts

| Comando           | Descripción                          |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Servidor de desarrollo (5173)        |
| `npm run build`   | Build de producción en `dist/`       |
| `npm run preview` | Sirve el build localmente            |
| `npm run lint`    | ESLint sobre todo el proyecto        |

## Arquitectura

```
src/
  app/                  # router, providers, layouts, navegación
  features/
    auth/               # login, store de sesión, hooks
    dashboard/          # panel inicial y estado de conexión
    encargos/           # Fase 5
    compras/            # Fase 6
    productos/          # Fase 7
    impuestos/          # Fase 8
    configuracion/      # Fase 4
  shared/
    api/                # strapiClient, media, query keys
    components/         # UI base y componentes compartidos
    lib/                # utilidades, constantes, formateadores
```

Convenciones:

- Cada feature expone su propia capa `api.js` y sus `hooks.js` (TanStack Query).
- Los componentes nunca llaman a `axios` directamente.
- `shared/api/strapiClient.js` inyecta el JWT y normaliza errores. Como este Strapi usa `jwtManagement: 'refresh'` (access token de 10 minutos + refresh token en cookie httpOnly), el cliente **renueva la sesión automáticamente** contra `/api/auth/refresh` y reintenta la petición original; solo cierra sesión si el refresh falla.
- Las peticiones usan `withCredentials: true` para enviar la cookie de refresh. El CORS de Strapi debe permitir credenciales (lo hace por defecto).
- Las imágenes se suben a `POST /api/upload` y se asocian al encargo por su `id`.
- En Strapi v5 el `id` numérico de una entrada publicada cambia al editarla. Las compras se muestran con un código estable `CMP-XXXXXX` derivado del `documentId`; las mutaciones siempre usan `documentId`.
- Nota: `Encargo.shoppingId` es un entero en Strapi. Para que la asociación encargo→compra sea estable conviene convertirlo en una relación (documentId) más adelante.
- Los estados del servidor viven en TanStack Query. Zustand solo guarda sesión y estado de UI.
- Los campos y tipos se toman **tal como están definidos en Strapi** (Strapi es la fuente de verdad).

## Tema visual

La app usa un **tema oscuro fijo** con tokens semánticos definidos en `tailwind.config.js`:

| Token | Uso |
| --- | --- |
| `canvas` / `canvas-deep` | Fondo de la app y barra lateral |
| `surface` / `surface-raised` / `surface-hover` | Tarjetas, inputs y estados hover |
| `line` | Bordes y divisores |
| `ink` / `ink-soft` / `ink-muted` / `ink-faint` | Jerarquía de texto |
| `brand` | Navegación y acciones principales (azul) |
| `price` | Precios e importes (ámbar) |
| `gain` | Ganancias y positivos (esmeralda) |
| `percent` | Porcentajes y totales (violeta) |
| `danger` | Errores, no pagado y acciones destructivas (rosa) |

Reglas de resalte:

- Los **precios** usan `text-price`, las **ganancias** `text-gain` y los **porcentajes** `text-percent`, siempre con `tabular-nums`.
- El color se aplica a la cifra, no a toda la tarjeta; el contenedor recibe como mucho un borde o halo del mismo tono.
- Los KPIs usan el componente `Metric` (`shared/components/ui/Metric.jsx`) y los tonos centralizados en `shared/lib/metricTones.js`.
- Los estados nunca dependen solo del color: mantienen texto y forma en los badges.

Para añadir más adelante un tema claro bastaría con mover estos valores a variables CSS y alternarlas, sin tocar los componentes.

## Layout del panel

- **Sidebar** fijo con el logo actual, grupos de navegación, estado activo en azul suave y, al pie, los datos del usuario logueado (nombre, email y botón de cerrar sesión).
- **Topbar** con breadcrumb (`Grupo > Página`), título de la página, buscador de páginas con atajo `⌘K`/`Ctrl+K` y menú de notificaciones con encargos pendientes y compra abierta.
- En el Dashboard el título saluda al usuario: “Bienvenido, {nombre}”.
- **Dashboard**: tarjetas KPI (ventas del mes, ganancia real, productos en tienda y encargos pendientes), gráfico de ventas en **SVG propio** con períodos 7D/1M/3M, resumen de caja, acciones rápidas, últimas ventas, top categorías, encargos pendientes y compra abierta.
- Las tablas usan cabeceras compactas en mayúsculas y filas con hover sutil; las tarjetas son `rounded-2xl` con borde y sombra suave.
- Los títulos de página viven en la topbar; `PageHeader` solo muestra el grupo, la descripción y las acciones para evitar duplicados.

## Reglas de compras

- **Abrir compra** pide solo fecha y medio de envío. `usdPrice` y `poundPrice` se copian de Configuración y el resto de totales empieza en cero.
- Al **cerrar la compra** se calculan desde sus encargos:
  - Gasto de compra: `Σ (shopPrice × usdPrice × 1.12)`
  - Gasto de envío: `Σ (weight × poundPrice × usdPrice)` usando el `poundPrice` de cada encargo
  - Peso total y número de encargos: sumas directas
  - Total gastado: gasto de compra + gasto de envío
- En el cierre se especifican manualmente **Dinero entregado** y **Total gastado (USD)**; la ganancia es `dinero entregado − total gastado`.
- La columna **Encargos** usa el conteo en vivo de encargos de cada compra.
- Los encargos se asocian a su compra mediante la relación **`shopping`** (muchos encargos → una compra). Al crear o editar un encargo se envía el `documentId` de la compra; el detalle de compras y el cierre consultan los encargos por esa relación.
- Se conserva `shoppingId` como referencia numérica histórica y para los conteos del listado; los encargos existentes se enlazaron a su compra mediante `shoppingId`.
- En Strapi v5 el `id` publicado cambia al guardar una compra; al editar, cerrar o reabrir se **reasignan automáticamente** los encargos al nuevo id para que el detalle siga mostrándolos.

## Reglas de encargos

- Al crear un encargo nace en estado **Pendiente**.
- Al editarlo, el estado de entrega solo puede avanzar un paso:
  - `Pendiente → Comprado`
  - `Comprado → Recibido`
  - `Recibido → Entregado`
  - `Entregado` queda bloqueado (solo lectura).
- El formulario de edición muestra un selector **Estado de entrega** limitado a la transición permitida según el estado guardado.
- Al pasar a **Entregado** se registra la fecha real de entrega (`deliveredAt`) con la fecha y hora del momento; si ya estaba entregado se conserva la fecha original.
- La acción rápida **“Marcar entregado”** del detalle solo aparece cuando el encargo está en `Recibido`, para respetar la cadena de estados.

## Reglas de productos

- Los importes en pesos se muestran con el prefijo `$` (se sustituyó el sufijo `cup`).
- **Catálogo** se divide en tres vistas:
  - **Tienda**: solo productos en estado `Recibido`, sin botón de creación; el informe de ventas vive en la cabecera. La tabla incluye ubicación, precio, USD actual, coste, ganancia, llegada y peso.
  - **Comprados**: solo productos en estado `Comprado`, con el botón **Nuevo producto**. Las acciones permiten ver el detalle, editar o eliminar (sin venta ni entrega a gestor).
    - Columnas: fecha de compra, precio de tienda, precio, precio USD, coste, ganancia planificada (con su %), peso y envío.
    - Sin filtro de ubicación; solo búsqueda y categoría.
  - **Vendidos**: solo productos en estado `Vendido`; la acción de gestionar venta se muestra en ámbar (advertencia) y abre el detalle, que permite **reintegrar el producto a la tienda**.
    - Columnas: estado, precio vendido, coste total, ganancia real y fecha de venta.
    - El filtro de ubicación se sustituye por un **selector de fecha** que filtra las ventas por día (`soldDate`).
    - La cabecera no muestra los contadores de inventario.
- El formulario permite hasta **3 imágenes** por producto.
- Las tablas de **Tienda**, **Comprados** y **Encargos** usan el layout ampliado y columnas compactas. En Encargos se añaden **Precio tienda ($)** y **Peso**, con los importes destacados y los datos secundarios en tono atenuado.
- Las categorías se leen del modelo **Type** de Strapi, ordenadas por `typeId`, en formularios, filtros y tienda online.
- Si un producto conserva una categoría antigua que no existe en Type, se mantiene como opción al editar para poder cambiarla; en filtros y tienda se añade al final.
- Coste total: `shopPrice × usdPrice × 1.12 + weight × poundPrice × usdPrice`.
- Ganancia: `sellPrice − totalCost`.
- Porcentaje de ganancia: `ganancia ÷ coste total × 100`.
- El select de porcentaje (25, 30, 35 o 45 %) sugiere automáticamente el precio de venta: `coste total × (1 + porcentaje ÷ 100)`.
- La acción “Entregar a gestor” actualiza `sellPrice`, `takenByVendor` y `dateTakenByVendor`, y recalcula `gainPlanned = sellPrice − totalCost`; el resto del producto no se modifica.
- En el mismo modal, cuando el producto está en manos de un gestor aparece **Devolución del gestor**: permite indicar la fecha de devolución (`dateReturnedFromVendor`) y un nuevo precio de venta. Al devolverlo, el producto vuelve a `takenByVendor = En stock`, se limpia `dateTakenByVendor` y se recalcula `gainPlanned` con el precio indicado; el resto del producto no cambia.
- La ubicación del producto se muestra como **En stock** (`takenByVendor` vacío, “En stock” o “No asignado”) o **En gestor** con el nombre del gestor.
- Los indicadores de **Ventas de hoy** y **Ventas del mes** suman productos con `deliveredStatus = Vendido` por rango de `soldDate`, mostrando cantidad, `soldPrice`, `gainReal` y el porcentaje de ganancia sobre el coste.
- Al marcar un producto como vendido se registran `soldDate`, `soldPrice = sellPrice` y `gainReal = sellPrice − totalCost`.
- El modal de detalle funciona como punto de venta: permite indicar el **Precio del producto** final y vende con `soldPrice = precio indicado` y `gainReal = precio − totalCost`.
- En el modal de venta, el porcentaje y la ganancia se calculan igual que en la columna **USD actual**: con el coste recalculado usando el USD de Configuración y el precio de la libra del producto, y como ganancia sobre ese coste. El coste registrado del producto se sigue mostrando como referencia.
- Al vender, `gainReal` se guarda usando ese **coste actual** (USD de Configuración y precio de la libra del producto).
- Al vender se crea automáticamente un **ingreso en Caja** por el precio final, con motivo `Venta-<categoría>-<descripción>` y saldo actualizado (`resto`).
- Reintegrar a la tienda un producto vendido lo devuelve a `deliveredStatus = Recibido` y `takenByVendor = En stock`, con `soldPrice` y `gainReal` en `0`, como si no se hubiera vendido.
- En el formulario de producto, si el estado es **Comprado**, aparece el toggle **“¿Ya llegó a tus manos?”**; al activarlo se guarda como **Recibido** y se registra la **fecha de llegada** (`arrivedAt`), editable desde el mismo formulario.
- La columna **USD actual** recalcula el coste con el `usdPrice` vigente de Configuración y el `gainPercent` del producto: `coste = shopPrice × USD × 1.12 + peso × poundPrice × USD` y `precio = coste × (1 + gainPercent ÷ 100)`.
- Los tres valores se muestran en vivo en el formulario. Estado inicial `Comprado`, vendedor `En stock`, precio vendido y ganancia real en `0`, y fecha de venta igual a la fecha de compra.
- Al crear un producto se puede indicar una **Cantidad** (1-50): se sube la imagen una sola vez y se crean N fichas idénticas, cada una con su propio ciclo de recibido, gestor, venta y Caja. El campo solo aparece en el alta; la edición sigue siendo por unidad.
- Cada producto tiene `discountAplicable` (0, 5, 8 o 10 %) para futuros descuentos y se elige en el formulario de alta/edición. El campo booleano `isInDiscount` solo se puede activar al editar; al crear un producto siempre se guarda en `false`.
- En el modal de venta se puede indicar el **teléfono del cliente**; se guarda en `soldToClient` y se muestra en el detalle del producto vendido.
- En la edición de un producto **Comprado** aparece el campo **Reservado para**, que guarda el teléfono del cliente en `preAsignedTo` como reserva del artículo.
- El menú **Catálogo → Encargar** gestiona la lista de productos que los clientes pueden pedir desde la tienda online. La vista administrativa usa una **tabla** con imagen, producto, categoría, tienda, precios, peso, entrega, estado y acciones.
- En **Nuevo encargar** la tienda se elige de una lista (Temu, Shein, AliExpress, Amazon, eBay, Walmart u Otro) y la categoría de otra lista (Ropa, Tecnología, Belleza, Herramientas, Hogar, Calzado, Teléfonos móviles, Juguetes, Salud, Electrodomésticos, Moda infantil, Joyería).
- En **Nuevo encargar** se pega el enlace de una tienda y **Analizar enlace** intenta leer título, descripción, tienda, precio y moneda mediante `GET /api/link-preview` (Open Graph, Twitter Cards y JSON-LD). Si la tienda bloquea la lectura, como suele pasar con Shein, los datos se completan a mano y la imagen se sube desde el equipo.
- En **Configuración** el campo **Impuesto de tarjeta (%)** guarda `cardTax`, el porcentaje que se suma al precio de tienda al calcular un encargo.
- El **precio sugerido** de un encargo se calcula como `(precio tienda + cardTax) × USD + peso × libra × USD`, usando `usdPrice`, `poundPrice` y `cardTax` de Configuración. Se puede sobrescribir.
- Los encargos publicados aparecen en la pestaña **Encargar** de la tienda online, antes de Perfil. Cada tarjeta muestra toda la información disponible sin abrir el enlace: imagen, nombre, categoría, tienda, descripción completa, precio de tienda, precio final, peso, envío, tiempo de entrega, fecha, código y URL.
- Cada tarjeta permite pedir por WhatsApp con el producto, precio, código y enlace ya escritos, o abrir la tienda original.
- Se pueden ocultar temporalmente con **Visible en la tienda** sin borrarlos.
- Por seguridad, el lector de enlaces solo acepta URL públicas `http`/`https`, bloquea direcciones privadas/localhost y limita redirecciones y tamaño de descarga.

## Categoría Conjunto
- Los productos con categoría **Conjunto** se listan, crean, editan, asignan a gestor, venden y devuelven como cualquier otro producto.
- Quedan **fuera de todos los cálculos agregados**: no aparecen en Informes, ni en los resúmenes de ventas (hoy/mes), ni en los porcentajes de ganancia.
- Al vender un Conjunto **no se crea el ingreso en Caja** ni se modifica ningún saldo: solo se actualizan los campos propios del producto (`deliveredStatus`, `soldDate`, `soldPrice`, `gainReal`).
- Tampoco se muestran en la tienda online pública.

## Reglas de informes
- **Informes** vive en la sección **General** del menú (`/informes`) y agrupa cuatro reportes:
  - **Resumen general**: precios de Configuración, compras, gasto total, envíos, peso, encargos (total, pendientes y entregados) y ganancias reales.
  - **Estado del negocio**: productos en stock y en gestor, mercancía comprada, vendidos, ganancia virtual (precio de venta − coste del stock y compras) y ganancia real, además de libras de compras y de encargos pendientes.
- **Ventas del mes por categoría**: artículos vendidos en el mes actual, coste, importe recuperado, ganancia real y porcentaje de ganancia.
  - Las categorías se construyen desde el modelo **Type** (orden `typeId`), complementadas con categorías antiguas presentes en productos. Las categorías sin datos aparecen con valores en cero.
  - Los productos de categoría **Conjunto** no se incluyen en ningún cálculo ni fila del informe.
  - **Inventario comprado por categoría**: mercancía en estado `Comprado`, inversión, ganancia planificada, porcentaje de ganancia y porcentaje sobre la inversión total.
- Los informes se calculan en el frontend a partir de `products`, `shoppings`, `encargos` y la configuración vigente, paginando todas las entradas.

## Tienda online

- Ruta pública `/tienda-online`, **fuera** del layout protegido: sin barra lateral ni login.
- El enlace **Tienda online** en **General** abre la tienda en una pestaña nueva.
- Endpoint público `GET /api/storefront` que devuelve solo datos seguros: número de WhatsApp y productos con descripción, categoría, precio, imagen y estado.
- Secciones:
  - **Disponibles ahora**: productos `Recibido`/`Disponible` con `takenByVendor = En stock`.
  - **Próximamente**: productos `Comprado`, marcados como “A la venta pronto”.
  - Se excluyen vendidos, no disponibles y asignados a gestor.
- El precio de la tienda se calcula con el coste actual (USD de Configuración y `gainPercent` del producto) y se redondea al millar más cercano (ej. 14.300 → 14.000, 14.750 → 15.000). Si no se puede calcular, usa `sellPrice`.
- Tarjetas con imagen, categoría, precio y botón **Comprar** que abre `wa.me` con el producto y precio en el mensaje. La tarjeta completa (imagen, título y “Ver detalles”) abre la página de detalle del producto.
- Página de detalle `/tienda-online/producto/:id` con imagen grande, estado, precio en pesos/Zelle/transferencia, descripción, especificaciones, entrega con precios de mensajería local/local alejada/fuera del municipio, formas de pago, pasos de compra, productos relacionados y barra fija de compra por WhatsApp.
- La ficha incluye especificaciones de referencia (tallas, material, suela, garantía, procedencia, etc.) que todavía no se guardan en Strapi; se muestran como sugerencia editable y se aclara que se confirman por WhatsApp.
- El botón **Atrás** regresa a la pestaña y posición de scroll donde estaba el cliente; las pestañas se reflejan en la URL (`?tab=available`, `?tab=coming`).
- Página de registro `/tienda-online/registro`, accesible desde el botón **Registrarme** de Inicio. Formulario con nombre, correo (puede no ser real, solo se usa para autenticarse), contraseña y confirmación, teléfono, código de referido opcional y foto de perfil opcional.
- El registro usa `POST /api/clients/register` (público), asigna el rol **Client** y crea el usuario con: `clientCategory = Registrado`, `clientTotalPurchases = 0`, `registerDate` actual, `referalCode` del formulario (opcional), `firstDiscount = 3`, descuentos bronce/plata/oro en 0 y `earnedPoints = 0`.
- Al registrarse se genera un `givenReferalCode` único con formato `PMN-XXXXXXXXXXXX` (12 caracteres entre A-Z y 2-9) que se muestra al cliente al terminar.
- La foto de perfil se sube a la carpeta **profile** de la Media Library y se guarda en `userPicture`; si no se elige foto, el registro continúa sin ella.
- El nombre visible se guarda en el nuevo campo `clientName` del usuario.
- El registro inicia sesión automáticamente: el header de la tienda muestra **Hola, {primer nombre}** seguido de la foto de perfil. El nombre completo se guarda en `clientName`; el saludo usa solo la primera palabra (ej. “Alfredo”). Si no hay `clientName`, se intenta derivar del `username` sin el sufijo aleatorio y, si no es posible, muestra **“Cliente”**. Con una sesión activa se ocultan la franja “Regístrate para obtener beneficios” y el botón **Registrarme** del final de Inicio.
- Sin sesión, el header muestra **Iniciar sesión** en lugar de “Bienvenido”; el enlace lleva al login y, al entrar, regresa a la pestaña Perfil.
- Al pulsar el saludo/foto se abre un menú con **Perfil** (abre la pestaña Perfil) y **Cerrar sesión** (revoca la sesión en Strapi, limpia la sesión local y vuelve a **Inicio** en la parte superior).
- La pestaña **Perfil** muestra primero un formulario editable con nombre (`clientName`), correo, teléfono y foto (`userPicture`), y debajo los datos de la cuenta en solo lectura: usuario, categoría, estado, fecha de registro, compras, puntos, descuentos de bienvenida/bronce/plata/oro, código de referido propio y código usado al registrarse.
- Los cambios del perfil se guardan con `PUT /api/clients/me`; si se sube una foto nueva, se guarda en la carpeta **profile** y se elimina la anterior.
- El rol **Client** tiene permiso para consultar su propio usuario (`/api/users/me`), necesario para mantener la sesión y cargar la foto.
- Login público `/login` rediseñado con el tema claro móvil de la tienda: enfocado en clientes, con acceso, enlace a registro y referencias a compras, encargos y mensajería, sin detalles técnicos del panel. Tras iniciar sesión, el rol **Authenticated** va a la pestaña **Administrar** y cualquier otro rol va a **Inicio** de la tienda. El panel administrativo sigue accesible directamente para el personal.
- El login valida el correo y permite mostrar/ocultar la contraseña. Si ya hay sesión iniciada, redirige según el rol: **Authenticated** a Administrar y el resto a Inicio.
- Bajo el precio en cup se muestra el equivalente en **Zelle**: `cup ÷ (usdPrice − 10)`, redondeado siempre por exceso y con formato `24 zelle`. Si `usdPrice ≤ 10` no se muestra.
- El número de WhatsApp se toma de `contactPhone` en Configuración; si está vacío, los enlaces de compra quedan desactivados.
- Incluye buscador, filtros por categoría y “Ver más” de 12 en 12.
- Se puede ordenar el listado por **precio ascendente** (“Precio: menor a mayor”); cada sección (disponibles y próximos) se ordena por separado y se vuelve a paginar desde el inicio.
- Las unidades idénticas (misma categoría, descripción, precio, imagen y video) se **agrupan en una sola tarjeta** con el distintivo `xN` y los contadores de la tienda suman unidades, no tarjetas.
- Cada tarjeta muestra el porcentaje aceptado por **pago con transferencia** (`transferPercent` de Configuración), junto al precio en Zelle.
- La tienda pública usa un **tema claro propio** (paleta `store-*` en Tailwind) manteniendo el mismo diseño y estructura. El respaldo del tema oscuro anterior está en `backups/tienda-online-dark-2026-11-28/`.
- La vista es **mobile-first tipo app** (columna centrada `max-w-md`) con navegación inferior fija de cuatro pestañas, más **Administrar** cuando el usuario tiene rol **Authenticated**:
  - **Inicio** (por defecto): hero amarillo con entrega y formas de pago, carrusel de categorías, recomendados, pasos de compra y WhatsApp.
  - **Explora por categoría** en Inicio usa un carrusel de círculos con las imágenes de la carpeta **resources** de Strapi, emparejadas por el nombre del archivo (`zapato-hombre`, `powerbank`, `maquina-pelar`, etc.). Si ninguna imagen encaja con la categoría, usa la foto del primer producto disponible/comprado y, si tampoco existe, el icono de la categoría.
  - **Disponible**: buscador, orden, chips de categorías y cuadrícula de productos disponibles.
  - **Próximamente**: productos comprados que aún no han llegado.
  - **Perfil**: vista “Perfil de usuario” preparada para conectar la cuenta del cliente.
  - **Administrar**: panel móvil solo para rol **Authenticated**. Muestra ventas de hoy, ganancia del mes, productos en tienda y encargos pendientes, con accesos a **Vender** y **Configuración**.
- **Vender** desde el móvil: lista los productos en tienda, permite buscar, elegir uno, ajustar el precio, indicar el teléfono del cliente y confirmar la venta; registra la venta y el ingreso en Caja con las mismas reglas del panel.
- **Configuración móvil**: edita precios, porcentajes, costos de mensajería y WhatsApp con el tema claro de la tienda.
- Encargos, compras, caja, catálogo, clientes e informes siguen gestionándose desde el panel de escritorio mediante el enlace **Abrir panel completo**.
- El rol se consulta en `GET /api/clients/me`, que devuelve el usuario seguro junto con `role`. Así el login y las rutas protegidas distinguen clientes de personal aunque compartan campos de cliente.
- El antiguo menú flotante de categorías se sustituyó por chips horizontales dentro de Disponible.
- Las tarjetas se adaptan a dos columnas con botón de compra a ancho completo.
- El selector de categorías se construye desde el modelo **Type** (orden `typeId`), excluye **Conjunto** y añade al final las categorías antiguas que todavía tengan productos.

## Clientes

- **Clientes** vive en la sección **Catálogo** del menú (`/clientes`), dentro del layout protegido.
- La página carga los **usuarios registrados en Strapi** mediante `GET /api/clients` (endpoint autenticado que devuelve solo datos seguros: nombre, correo, teléfono, categoría, compras, puntos, referido, estado y fecha de registro). Nunca expone contraseñas ni tokens.
- Los contactos importados desde Android se guardan aparte, solo en `localStorage` del navegador (`pm-clientes-preview-v1`), mientras se define su modelo en la base de datos.
- La tabla combina usuarios de la base de datos y contactos importados, y muestra cliente, teléfono (con cantidad de teléfonos adicionales), correo, dirección, notas, cumpleaños y origen; incluye buscador, paginación de 12, eliminación de contactos importados y opción de vaciar solo los importados.
- Estructura de cada contacto importado: `name`, `organization`, `phones`, `email`, `emails`, `address`, `addresses`, `notes`, `birthday`, `origin` (`android`), `createdAt`.
- **Importar contactos** acepta archivos `.vcf` exportados desde Android (vCard 2.1/3.0/4.0), con texto plano UTF-8 o `QUOTED-PRINTABLE`. Lee `FN`, `N`, `ORG`, `TEL`, `EMAIL`, `ADR`, `NOTE` y `BDAY`.
- Los contactos se deduplican por teléfono o correo contra los usuarios de la base de datos y contra los ya importados; al importar se informa cuántos se añadieron y cuántos duplicados se omitieron.

## Reglas de caja

- **Caja** vive en **Operaciones** del menú (`/caja`) y replica el movimiento de efectivo de la app anterior.
- Cada movimiento es un **ingreso** (`ganancia`) o un **gasto** (`gasto`) con su motivo; el `resto` guarda el saldo resultante acumulado y `movementDate` conserva la fecha real del movimiento.
- Los motivos de ingreso son Venta, Encargo, Fondo y Otros ingresos; los de gasto, Compra USD, Pago de ganancia, Aduana, Devolución, Casa, Ajustes y Otros gastos.
- La cabecera muestra el efectivo disponible (último `resto`), ganancias y gastos acumulados y el número de movimientos.
- Se puede buscar por motivo, filtrar por tipo, paginar, eliminar un movimiento concreto y limpiar todo el registro.
- Al eliminar un movimiento se recalculan los saldos (`resto`) de los movimientos posteriores para mantener la coherencia.
- Requiere el content type `cash` en Strapi (`api::cash.cash`) con los campos `gasto`, `ganancia`, `resto`, `motivoGasto`, `motivoGanancia` y `movementDate`. El backend concede automáticamente los permisos al rol autenticado desde `src/index.js`.

## Migración desde la app anterior

- Script: `pm-backend-strapi/scripts/migrate-old-data.js` (`--dry-run` para ver el reporte sin escribir).
- Lee la SQLite antigua (`prisma/bd.db`) y escribe por la API de Strapi.
- Reemplaza productos, compras, encargos, configuración, impuestos y caja; no toca clientes, login, usuarios ni roles.
- Productos `Eliminado` se excluyen; `gainPercent` se fija en 35; estados y categorías se traducen al catálogo nuevo (incluye Audífonos).
- Las imágenes se suben a la Media Library en las carpetas `products`, `encargos` y `tax`, reutilizando cada archivo único.
- Los encargos se vinculan a las compras mediante el nuevo `id` numérico y la relación `shopping` (`documentId`), y la caja conserva su fecha original en `movementDate`.
- Antes de migrar se crea una copia de seguridad en `pm-backend-strapi/backups/`.

## Estado actual

- ✅ **Fase 0** — Vite + React (JS), Tailwind, ESLint, aliases `@/`, estructura por features.
- ✅ **Fase 1** — Cliente Strapi, interceptor JWT, manejo de errores, helper de medios, query keys.
- ✅ **Fase 2** — Login con users-permissions, rutas protegidas, layout responsive, logout, dashboard de verificación.
- ✅ **Fase 3** — Design system: `Table`, `Modal`, `ConfirmDialog`, `Select`, `Textarea`, `Pagination`, `EmptyState`, `ErrorState`, `Skeleton`, `PageHeader` y `useDisclosure`.
- ✅ **Fase 4** — Configuración real (crear/editar precios y porcentajes) y dashboard con datos en vivo: precios, contadores, compra abierta y encargos pendientes.
- ✅ **Fase 5** — Encargos: listado con búsqueda y filtros, paginación, detalle, alta/edición con imagen, eliminación y acción rápida “Marcar entregado”.
- ✅ **Fase 6** — Compras: listado con filtro abiertas/cerradas, apertura (una sola activa), edición de totales, detalle con encargos asociados, cierre/reapertura y borrado.
- ✅ **Fase 7** — Productos: inventario con búsqueda y filtros, galería de imágenes múltiple, alta/edición, detalle, “Marcar vendido” y borrado.
- ✅ **Fase 8** — Impuestos: listado con búsqueda, alta/edición con comprobante obligatorio, detalle y borrado.

La ruta `/dev/ui` permite ver una previsualización del design system (solo en desarrollo).

## Estado del plan

Todas las fases funcionales del frontend están implementadas y verificadas contra Strapi. Las mejoras pendientes de backend (Clientes, Referencias, Usuarios y relación estable Encargo→Shopping) se irán integrando cuando existan en Strapi.

Pendiente de backend (fuera del alcance actual): Clientes, Referencias y gestión de Usuarios.
