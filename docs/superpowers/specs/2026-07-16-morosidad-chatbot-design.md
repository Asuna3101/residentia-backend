# Integración completa de Gestión de Morosidad + mejoras al Chatbot RAG

**Fecha:** 2026-07-16
**Repos afectados:** `arqui261-grupo6-backend` (rama `main`), `arqui261-grupo6-frontend` (rama `main`)
**Referencia de documentación:** `arqui261-grupo6` (docs del proyecto) secciones 2.1.2, 2.2.2, 4.2, 5.7 — Módulo 2 / Luis Marcelo Espinoza (Chatbot RAG Administrador & Gestión de Morosidad)

## Contexto y hallazgos

El módulo de Morosidad ya está cableado de punta a punta (rutas Express, inyección de dependencias, página React, ítem de navegación) pero es un stub:

- `DelinquencyService.getByUnit` siempre retorna `null`.
- `DelinquencyService.sendAlert` no hace nada (comentario vacío).
- No hay clasificación (Crítico/Moderado/Reciente) — el frontend ya tiene las badges pero nunca reciben el campo.
- No hay alertas (RF05), reportes (RF07) ni historial de pagos (RF03).
- `DelinquencyPage.js` cae a datos mock porque el mapeo de campos (`residente`/`unidad` del backend) no coincide con ninguno de los alias que el frontend intenta leer (`propietario`/`depto`/`owner_name`/etc).
- El botón "Enviar recordatorios" no tiene `onClick`.

Se evaluó usar la tabla real `recibos` del módulo Financiero (que sí tiene pagos reales) en vez de la tabla semilla `deudas`, pero el módulo Financiero (Recibos) está roto de forma más profunda de lo esperado — el frontend llama a `/financial/recibos` (`PATCH /recibos/:id/pago`, `GET /recibos/:id/comprobante`) mientras el backend expone `/financial/receipts` sin esas rutas, y `RecibosService` es un stub desconectado de su propio repositorio. Arreglar eso es una tarea grande de otro módulo (Financiero, otro integrante) fuera de este alcance. **Decisión: Morosidad mantiene su propio repositorio `deudas` como fuente centralizada (ADR-MOR-03), sin tocar Financiero.**

El Chatbot RAG (motor local basado en reglas, sin LLM externo) ya está razonablemente bien implementado y no se encontraron bugs obvios en la primera lectura; se hará una auditoría dirigida sobre las partes no revisadas a fondo y se corregirá lo que se encuentre.

## Alcance

### 1. Backend — Morosidad (`arqui261-grupo6-backend/backend`)

**`models/Deuda.js`** — agregar columnas:
- `residenteEmail` (STRING, nullable) — necesaria para enviar recordatorios reales.
- `fechaPago` (DATE, nullable) — necesaria para historial de pagos (RF03-CA02).

**`repositories/DeudaRepository.js`** — agregar:
- `findAllByBuilding(buildingId, { sortBy })` — extender el existente para soportar orden por `monto` o `diasAtraso` (RF02-CA03).
- `findByUnidad(buildingId, unidad)` — todos los registros (pendientes y pagados) de una unidad/residente, para historial (RF03) y consulta individual (RF01).
- `markAsPaid(id)` — set `estado='pagado'`, `fechaPago=now()`.

**`services/delinquency/DelinquencyService.js`** — reescribir:
- `getAll(buildingId, { sortBy, clasificacion })` → cada registro incluye `clasificacion` calculada.
- `getByUnit(buildingId, unidad)` → `{ unidad, residente, pendientes, historial, totalAdeudado }`.
- `getAlerts(buildingId)` → deudas pendientes con `diasAtraso > 0`, clasificadas (RF05). Desaparecen solas cuando se regulariza (se filtra por `estado='pendiente'`).
- `getReport(buildingId)` → `{ totalMorosos, montoTotal, porClasificacion }` (RF07).
- `sendAlert(buildingId, unidades[])` → por cada deuda pendiente que matchee, envía correo vía `emailClient.sendEmail` (mismo Circuit Breaker que usa Auth) si hay `residenteEmail`; nunca lanza — colecciona `{enviados, fallidos, sinCorreo}` y responde 200 con el detalle (TACT: manejo de excepciones, sin exponer trazas).
- `registerPayment(buildingId, deudaId)` → marca pagado (permite demostrar RF04-CA03 end-to-end).
- Clasificación: política por defecto (Crítico ≥61d, Moderado 31–60d, Reciente 1–30d), implementada como función pura reutilizable, con punto de extensión para override por `buildingId` en código (ADR-MOR-06) — **no se construye una pantalla de administración de políticas nueva**, es una simplificación consciente para no exceder el alcance pedido.

**`controllers/delinquency/DelinquencyController.js`** — exponer los métodos nuevos, siempre pasando `buildingId` desde `x-building-id` (hoy `getByUnit` no lo recibía — bug).

**`routes/delinquency.routes.js`** — rutas estáticas antes de la dinámica `:unidad` (para no chocar con Express):
```
GET    /delinquency
GET    /delinquency/alerts
GET    /delinquency/report
GET    /delinquency/:unidad
POST   /delinquency/alert       { unidades: [...] }
PATCH  /delinquency/:id/pay
```

**`utils/container.js`** — inyectar `emailClient` en `DelinquencyService`.

**`tools/seedChatbotDemo.js`** — agregar `residenteEmail` realista a los registros de deuda semilla existentes, para poder probar el envío de recordatorios de punta a punta.

El shape que ya consume `RAGService` (`getAll`/`findByResidenteOrUnidad`) no cambia — solo gana el campo `clasificacion`, así que el chatbot sigue funcionando sin modificaciones.

### 2. Frontend — Morosidad (`arqui261-grupo6-frontend/frontend`)

**`src/services/delinquencyService.js`** — agregar `getAlerts`, `getReport`, actualizar `sendAlert` para aceptar múltiples unidades.

**`src/pages/delinquency/DelinquencyPage.js`** — reescribir:
- Arreglar el mapeo de campos backend→UI (`residente`→propietario, `unidad`→depto, `clasificacion` real en vez de default `'Reciente'`).
- Quitar el fallback silencioso a `MOCK_RECORDS` (oculta errores reales); mostrar un estado de error explícito si la petición falla.
- Selección múltiple (checkboxes) + botón "Enviar recordatorios" funcional sobre la selección.
- Controles de orden (monto / días de atraso).
- Tarjetas de resumen usando `getReport`.

### 3. Chatbot — Auditoría y correcciones (backend + frontend)

Pasada dirigida sobre lo no revisado a fondo aún: `models/ChatMessage.js`, `models/ChatDocument.js`, `utils/textNormalize.js`, y el manejo de `AbortController`/cancelación en `ChatbotPage.js`. Se corrige cualquier bug encontrado (validaciones faltantes, edge cases del clasificador de intención, manejo de errores) manteniendo el contrato de la API (`/chatbot/message`, `/chatbot/documents`, `/chatbot/history`) sin cambios rompientes. Se documentará al final qué se encontró y qué se corrigió.

### 4. Verificación (manual, sin nueva infraestructura de testing)

- Backend: `npm start` (aplica `sequelize.sync({alter:true})`, crea/altera la tabla `deudas` con las columnas nuevas), correr `node tools/seedChatbotDemo.js`, y ejercer cada endpoint nuevo con una sesión autenticada (login real, cookie de sesión) — listado, alertas, reporte, historial por unidad, envío de recordatorio, marcar como pagado.
- Frontend: `npm start`, recorrer la página de Morosidad (listado con clasificación real, orden, selección + envío de recordatorios, resumen) y la página del Chatbot (consultas de morosidad/reservas/documentos) en el navegador, confirmando que no se rompió nada existente.

## Fuera de alcance (explícito)

- No se toca el módulo Financiero/Recibos (rutas rotas `/receipts` vs `/recibos`, `RecibosService` stub) — es de otro integrante y arreglarlo es un trabajo separado.
- No se agrega un framework de testing automatizado (Jest/supertest) — verificación manual end-to-end según lo acordado.
- No se construye una pantalla de configuración de políticas de clasificación por edificio — se implementa como código con punto de extensión, no como feature de UI nueva.
