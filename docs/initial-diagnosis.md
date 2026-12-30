# Diagnóstico inicial — backend y puesta en marcha

Estado: implementación de fase 4 (T1, specs S1–S4 y S6). **Nada de esto está
activo en producción**: no se aplicó el esquema, no se envió ningún mail real, no
se desplegó y no se inspeccionaron secretos. Las decisiones de retención y la
prueba de entrega real siguen pendientes de activación.

## 1. Qué quedó implementado

- Modelo compartido `src/modules/diagnosis/model.ts` (descriptores, opciones y
  validación normalizada; lo consumen el formulario y el servidor).
- `POST /api/diagnosis` (`src/app/api/diagnosis/route.ts`) con persistencia
  durable antes de notificar, idempotencia por UUID, rate limit global atómico y
  respuestas sin PII.
- Persistencia PostgreSQL (`src/modules/diagnosis/server/store.ts`): SQL aditivo
  explícito, snapshot inmutable del mail y ventana segura de reintentos.
- Cliente Resend con `fetch` nativo (`src/modules/diagnosis/server/resend.ts`),
  sin SDK ni dependencias nuevas.
- Dos CLIs operativas: esquema y reintento acotado de mails pendientes.

El formulario, el link desde las páginas de servicio y el resumen de WhatsApp son
superficie del frontend (T2). El backend nunca edita archivos de UI.

## 2. Contracto público (para el frontend)

### Modelo compartido

```ts
import {
  diagnosisFields,        // readonly { name, label, type?, options?, required?, maxLength }[]
  needOptions,            // etiquetas exactas de S1
  modalityOptions,        // ["presencial", "online", "indistinto"]
  validateDiagnosis,      // (input) => { ok: true, data } | { ok: false, errors }
  emptyDiagnosisData,     // () => DiagnosisData con los 12 campos en ""
  isValidEmail,
  isValidWhatsapp,
  type DiagnosisData,     // Record<DiagnosisFieldName, string>
  type DiagnosisPayload,  // envelope aceptado por la API
} from "@/modules/diagnosis/model";
```

Orden y claves de `diagnosisFields`: `name`, `organization`, `role`, `location`,
`email`, `whatsapp`, `need`, `teamSize`, `challenge`, `expectedResult`,
`modality`, `referral`. Todos los valores normalizados son strings; vacío
significa "sin responder".

Reglas de validación (idénticas en navegador y servidor):

- Obligatorios: `name`, `location`, `need` y `whatsapp`.
- WhatsApp debe incluir `+` y código de país, con 6 a 15 dígitos en total y sin
  cero inicial. Se aceptan espacios, puntos, guiones y paréntesis.
- `email` es opcional; si se completa, debe ser válido. Las mismas reglas se
  aplican a la consulta breve del asistente, que comparte el endpoint.
- `organization`, `role`, `teamSize`, `challenge`, `expectedResult`, `referral`
  son opcionales (personas individuales).
- `modality` puede quedar vacía; si se completa debe ser una de las opciones.
- `need` debe ser una de las `needOptions`.
- Todo valor respeta `maxLength`; los errores son mensajes estáticos (nunca se
  repite lo que escribió la persona).

El formulario de `/reunion-inicial` usa shadcn, React Hook Form y Zod en una
sola página: **Tus datos**, **Qué necesitas** y **Privacidad y envío**. WhatsApp
se ingresa con selector de país/prefijo y número separado; **Otro país / prefijo**
permite introducir otro código internacional. No se infiere el país a partir de
la ubicación. La ayuda explica el formato argentino, sin 0 ni 15 y con 9 móvil.
La validación comprueba formato, no la existencia de una cuenta de WhatsApp.
Los errores aparecen junto a cada campo y el foco va al primer campo inválido.
El esquema `diagnosisSchema` de Zod es compartido por navegador y servidor;
`meetingFormSchema` adapta los controles separados al payload existente de 12 campos.

`validateDiagnosis` normaliza espacios, pasa `email` a minúsculas, recorta
`whatsapp` a dígitos con `+` inicial y canonicaliza las opciones de catálogo. La
misma entrada produce siempre la misma salida, así que el JSON normalizado sirve
para generar/reutilizar el `requestId`.

### `POST /api/diagnosis`

Cuerpo JSON (único aceptado, `application/json`):

```json
{ "requestId": "<UUID>", "fields": { "...": "los 12 campos" }, "consent": true, "website": "" }
```

- `website` es un honeypot: si llega con contenido se responde 403 sin guardar.
- `consent` debe ser exactamente `true` (aceptación de privacidad en el envelope,
  no un campo más del diagnóstico).
- Se exige `Origin` (o `Referer`) del mismo origen configurado en
  `DIAGNOSIS_SITE_URL`; sin esa cabecera se responde 403.
- Todas las respuestas JSON llevan `Cache-Control: no-store`.

Respuestas:

| Estado | Cuerpo | Significado |
| --- | --- | --- |
| 200 | `{ ok: true, requestId, delivery: "sent" }` | Recibo durable y mail **aceptado por el proveedor** (no implica entrega en la bandeja) |
| 202 | `{ ok: true, requestId, delivery: "pending" }` | Recibo durable; el mail todavía no fue aceptado |
| 400 | `{ ok: false, message }` | JSON o envelope inválido (UUID, tipos) |
| 403 | `{ ok: false, message }` | Origen distinto, sin origen o honeypot |
| 409 | `{ ok: false, message }` | Mismo UUID con respuestas distintas |
| 413 | `{ ok: false, message }` | Cuerpo mayor a 16 KiB |
| 415 | `{ ok: false, message }` | Content-Type distinto de JSON |
| 422 | `{ ok: false, message, errors }` | Datos inválidos o falta de consentimiento |
| 429 | `{ ok: false, message }` (+ `Retry-After`) | Rate limit global alcanzado |
| 503 | `{ ok: false, message }` | Configuración ausente o almacenamiento no disponible |

Semántica del `requestId` (UUID v4 del visitante):

- Reintentar con el **mismo UUID y el mismo payload normalizado** es idempotente:
  no se duplica el registro, no se incrementa el contador y no se crea otro mail.
- Cambiar cualquier respuesta manteniendo el UUID devuelve 409; el cliente debe
  generar un UUID nuevo y conservar lo escrito.
- Un `requestId` pendiente se reintenta solo dentro de las 23 h posteriores a su
  creación; pasado ese límite la API responde 202 `pending` sin enviar y el caso
  queda para reconciliación manual (ver §5).

El resumen de WhatsApp **no lo envía el backend**: es un link externo
(`wa.me`) que el visitante abre después de ver el recibo. Nunca se afirma que
WhatsApp se envió automáticamente.

Después del recibo se muestra **¡Gracias! Recibimos tu solicitud de reunión inicial.**
y **Coordinar por WhatsApp**, diferenciando consulta guardada, correo aceptado o
pendiente y horario aún no reservado. La agenda y su proveedor quedan pendientes:
este formulario no muestra calendario, no elige Google Calendar ni reserva turnos.
No cambia el esquema SQL ni revalida consultas guardadas anteriormente.

## 3. Configuración (sólo servidor)

Cuatro variables, todas obligatorias. Si falta o es inválida cualquiera, la ruta
responde 503 sin abrir conexión a la base ni escribir nada.

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | PostgreSQL de la aplicación (`postgres://` o `postgresql://`) |
| `DIAGNOSIS_SITE_URL` | Origen público del sitio; se usa para la verificación same-origin |
| `RESEND_API_KEY` | API key de Resend (`Bearer`) |
| `DIAGNOSIS_FROM_EMAIL` | Remitente verificado en Resend |

Destinatario fijo en código: `lisigonzalez59@gmail.com`. No es configurable y
nunca se toma del cliente. `reply_to` se completa únicamente con un mail de
visitante válido.

Nunca se registran ni se devuelven respuestas del visitante: los mensajes de error
son estáticos y el proveedor solo reporta `provider-status-<código>` o
`provider-unreachable`.

## 4. Esquema PostgreSQL (aplicación manual y explícita)

No hay migración automática al arrancar ni al desplegar. El DDL es aditivo y
idempotente (`create table if not exists` / `create index if not exists`):

- `diagnosis_requests`: recibo por `request_id` (UUID), respuestas normalizadas
  (`payload`), digest canónico (`payload_digest`), snapshot inmutable del mail
  (`email_snapshot`), estado de entrega (`pending`/`sent`), intentos, error,
  lease de despacho y timestamps.
- `diagnosis_rate_limits`: contador atómico por ventana de 10 minutos.

No se crea ningún acceso público de lectura: no existe `GET /api/diagnosis` ni
listado de diagnósticos. La lectura es sólo por SQL operativo.

CLI de esquema (imprime el plan por defecto, sin conectar a la base):

```bash
# 1) Revisar el SQL (no requiere variables, no escribe nada)
node --import tsx scripts/diagnosis-schema.ts

# 2) Aplicar de forma explícita, en una transacción
DATABASE_URL="postgres://..." node --import tsx scripts/diagnosis-schema.ts --apply
```

`--apply` es la única forma de escribir el esquema; cualquier otro argumento falla
con el uso. Requiere `DATABASE_URL`.

### Pruebas de integración con base descartable

Las pruebas PostgreSQL usan exclusivamente `TEST_DATABASE_URL` y crean un schema
aislado con nombre aleatorio (borrado al final). Nunca usan el `DATABASE_URL` de
`.env` ni tocan datos reales.

```bash
TEST_DATABASE_URL="postgres://.../base_de_pruebas" node --import tsx --test tests/content/diagnosis-server-pg.test.mjs
```

Sin `TEST_DATABASE_URL` ese archivo se omite (skip), no falla.

## 5. Reintento acotado de mails pendientes (operación manual)

El mail puede quedar `pending` si Resend rechaza o no responde; el recibo nunca se
borra. El operador puede reintentar con esta CLI. Un reenvío del mismo formulario con
el mismo UUID también puede reintentar la notificación pendiente; ambas rutas
usan el mismo snapshot, lease y límite de 23 horas. No hay un job periódico: 

```bash
# Dry run (por defecto): lista sin enviar nada
DATABASE_URL="postgres://..." node --import tsx scripts/diagnosis-pending-mail.ts

# Reintento real, acotado y explícito
DATABASE_URL="postgres://..." RESEND_API_KEY="..." node --import tsx scripts/diagnosis-pending-mail.ts --apply
```

Reglas:

- El dry run no requiere `RESEND_API_KEY` y no envía correo.
- Lote acotado (25 registros por corrida) y lease de despacho de 2 minutos para no
  duplicar envíos concurrentes. La consulta prioriza los pendientes dentro de la
  ventana segura antes del límite de 25; un backlog de vencidos no bloquea los
  reintentos nuevos. Los vencidos se muestran si queda lugar en ese lote.
- Reutiliza el `email_snapshot` guardado: el reintento es idéntico al original,
  aunque cambien `DIAGNOSIS_FROM_EMAIL` o el contenido del mail.
- `Idempotency-Key` = `diagnosis-<uuid>`, estable por solicitud. Resend lo retiene
  24 h, por eso el reintento automático se corta a las 23 h.
- Los pendientes de más de 23 h se informan como
  `expired <requestId> ... reason=beyond-23h-idempotency-window` y **no se envían**
  para no arriesgar un mail duplicado. Quedan para reconciliación manual: revisar
  en el panel de Resend y, si hace falta, enviar a mano o marcar el caso.
- La salida operativa no incluye nombre, mail, teléfono ni respuestas libres.

## 6. Protección de abuso y límites

- Rate limit global de 20 solicitudes nuevas cada 10 minutos, contado en la base
  compartida con un `insert ... on conflict do update ... where count < max`
  atómico. No se confía en cabeceras de IP reenviadas.
- Los pedidos inválidos, rechazados, duplicados o limitados **no** incrementan el
  contador ni crean registros.
- Cuerpo máximo 16 KiB (`413`), leído por chunks y cancelado al superar el límite,
  JSON obligatorio (`415`), honeypot `website`, verificación same-origin y
  `Cache-Control: no-store` en toda respuesta.
- Resend tiene un timeout de 10 segundos. Un timeout no implica que el proveedor
  no haya aceptado el mensaje: el recibo queda pendiente y se conserva la misma
  clave de idempotencia para reconciliarlo sin crear otro correo.
- Despacho serializado por solicitud mediante lease en la base: dos pestañas o
  reintentos simultáneos producen un único envío.

## 7. Pasos de activación segura (manual, en orden)

1. Acordar retención, acceso y eliminación de datos antes de recibir consultas
   reales. Verificar el remitente en Resend y generar una API key de envío.
2. Definir en el entorno del servidor `DATABASE_URL`, `DIAGNOSIS_SITE_URL`,
   `RESEND_API_KEY` y `DIAGNOSIS_FROM_EMAIL`. No commitear valores.
3. Revisar el plan del esquema (`scripts/diagnosis-schema.ts`) y aplicarlo con
   `--apply` en la base correspondiente.
4. Desplegar la aplicación (fuera del alcance de esta tarea).
5. Enviar una solicitud de prueba controlada, confirmar el recibo durable y el
   estado `sent`, y verificar la llegada real a `lisigonzalez59@gmail.com`.
6. Revisar pendientes con el dry run del CLI. La política de retención de datos
   sigue sin definir y debe acordarse antes de recibir consultas reales; no se
   promete ningún plazo en la UI.

## 8. Límites y pruebas pendientes (no aprobadas)

- Sin despliegue, sin envíos reales, sin `--apply` del esquema y sin inspección de
  secretos en esta fase.
- La entrega efectiva en la bandeja queda pendiente de activación.
- La revisión independiente de alto riesgo terminó: detectó starvation por
  backlog vencido y una expectativa de WhatsApp sin normalizar en el test de
  PostgreSQL. Ambas correcciones están aplicadas. El probe del límite SQL pasó;
  los dos casos de PostgreSQL siguen omitidos sin TEST_DATABASE_URL.
- Los probes sintéticos independientes no pudieron ejecutarse por problemas de
  dependencias/interop del entorno aislado; no se consideran pruebas aprobadas.
- Los checks finales después de las correcciones terminaron con 76 pruebas
  aprobadas, tres integraciones PostgreSQL omitidas y cero fallos. TypeScript
  pasó; el lint acotado pasó sin errores y con dos advertencias de variables sin
  uso en tests. Esto no prueba PostgreSQL real, entrega de correo ni navegador.
  La evidencia detallada está en odd/tasks/initial-diagnosis.md.
- La política de retención de datos del diagnóstico sigue sin definirse.
- El bloqueo de seguridad del build se resolvió posteriormente con la
  actualización autorizada a Next.js 16.5.3; el build de producción pasó. También
  se corrigió `cross-spawn` a 7.1.2. La auditoría conserva 12 avisos moderados, sin
  avisos altos ni críticos. Esto no verifica PostgreSQL ni la entrega real de correo.

## 9. Verificación local usada en esta fase

```bash
node --import tsx --test tests/content/diagnosis-model.test.mjs
node --import tsx --test tests/content/diagnosis-server.test.mjs
node --import tsx --test tests/content/diagnosis-server-cli.test.mjs
node --import tsx --test tests/content/diagnosis-server-pg.test.mjs   # skip sin TEST_DATABASE_URL
npx tsc --noEmit -p tsconfig.json
```
