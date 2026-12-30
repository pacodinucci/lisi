# Lisi & Co — Website feedback v2 plan

Status: P1 and the subsequently agreed P2 form implemented and verified in scope. P2 focused tests, full unit suite, TypeScript, corrected lint and browser scenarios passed; independent source/differential review found no concrete blocker. Its isolated schema execution timed out, so no independent runtime pass is claimed. Real database/email activation remains unverified. Native assessment produced no verdict. P3–P8 and Stage 2 remain proposals, not authorized implementation.
Source: `C:\Users\franc\Downloads\Lisi-Co-devolucion-y-contenido-para-Francisco-v2.docx` (read with user authorization).
Purpose: preserve the complete planning outcome across sessions and context windows. User-facing website copy stays in neutral Spanish using “tú”.

## Resume instructions

1. Read this entire document and project instructions before implementing.
2. Load project memory and search `planning/lisi-feedback-v2` and `odd/lisi-feedback-v2/plan`.
3. Check the current working tree: existing human changes must be preserved. Revalidate the code map below; it describes the planning-time state, not guaranteed current behavior.
4. P1 was authorized by “Bloque 1: botones y rutas”. P2 was subsequently authorized by “implementalo” after the user agreed to the form design recorded below. Do not infer authorization for P3–P8, Stage 2, publishing, infrastructure changes, purchases, or commits.
5. Before authorized substantial implementation, establish task/spec tracking under applicable ODD rules. Do not mark proposed tasks complete based on this document.
6. The original DOCX remains authoritative for exact long-form copy and FAQ answers. Read it again if exact text is needed; do not invent missing copy from these summaries.

## Goals and preserved behavior

Launch a site that attracts coaching and workshop clients in Latin America and Spain, with WhatsApp as the priority contact channel and email as backup.

Preserve:
- Navigation, service-based structure, and “Conversemos” linking to WhatsApp.
- “Psicología organizacional + creatividad + resultados”.
- Existing initial-form fields except explicitly requested changes, privacy consent, stored submissions, and email notifications.
- Current career-transition text.
- Existing Events sections named “Un encuentro con propósito”, “Cómo se construye una jornada”, and “¿Taller o jornada de integración?”.

## Stage 1 — Launch

### P1. Contact journey, naming, and routes

- Replace “Solicitar diagnóstico inicial” with “Agendar reunión inicial sin costo” across the home page, Coaching, Workshops, Events where applicable, Contact, editable content, and assistant.
- Create `/reunion-inicial`; permanently redirect `/diagnostico-inicial` to it.
- Rename the form heading to “Reunión inicial”.
- Keep “Escribir por WhatsApp” clearly visible.
- Events has a distinct primary CTA: “Solicitar propuesta para mi evento”.
- Audit navigation, metadata, internal links, editor slots, and tests for old names/routes. Avoid unnecessary internal API renames or breaking existing consumers.

Acceptance: the old URL still works through a redirect; the initial conversation is not presented as a paid diagnosis; all CTA destinations are correct.

### P2. Initial-meeting form and submission confirmation

- Reuse the current form and preserve its other fields.
- Require WhatsApp with country calling code; make email optional.
- Update both client and server validation.
- Keep mandatory privacy consent, persistence, and email notification.
- Update confirmation and error copy.
- After submission, show “¡Gracias! Elige un horario para la reunión”, booking calendar, and WhatsApp continuation with a prepared summary.
- A saved inquiry is NOT a booked appointment: keep those confirmations distinct.

Acceptance: valid submissions are stored, invalid inputs are rejected correctly, and submission state remains truthful if email delivery fails or the calendar cannot load.

### P3. Appointment scheduling

Recommendation, not an approved provider decision: reuse Google Calendar support already present. Calendly is an alternative if Lisi prefers it.

- Integrate booking after initial-form submission.
- Add “Agendar reunión” in Contact linking to the same calendar.
- Offer booking as the assistant's secondary option after WhatsApp.
- Configure availability, meeting duration, time zone, and usable mobile display for Latin America and Spain.
- Provide an external booking link if the embedded calendar cannot load.

Dependency: Lisi's actual published booking URL/account configuration. Do not assume it is active.

### P4. Separate event-proposal form

Reuse form styling and server patterns, but use independent event-specific validation and semantics. Do not conflate an event quotation request with an initial meeting.

Exact copy:
- Title: “Solicitar propuesta para mi evento”.
- Opening: “Cuéntame qué necesita tu equipo y diseño una propuesta a medida.”
- Submit: “Solicitar propuesta”.
- Consent: “Leí cómo se usarán mis datos.”

Fields, preserving the DOCX's required markers and options:
- Nombre y apellido *.
- Empresa y cargo.
- WhatsApp * (con código de país); mail opcional.
- ¿Qué ocasión es? *: Team building / Aniversario / Jornada de integración / Cierre de año / Lanzamiento / Proceso de cambio / Otra.
- ¿Cuál es el objetivo principal? ¿Qué necesita el equipo en este momento?
- Fecha tentativa.
- Cantidad de participantes *.
- Perfil del grupo: áreas, niveles jerárquicos, si ya se conocen.
- Duración: media jornada / jornada completa / no lo sé.
- Lugar: espacio cerrado / aire libre / ya tenemos lugar / necesitamos sugerencias.
- Ciudad y provincia *.
- ¿El evento ya está organizado o necesitas ayuda para armarlo?: Ya está organizado / Necesito ayuda / Lo estamos definiendo.
- ¿Habrá otras actividades ese día?: almuerzo, presentaciones, etc.
- ¿Hubo experiencias de integración anteriores? ¿Qué funcionó y qué no?
- Materiales: Pintura tradicional / Materiales reciclados o alternativos / Plastilina / Otra / Quiero que me orientes. Explain traditional painting materials cost extra.
- Presupuesto estimado, optional.
- ¿Cómo conociste a Lisi & Co?
- Mandatory consent checkbox and privacy information access.

Persist to database, send email, identify the request as an event proposal, and offer WhatsApp continuation. Do not silently make unspecified fields mandatory.

### P5. Page content

Use section 2 of the DOCX for exact copy, preserving neutral Spanish.

| Page | Add/change |
| --- | --- |
| Home | Primary “Agendar reunión inicial sin costo”; secondary “Escribir por WhatsApp”; “Cómo empezar”: initial meeting at no cost, diagnosis, proposal and execution. |
| Coaching | Differentiator combining organizational psychology/company culture/results; continuous process rather than isolated sessions; initial meeting, diagnosis/objectives, usually minimum 8 weekly one-hour sessions with agreed schedule, simple between-session activities, follow-up and closure; topics, individual/group/online/in-person modalities, intended audiences. |
| Workshops | Custom design by needs, participant count, and in-person/online/hybrid format; participatory dynamics including collaborative painting; recommended 3-workshop cycle: open perspective and agree objectives, practice with real team cases, consolidate and sustain change. |
| Events | What Lisi does; joining an already organized event versus designing together and recommending partners; occasions; collaborative painting, play, clay and other materials; separate material costs and budget alternatives; half/full day, indoor/outdoor, small/large groups; nationwide Argentina coverage from northern Greater Buenos Aires; in-person visits over 50 km quoted separately; free initial online meeting; artwork stays with company, is donated or raffled depending on strategy. Preserve the named existing sections. |
| Contact | Three steps: free initial meeting, paid diagnosis, proposal/execution; meeting form; calendar; “Las visitas presenciales a más de 50 km de zona norte de Buenos Aires se cotizan aparte. La reunión inicial online no tiene costo.” |
| Career transition | Preserve existing copy; add “Agendar reunión inicial sin costo” and “Escribir por WhatsApp”. |

Respect the existing content editor: new editable blocks must be wired through its slots/registration/rendering as needed, not left disconnected.

### P6. Frequently asked questions

Publish all 21 FAQs from DOCX section 5:
- Coaching (5): differentiator, process, duration, individual vs group, online.
- Workshops (3): topics, custom versus standard, duration/participants/online.
- Events (8): integration day, production scope, duration, geography, painting experience, extra materials cost, finished artwork, information needed for proposal.
- Getting started (5): how to start, cost, initial meeting cost, international service, artwork sales.

Place service FAQs on corresponding pages and general FAQs in Contact/meeting journey. Use consistent source information while retaining two voices: first person on the website, third person in assistant answers.

### P7. Assistant

Recommendation: update and enable the existing guided FAQ assistant for launch, rather than assume a free-text AI chat is already available. Free-text conversation is a separate unresolved scope decision.

Rules from DOCX section 6:
- Introduce itself as Lisi & Co's assistant, not a person; refer to Lisi in third person.
- Warm, clear, professional, neutral Spanish.
- Do not give prices or promise deadlines/results.
- Explain initial meeting is free; diagnosis and services are quoted afterward.
- For clients over 50 km from northern Buenos Aires, clarify extra in-person visit costs and offer initial online meeting.
- Unknown answer: hand off to Lisi through WhatsApp.
- Detect interest, collect name, company, country and need, and send to `lisigonzalez59@gmail.com`.
- For events: ask occasion, participant count, tentative date, and whether already organized.
- Always offer WhatsApp first, booking second.
- Explain extra traditional-painting material costs; ask preferred artistic modality; suggest recycled/alternative materials or clay for limited budgets.

Launch priority, but not an absolute blocker: Lisi explicitly permits launching without it if it takes longer, then adding it as soon as ready.

### P8. SEO, social image, and release checks

- Review distinct title/description for each page using DOCX keywords naturally.
- Coaching: executive/leadership/organizational/individual/group/online coaching, professional support, personal brand, public speaking.
- Workshops: soft skills, leadership, effective communication, active listening, feedback, effective meetings, teamwork, online workshops.
- Events: creative team building Buenos Aires, company integration, anniversaries/year-end events, group dynamics, collaborative painting.
- Career transition: outplacement, career transition, job relocation, career coaching, professional reinvention.
- Update meeting-route references; check canonicals and sitemap if applicable.
- Replace social sharing image when provided; verify WhatsApp and LinkedIn previews and platform caches. A visible page-photo change alone does not replace Open Graph image metadata.
- Verify mobile usability and basic accessibility.

## WhatsApp notification strategy

Do not confuse click-to-chat links with automatic delivery.

1. Launch fallback: store submission, notify by email, offer prepared WhatsApp summary. The visitor still must send the message inside WhatsApp.
2. Official WhatsApp Business Platform/API: evaluate sender/recipient number setup, account eligibility, permissions, templates and costs for automated alerts to Lisi.
3. Make/n8n plus an official provider: orchestration alternative; it does not remove WhatsApp requirements or replace reliable persistence.

Recommendation: do not block launch on automation; the DOCX explicitly authorizes email first if automatic WhatsApp is not initially possible. Provider choice and costs remain unapproved.

Research references consulted during planning:
- https://support.google.com/calendar/answer/10733297?hl=es — booking link, embedded page, or popup button; available features depend on account.
- https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/ — official business messaging platform.

## Stage 2 — Growth

1. Success cases, only after approved text/photos/permissions arrive:
   - Thomson Reuters: collaborative painting; Events and home.
   - Hanseática: team building; Events and home.
   - Mapei: middle-management leadership program; Workshops and home.
   - Mobile cards: photo above “El desafío”, “Lo que diseñamos”, “Lo que pasó”.
2. Client logos: inspect visual duplication; preserve intentional carousel behavior rather than changing it without evidence of a defect.
3. Testimonials: wait for content, identities, and permissions.
4. Art gallery and sales: separate display from ecommerce. Sales require decisions on catalog, availability, payments, delivery and terms. Until then keep WhatsApp inquiries.
5. Measurement: choose analytics provider and track successful form submissions, WhatsApp clicks and booking access. A click is not a confirmed conversation or reservation.

## External dependencies and unresolved decisions

- Booking provider, published URL, duration, availability and time zone.
- Actual database/email configuration and access to verify delivery.
- Final WhatsApp number and desired automation scope/provider.
- New social image, personal/workshop/art photos.
- Guided assistant versus free-text chat.
- Visual references and expanded copy when supplied; do not invent a redesign while waiting.
- Case-study/testimonial content and permissions for stage 2.
- Ecommerce and analytics decisions deferred to stage 2.

## Recommended delivery order

Contact naming/routes → initial-meeting form → calendar → event form → page content and FAQs → assistant → SEO/social image → launch verification.

Automatic WhatsApp integration may proceed independently once configuration is available. Cases, testimonials, and art sales are outside the launch critical path.

## Verification plan

No tests were run for this proposal-only review. At implementation time:
- Test old-route redirect and correct CTA destinations.
- Test both forms through public interfaces: required/optional fields, country code, consent, validation, persistence and errors.
- Verify real email receipt and truthful behavior when delivery fails.
- Verify mobile WhatsApp links and booking flow; distinguish inquiry receipt from reservation.
- Check all requested content/FAQs and assistant rules if enabled.
- Run applicable existing contact, diagnosis, assistant, content and browser regression tests.
- Verify editable content and existing pages remain functional.
- Check social metadata and actual external previews when assets are available.

## Planning-time code map

Exploration was read-only. CodeGraph was unavailable, so the map used file searches and direct reads.

- Routes: `src/app/diagnostico-inicial/page.tsx`; commercial route pages under `src/app/`.
- Commercial content: `src/modules/commercial/catalog.ts`.
- Shared CTA and assistant visibility: `src/modules/commercial/contact-actions.tsx`. Parent spot-check confirmed `SHOW_GUIDED_ASSISTANT = false`, old diagnosis CTA and conditional booking link.
- Booking URL/WhatsApp helpers: `src/modules/commercial/contact-links.ts`; `NEXT_PUBLIC_GOOGLE_CALENDAR_BOOKING_URL`.
- Home/editor content: `src/modules/content/site-page.tsx`, `src/modules/content/pages.ts`. Home passed an empty booking URL in the inspected version.
- Current form: `src/modules/diagnosis/diagnosis-page.tsx`, `diagnosis-form.tsx`, `model.ts`. Current model requires at least one of email/WhatsApp, not mandatory WhatsApp.
- Backend: `src/app/api/diagnosis/route.ts`, `src/modules/diagnosis/server/{handler,store,email,resend,config}.ts`. PostgreSQL storage, Resend notification, pending state for unconfirmed mail; external operation not verified.
- Guided assistant: `src/modules/assistant/{content.ts,guided-assistant.tsx,capture.ts}`. Existing finite FAQ choices, not free-text chat.
- Social metadata: `src/app/layout.tsx`; configured image `/references/page-01.png` at planning time.
- Existing tests: `tests/browser/{contact,diagnosis,assistant}.spec.ts`, `tests/content/{diagnosis-form,diagnosis-model,diagnosis-server,assistant-content,commercial}.test.mjs` and other content tests.

Pre-existing working-tree changes at planning time (preserve; recheck before any write):
- Modified: `README.md`, `src/app/globals.css`, `src/modules/commercial/commercial-page.tsx`, `src/modules/content/pages.ts`.
- Untracked: `tests/browser/about-art.spec.ts`, `tests/content/about-art.test.mjs`.

## P1 implementation progress

- Implemented `/reunion-inicial` and a permanent 308 redirect from `/diagnostico-inicial`.
- Updated shared meeting CTAs, form presentation/receipt/WhatsApp summary, assistant handoff, relevant introductory copy, email notification naming, and README.
- Events primary CTA temporarily opens WhatsApp with “Hola Lisi, quisiera solicitar una propuesta para mi evento.” The normal WhatsApp action remains. Its independent form is deferred to P4.
- Retained `/api/diagnosis`, database behavior, validation/field requirements, stored content slot IDs, and editor preview keys. Updated the editor-facing name and public URL without rewriting saved custom content.
- RED observed: 5 new focused tests failed before implementation. GREEN observed: 21 focused tests passed.
- Initial full suite: 106 passed, 1 failed, 3 skipped. The failure was an outdated uniform CTA assertion in `tests/content/about-art.test.mjs` for Events; corrected to assert the event-specific CTA. Full-suite rerun completed successfully: 107 passed, 0 failed, 3 skipped (database-dependent integration tests).
- Independent read-only verification: PASS for every P1 requirement by diff/source inspection; no concrete blockers. Verified API/model/store unchanged.
- Browser run: 14 passed, 1 failed. Confirmed actual HTTP 308, new route, desktop/mobile CTAs, submissions/retries, and regular WhatsApp behavior. Failure: missing no-JavaScript fallback text; controls remained disabled and POST-only.
- Corrected fallback presentation from `<noscript>` to a paragraph rendered while `!hydrated`, preserving controls and submission behavior. Nine focused route/form tests passed after correction. Targeted rerun of the failed no-JavaScript browser test: 1 passed, exit 0. Other browser results remain 14 passed from the original run; no full browser rerun claimed.
- Initial `npm run typecheck` timed out after 30 seconds without a result. After explicit user authorization, `timeout 120s npm run typecheck` completed in 1m 22s with exit 0 (`tsc --noEmit`), no errors.
- Native review assessment unavailable: explicit untracked-file scope declaration required; fallback independent verification launched. No review approval or delivery authorization claimed.
- No commits or publishing performed. Pre-existing human changes preserved.
- TypeScript proof is now complete; no open implementation blocker for P1. Native assessment has no approval; assessment unavailability was handled through independent verification, not bypassed or misrepresented. No authority for P2 onward, commits or publishing is inferred.

## P2 implementation progress

- User approved a single page with **Tus datos**, **Qué necesitas**, and **Privacidad y envío**, using shadcn + React Hook Form + Zod, mandatory WhatsApp with country/prefix selector and separate number, optional email, mandatory consent, and the existing backend.
- Scheduling is explicitly deferred: no booking provider selected, no calendar in this form, and submitting does not reserve a meeting. After a durable receipt, show **¡Gracias! Recibimos tu solicitud de reunión inicial.**, state that no time is reserved, and offer **Coordinar por WhatsApp** with a prepared summary the visitor must send.
- Implemented shared Zod validation retaining the 12-field payload, normalization and POST endpoint; no SQL migration or rewriting of existing records. The assistant remains hidden; its contact requirements/help now match the shared API instead of offering email-only submission.
- Added React Hook Form, Zod and the Zod resolver; installed the official Base UI shadcn Checkbox. Common calling countries plus **Otro país / prefijo** support manual prefixes without restricting other countries.
- RED: two new P2 tests failed, exit 1. GREEN: 45 focused tests passed, exit 0 (job-4). Full suite: 112 passed, 3 PostgreSQL-dependent skipped, 0 failed, exit 0 (job-7). TypeScript passed, exit 0 (job-5, 2m37s).
- Initial lint failed with react-hooks/refs and an unused variable (job-9 exit 1). Moved handleSubmit construction into the event callback and removed the unused variable. Corrected-file lint passed (job-10 exit 0, no output), and render/receipt recheck passed (job-11: 6 tests, exit 0). Browser job-8 finished exit 1: 2 passed, 5 failed, all five due to the test's getByLabel matching both the visible Base UI checkbox and its aria-hidden native input. Changed the test helper to getByRole('checkbox', { name: ... }); no production change. Recheck of only those five cases passed: job-12 exit 0, 5 passed (1m12s). Combined with the two original passing cases, all seven scenarios are covered, including 1440px/390px, optional email, retry identity, no reserved time, custom prefix, error focus/revalidation, in-flight duplicate protection and no-JS. No claim of a complete browser rerun. Independent verification completed (mxomnhht-1-56uu): no concrete P2 blocker by source/differential inspection; supports implementation verification closure. Its isolated schema execution timed out, so no independent runtime pass is claimed and no retry was launched. Real PostgreSQL persistence and email delivery were not exercised. Final scoped git diff --check reported no whitespace defects (only Windows LF/CRLF warnings). The initial curl/mode-status command timed out (15s, curl itself timed out after 5s); not retried. Port 3100 was confirmed listening. Native ASSESS returned unassessable due intended-untracked scope declaration, no approval.
- npm audit returned exit 1 with 12 vulnerabilities (11 moderate, 1 critical). Affected cross-spawn/Next/shadcn/minimatch versions are unchanged from HEAD; no automatic fixes or unrelated upgrades applied.
- P2 implementation verification is closed within the agreed scope. No database writes, real emails, commits or publishing performed by these checks. Existing P1 and human changes preserved. Next operational step is a separately authorized controlled real database/email activation test; booking provider and P3+ stay undecided/unauthorized.

## Log

- L1 — Original user request: `"C:\Users\franc\Downloads\Lisi-Co-devolucion-y-contenido-para-Francisco-v2.docx"` followed by “quiero que armes un plan en funcion de todo lo que contiene este documento. hay que hacer muchas modificaciones”.
- L2 — Read the complete DOCX; delegated read-only code mapping; spot-checked shared contact actions; consulted official Google Calendar and WhatsApp documentation. No implementation changes or tests performed.
- L3 — Delivered the two-stage plan in conversation. Recommendations are proposals, not approved product or provider decisions.
- L4 — User requested persistence: “guarda este plan. porque no entra todo en una sola ventana de contexto”. Saved this document and an Engram mirror. This authorizes saving the plan only.
- L5 — User requested “empecemos por la primer parte. implementalo” and explicitly selected “Bloque 1: botones y rutas”. P1 implemented within the bounded scope described above; P2 onward remains unimplemented.
- L6 — User answered “si” to a new TypeScript run with a two-minute limit. Job-5 (`timeout 120s npm run typecheck`) completed successfully, exit 0, in 1m 22s. P1 functional verification closed; no further implementation scope authorized at that point.
- L7 — User: “para el formulario quiero definir antes como lo vamos a implementar”. Selected “Definir primero la propuesta”. User approved one-page structure with “esa estructura esta bien”, country/prefix plus number with “esa opcion esta bien”, and shadcn + React Hook Form + Zod with “de acuerdo”.
- L8 — User: “no, todavia no lo tiene. pero lo vamos a desarrollar. todavia no sabemos si sera google calendar u otro”. Booking integration/provider deferred, with WhatsApp coordination after saved inquiry instead.
- L9 — User: “implementalo”. Authorized implementing the agreed P2 form, not scheduling, other plan blocks, publishing or commits.
