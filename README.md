# Productos Financieros – Prueba Técnica Frontend Angular (perfil Senior)

Aplicación Angular para listar, buscar, crear, editar y eliminar productos financieros (F1–F6), maquetada con CSS propio, sin frameworks de estilos ni componentes prefabricados.

## Stack

| | |
|---|---|
| Framework | **Angular 22.3** (componentes OnPush por defecto, **signals**, control flow `@if`/`@for`) |
| Lenguaje | TypeScript 6.0 (`strict` + `strictTemplates`) |
| Formularios | Reactive Forms tipados (`nonNullable`) con validadores síncronos y asíncronos |
| Pruebas | **Vitest** (runner oficial de Angular) + jsdom, cobertura con `@vitest/coverage-v8` |
| Estilos | SCSS propio con variables CSS (design tokens) |

## Cómo ejecutar

```bash
npm ci
npm start              # http://localhost:4200
npm run build          # build de producción en dist/
npm test               # pruebas en modo watch
npm run test:coverage  # pruebas + reporte de cobertura (umbral mínimo 70 %)
```

El reporte HTML de cobertura queda en `coverage/products-crud/index.html`.

### API

- La URL base y el `authorId` están en [`src/environments`](src/environments).
- En desarrollo (`npm start`) las llamadas pasan por el proxy de [`proxy.conf.json`](proxy.conf.json), que evita los problemas de CORS. En producción se usa la URL completa.
- El `authorId` lo agrega automáticamente un interceptor HTTP. Para usar otro, se cambia en los dos archivos de `environments`.

> **Nota:** la URL base del enunciado (`tribu-ti-staffing-desarrollo-…azurefd.net`) no respondía al momento del desarrollo: el DNS resuelve pero la conexión se agota. Para apuntar a otro backend basta con cambiar `apiBaseUrl` y el `target` del proxy.

## Funcionalidades

| | Implementación |
|---|---|
| **F1** Listado | Tabla según D1/D3. Logo circular con iniciales cuando no hay imagen o no carga. Íconos ⓘ en las columnas y scroll horizontal en pantallas angostas |
| **F2** Búsqueda | Filtro por nombre o descripción, sin distinguir mayúsculas ni tildes. Es un `computed`: no hay llamadas extra a la API |
| **F3** Cantidad de registros | Select con 5, 10 y 20, y el texto "N Resultados" |
| **F4** Agregar | Formulario D2 con botones *Agregar* y *Reiniciar*. Validaciones en la tabla de abajo |
| **F5** Editar | Menú contextual ⋮ (D3). El ID queda deshabilitado y aplican las mismas validaciones. *Reiniciar* vuelve a los datos originales |
| **F6** Eliminar | Modal de confirmación (D4) con *Cancelar*/*Confirmar*. El producto se quita de la lista en memoria, sin volver a pedirla |

### Validaciones del formulario

| Campo | Regla |
|---|---|
| ID | Requerido, 3–10 caracteres. **Validador asíncrono** con *debounce* contra `/bp/products/verification?id=` |
| Nombre | Requerido, 5–100 caracteres |
| Descripción | Requerido, 10–200 caracteres |
| Logo | Requerido. Además se valida que sea una URL `http(s)` |
| Fecha Liberación | Requerida, igual o mayor a hoy |
| Fecha Revisión | Se **calcula sola** (liberación + 1 año) y está deshabilitada, como en D2. Un validador de grupo garantiza la regla |

Cada error se muestra bajo su campo y el input se pone en rojo, según el diseño del enunciado. Si la API rechaza los datos (código **206**), el mensaje que devuelve se muestra en el campo correspondiente.

## Arquitectura

```
src/app
├── core/                        # transversal, una sola instancia
│   ├── interceptors/            # authorId + traducción de errores HTTP
│   ├── models/api-error.ts      # ApiError: el único error que ven los componentes
│   ├── services/toast.service   # notificaciones globales (signal)
│   └── components/toast/
├── shared/utils/date.utils.ts   # fechas 'yyyy-MM-dd' sin desfases de zona horaria
└── features/products/           # módulo lazy-loaded
    ├── models/                  # Product, PAGE_SIZES, normalización de la respuesta
    ├── services/product.service # solo conoce el contrato HTTP
    ├── validators/              # validadores + mensajes de error por campo
    ├── components/product-card  # fila de la tabla + menú contextual
    └── pages/                   # listado y formulario (crear/editar)
```

### Decisiones de diseño

- **Responsabilidad única:**
  - El servicio solo habla HTTP.
  - Los interceptores agregan el header y traducen los errores.
  - Los validadores y sus mensajes viven aparte.
  - Los componentes solo orquestan.
- **Manejo de errores centralizado:** `apiErrorInterceptor` convierte cada error HTTP en un `ApiError` con un mensaje para el usuario: 0 = sin conexión, 401 = no es el dueño, 404 = no existe, 5xx = error del servidor. También trata el **206** como error. Angular lo considera éxito, así que sin esto un producto inválido se mostraría como guardado.
- **Contrato de la API:**
  - GET devuelve un array.
  - PUT va a `/bp/products` con el `id` en el body.
  - DELETE y la verificación reciben el `id` como query param.
  - Las fechas ISO (`2023-02-01T00:00:00.000+00:00`) se normalizan a `yyyy-MM-dd`.
  - Por tolerancia, también se acepta la forma `{ data: [...] }`.
- **Fechas sin errores de zona horaria:** `new Date('2024-03-01')` se interpreta en UTC, y en Ecuador (UTC-5) eso cae el 29 de febrero. Por eso todas las comparaciones se hacen sobre strings `yyyy-MM-dd`, y "hoy" se calcula en hora local. El 29 de febrero + 1 año da 28 de febrero.
- **Rendimiento:**
  - Componentes OnPush y signals: la vista solo se repinta con lo que cambió, sin zone.js.
  - `computed` para filtrar y paginar, y `@for … track product.id`.
  - Lazy loading del módulo de productos, imágenes con `loading="lazy"` y *debounce* en la verificación del ID.
- **UX:**
  - Skeletons en la tabla y en el formulario de edición.
  - Estado de error con botón *Reintentar*.
  - Mensaje cuando la búsqueda no tiene resultados.
  - Botones deshabilitados mientras se envía.
  - El menú se cierra con *Escape* o con un click afuera.
- **Responsive:**
  - Menos de 640 px: formulario en una columna y botones a todo el ancho.
  - Tabla con scroll horizontal.
  - Toast a todo el ancho.
- **Accesibilidad:**
  - Labels y `aria-*` en el menú, el modal y los errores (`role="alert"`).
  - `prefers-reduced-motion` respetado en los skeletons.
- **Regla en edición:** el enunciado pide mantener las mismas validaciones, así que un producto con fecha de liberación pasada debe actualizar esa fecha para poder guardarse.

## Pruebas

```
Test Files  10 passed (10)
     Tests  64 passed (64)
Statements 97.9 % | Branches 97.1 % | Functions 94.0 % | Lines 99.7 %
```

Cubren las utilidades de fechas, los validadores, los interceptores, `ApiError`, el servicio (con `HttpTestingController`), el toast y los componentes: lista, card, formulario y raíz.

**¿Por qué Vitest y no Jest?** El enunciado lo pide "de preferencia". Desde Angular 21, Vitest es el runner oficial (`@angular/build:unit-test`): compila con el mismo pipeline que la app, sin `jest-preset-angular`, y su API (`describe`/`it`/`expect`/`vi.fn`) es compatible con la de Jest.

> **Problema conocido en Windows:** con Node 24.22.1 en Windows, el proceso de `ng test` termina a veces antes de correr las pruebas, con `0xC0000374` (heap corruption, un fallo nativo). Pasa incluso con un spec trivial y no depende del código del proyecto. Cuando el proceso arranca, las 64 pruebas pasan. Si ocurre, basta con volver a ejecutar el comando, o usar Node 22 LTS.
