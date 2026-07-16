# Integración del módulo Financiero (Recibos y Fondo de Reserva) al Chatbot RAG

**Fecha:** 2026-07-16
**Repos afectados:** `arqui261-grupo6-backend` (rama `main`)
**Referencia de documentación:** `arqui261-grupo6` (docs del proyecto) sección 2.2.2 — Módulo 2 / Luis Marcelo Espinoza (Chatbot RAG Administrador & Gestión de Morosidad)

## Contexto y hallazgos

El Chatbot RAG (`RAGService`, motor local basado en reglas) ya integra dos módulos vía inyección directa de servicios en el contenedor DI:

- **Morosidad** (`delinquencyService`) — intents `consulta_morosidad` / `resumen_morosidad`.
- **Reservas de áreas comunes** (`reservasService`) — intents `consulta_reservas` / `resumen_reservas`, agregado junto con el Módulo 6 (Áreas Comunes y Reservas).

El módulo **Financiero** (recibos y fondo de reserva) existe y funciona (`RecibosService`, `FondoService`, con sus repositorios) — en un spec anterior (`2026-07-16-morosidad-chatbot-design.md`) se documentó como roto/stub, pero ese problema ya fue corregido en un merge posterior desde `origin/main` ("Financiero: Recibos/Fondo/Comprobantes"). Sin embargo, ninguno de los dos servicios está conectado a `RAGService` — el chatbot no puede responder preguntas sobre pagos/recibos ni sobre el fondo de reserva.

El documento de arquitectura (sección 2.2.2, escenario de Interoperabilidad) describe la comunicación entre el chatbot y el módulo financiero como "vía API REST documentada, sin acceso directo a la base de datos". La implementación actual (para morosidad y reservas) usa inyección directa de servicios en el mismo proceso (monolito modular), no llamadas HTTP internas. Esta integración sigue el mismo patrón ya establecido, por consistencia con el código existente — migrar a llamadas REST internas sería un cambio de arquitectura mayor, no solicitado, y fuera de alcance de este trabajo.

**Alcance confirmado con el usuario:** el chatbot es exclusivamente para administradores (no hay consultas de autoservicio por residente). Se cubren tanto consultas puntuales como reportes agregados, para ambos submódulos (recibos y fondo).

## Alcance

### 1. `services/chatbot/intentClassifier.js`

Agregar dos entradas a `KEYWORDS`:

- `consulta_pagos`: `["recibo", "comprobante", "boleta", "abon"]` — cubre "recibo", "comprobante", "boleta", y "abon" (abonado/abonó/abonar).
- `consulta_fondo`: `["fondo"]`.

**Colisión conocida y resuelta:** "fondo de **reserva**" contiene la keyword `reserva` (ya usada por `consulta_reservas`). En `classify()`, la comprobación `isFondo` se evalúa **antes** que `isReservas` en la cadena de prioridad, de modo que cualquier mensaje que mencione "fondo" se clasifica como `consulta_fondo` sin importar que también contenga "reserva". Se verificó que las keywords nuevas de `consulta_pagos` no colisionan con las existentes de `consulta_morosidad` (`pagar`, `cuota`, `vencid`, `debe`, etc.) — son palabras distintas sin solapamiento de substring en los casos de prueba considerados (ver sección de Verificación).

Nueva prioridad en `classify()`:
```
isResumen && isMorosidad → resumen_morosidad
isResumen && isPagos     → resumen_pagos
isResumen && isReservas  → resumen_reservas
isFondo                  → consulta_fondo       (antes de isReservas, por la colisión "fondo de reserva")
isMorosidad               → consulta_morosidad
isPagos                   → consulta_pagos
isReservas                → consulta_reservas
isDocumento                → consulta_documento
```

No se agrega `resumen_fondo`: el saldo del fondo ya es un valor agregado por naturaleza (no requiere una variante "resumen" separada de la variante "consulta").

### 2. `services/chatbot/RAGService.js`

**Constructor:** `RAGService(chatRepository, delinquencyService, reservasService, recibosService, fondoService)` — dos parámetros nuevos al final (no rompe la posición de los existentes).

**Nuevos handlers** (mismo patrón que los de morosidad: `withTimeout` con `DATA_TIMEOUT_MS`, `FUENTE` descriptiva, degradación a mensaje de error sin lanzar excepción):

- `_handleConsultaPagos(buildingId, entity, rawMessage)` — si hay `entity` (unidad extraída por `extractEntity`), filtra `recibosService.getAll(buildingId)` por `depto === entity`; si no hay entidad, lista recibos con estado `pending`/`overdue`/`partial` (top 8). Formatea cada línea con depto, periodo, monto, abonado y estado traducido al español (`paid`→"pagado", `partial`→"pago parcial", `overdue`→"vencido", `pending`→"pendiente").
- `_handleResumenPagos(buildingId)` — agrega totales sobre `recibosService.getAll(buildingId)`: monto total facturado, monto total abonado, conteo por estado.
- `_handleConsultaFondo(buildingId)` — combina `fondoService.getSaldo(buildingId)` (saldo actual) con los últimos movimientos de `fondoService.getMovimientos(buildingId)` (máx. 5, más recientes primero) para dar contexto.

**`FOLLOW_UP_INTENTS`:** agregar `"consulta_pagos"`, para que mensajes cortos de seguimiento ("¿y el 105?") hereden el intent de pagos igual que ya ocurre con morosidad y reservas.

**Textos de ayuda:** actualizar `_handleSaludo` y `_handleDesconocido` para mencionar "pagos/recibos" y "fondo de reserva" entre los temas que el chatbot puede responder.

Los handlers existentes (morosidad, reservas, documentos) no cambian.

### 3. `utils/container.js`

Actualizar la única línea `const ragService = new RAGService(chatRepository, delinquencyService, reservasService);` para pasar también `recibosService` y `fondoService` — ambos ya se construyen en el contenedor para el módulo Financiero, solo faltaba conectarlos al chatbot.

### 4. `tools/seedChatbotDemo.js`

Agregar datos de demostración para poder probar las consultas nuevas (y, de paso, permitir la verificación en vivo de reservas pedida por el usuario, reutilizando los datos de reserva ya sembrados):

- 3–4 recibos (`Recibo` / tabla `recibos`) para el mismo `buildingId`, cubriendo los estados `paid`, `pending`, `overdue` y `partial`, sobre unidades que coincidan con las de morosidad para poder cruzar datos al probar.
- 2–3 movimientos de fondo de reserva (`aporte`/`retiro`) para el mismo `buildingId`.

El script sigue siendo idempotente (destruye datos previos del mismo `buildingId` antes de sembrar).

## Verificación

- `node --check` en `intentClassifier.js`, `RAGService.js`, `container.js` y `seedChatbotDemo.js`.
- Script aislado (sin BD) probando `classify()` contra los casos de colisión y los intents nuevos, análogo al patrón de verificación ya usado en el spec de morosidad:
  - `"¿cuál es el fondo de reserva?"` → `consulta_fondo` (no `consulta_reservas`).
  - `"¿la unidad 302 pagó el recibo de julio?"` → `consulta_pagos` (no `consulta_morosidad`).
  - `"resumen de pagos"` → `resumen_pagos`.
  - Casos existentes (morosidad, reservas, documentos, saludo) siguen clasificando igual que antes (no regresión).
- Con el backend y frontend ya corriendo localmente: `node tools/seedChatbotDemo.js`, login como admin, y prueba manual en `/chatbot` cubriendo:
  - Los cuatro intents nuevos (`consulta_pagos`, `resumen_pagos`, `consulta_fondo`, y el caso de colisión "fondo de reserva").
  - Regresión de morosidad y **reservas** (petición explícita del usuario de confirmar que reservas responde correctamente en vivo, no solo por lectura de código).

## Fuera de alcance (explícito)

- No se migra la comunicación entre `RAGService` y los servicios de otros módulos a llamadas REST internas (contradice el escenario de Interoperabilidad del doc de arquitectura, pero mantiene consistencia con el patrón ya usado para morosidad y reservas; cambiarlo es un rediseño arquitectónico mayor no solicitado).
- No se agregan consultas de autoservicio para residentes (el chatbot es solo para administradores, confirmado con el usuario).
- No se toca el módulo Financiero en sí (`RecibosService`, `FondoService`, sus rutas o su UI) — solo se consume desde el chatbot.
- No se agrega framework de testing automatizado — verificación manual, siguiendo la misma decisión ya tomada en el spec de morosidad.
