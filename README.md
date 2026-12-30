# Lisi & Co website and local content editor

Next.js public website with a `/admin` content editor adapted from the official shadcn `dashboard-01` block (Base UI `base-nova`). Better Auth authenticates administrators using PostgreSQL. Drafts, applied content and uploaded images still stay in this browser's IndexedDB; authentication does not add remote content publishing.

## Commercial launch: phase 2

The public site now has dedicated pages at `/coaching`, `/talleres`, `/eventos`, `/transicion-de-carrera`, `/sobre-mi` and `/contacto`. Coaching and workshops lead both the navigation and the home service list. The home hero contains the two primary actions, **Agendar reunión inicial sin costo** and **Escribir por WhatsApp**, without a separate action strip below it; on desktop it fills the viewport height. Existing home anchors (`#inicio`, `#sobre-lisi`, `#servicios`, `#experiencias`, `#contacto`) remain available.

The **Mi obra** section lives within `/sobre-mi#mi-obra`, after the biography and before contact. Its copy and art-specific WhatsApp inquiry link are editable under **Sobre mí → Mi obra**. Until Lisi supplies the artwork photographs and details, it honestly announces the upcoming gallery; no sample artworks, prices, checkout or extra navigation entry are added.

Repository defaults come from `src/modules/commercial/catalog.ts`, `src/modules/content/seed.ts` and `src/modules/content/pages.ts`. The editor now previews the current commercial home and every public content page. **Aplicar local updates these pages only in the same browser and origin**; it does not publish remotely. Existing local drafts receive the new page defaults on load without replacing their edits.

Email and telephone remain available. Phase 3 adds contextual WhatsApp links and optional Google Calendar booking as described below. Phase 4 adds the diagnosis form and a prepared Resend delivery integration (activation requirements below). The prepared-answer assistant belongs to a later phase; no placeholder booking buttons are presented as working features. Unconfirmed durations, prices and formats are not published.

Run public browser checks against a running development server:

```bash
npx playwright test tests/browser/commercial.spec.ts tests/browser/hero-responsive.spec.ts
```

These public checks do not register users or require a test database. The admin/auth browser suites below have separate database requirements.

## Immediate contact: phase 3

Every commercial public page includes a persistent WhatsApp link to `https://wa.me/5491130745282` with a message for its service. The home, About and Contact pages use a general greeting. Public navigation and inline contact actions offer WhatsApp too. Opening WhatsApp only prepares a message: the visitor must send it. Email and telephone links remain available; the legacy admin preview retains its email navigation and does not display the floating commercial contact.

Google Calendar uses Lisi's public appointment-booking page, not a custom calendar API or OAuth integration. Create the booking schedule in Lisi's Google Calendar, configure her availability, duration and timezone, then copy its public booking URL. Account eligibility and real availability must be confirmed in Google Calendar.

Set this optional **public** variable in the deployment environment or untracked `.env.local`:

```text
NEXT_PUBLIC_GOOGLE_CALENDAR_BOOKING_URL=https://calendar.google.com/calendar/appointments/schedules/YOUR_REAL_SCHEDULE_ID
```

Accepted formats: HTTPS `calendar.google.com/calendar/appointments/schedules/<id>` and Google's short booking links `calendar.app.google/<id>`. Use the real URL, not the example. Rebuild/redeploy after changing a `NEXT_PUBLIC_` variable. No password, API key or private calendar URL belongs here. Missing or invalid configuration hides the **Agendar reunión** button while keeping WhatsApp available. Booking is not operational until Lisi supplies and verifies her real link. A click is not a confirmed reservation.

Link and rendered-component checks run with `npm test`. Run `npx playwright test tests/browser/contact.spec.ts tests/browser/commercial.spec.ts tests/browser/hero-responsive.spec.ts` against the configured server to verify actual mobile layout and routes. The subsequent authorized security update pins Next.js and `eslint-config-next` to 16.5.3 and patches transitive `cross-spawn` to 7.1.2; the production build now passes without a security bypass. The post-update audit still reports 12 moderate advisories, with no high or critical advisories; this is not a zero-vulnerability claim.

## Initial diagnosis: phase 4

Public contact actions now link to `/reunion-inicial`, presented as a free initial meeting before the paid diagnosis and subsequent service proposal. `/diagnostico-inicial` permanently redirects (308) to the new route. Events instead offers **Solicitar propuesta para mi evento**, opening WhatsApp with a proposal request until its separate form is implemented. The regular **Escribir por WhatsApp** action remains available. Its twelve questions follow Lisi's supplied questionnaire, with shared browser/server Zod validation, optional organization fields for individuals, mandatory international WhatsApp, optional email, and a privacy acknowledgement. The shadcn form uses React Hook Form and presents one page with three semantic sections: **Tus datos**, **Qué necesitas**, and **Privacidad y envío**. Select a WhatsApp country/prefix and enter the number separately; **Otro país / prefijo** allows another calling code. The API still receives one normalized international number. Controls remain disabled until hydration and the form uses POST rather than putting answers in a URL. Failed submissions preserve entered values; retries of unchanged answers retain the request identity.

The server integration is prepared for durable PostgreSQL receipt followed by Resend email to `lisigonzalez59@gmail.com`. **This does not activate email delivery automatically.** Missing setup fails closed. A saved request and a provider-accepted email are distinct statuses; neither claims inbox delivery. After receipt, the visitor sees **¡Gracias! Recibimos tu solicitud de reunión inicial.** and can choose **Coordinar por WhatsApp**, review the prepared summary and send it themselves. A saved inquiry is not a reserved meeting. This form does not embed a calendar or require a booking provider; the future scheduling integration is deferred. No automatic WhatsApp delivery is implemented.

Before activation, configure server-only `DIAGNOSIS_SITE_URL`, `DATABASE_URL`, `RESEND_API_KEY` and `DIAGNOSIS_FROM_EMAIL`, verify the sender, review the explicit additive schema, and follow [the operational guide](docs/initial-diagnosis.md). Do not apply schema changes or retry real messages without reviewing the target environment. No real email or production migration was executed during implementation. Data retention, access arrangements and a real end-to-end delivery test must be agreed before production use; never put credentials in chat or public `NEXT_PUBLIC_` variables.

Diagnosis tests are included in `npm test`. PostgreSQL integration requires a disposable `TEST_DATABASE_URL` and uses isolated test state; absent configuration is a skip, not a successful database test. Browser checks are in `tests/browser/diagnosis.spec.ts`; the former Next.js security build blocker is resolved, but a successful build does not establish real PostgreSQL or email delivery.

## Guided assistant: phase 5

The public floating contact includes a separate **Asistente** launcher beside the existing WhatsApp access. It opens a guided FAQ/contact panel, not a generative chat: visitors select from 18 approved questions or use the **Otra consulta** handoff. Unconfirmed coaching/workshop durations, participant capacity, pricing details and art availability are deferred to Lisi rather than invented. No AI provider, account or new dependency is required.

The short consultation flow collects name, optional organization, country, need and mandatory international WhatsApp, with optional email, matching the shared API validation. It uses the phase-4 diagnosis validator and POST endpoint, with privacy acknowledgement, a review step and an explicit send action. Opening the panel, selecting a question or reviewing answers does not submit personal data. Failed submissions preserve data for retry, and provider acceptance is distinguished from durable receipt and inbox delivery. No conversation or form data is stored in localStorage or analytics.

WhatsApp and the full diagnosis link remain available without finishing the brief form. A booking action appears only for the validated `NEXT_PUBLIC_GOOGLE_CALENDAR_BOOKING_URL`; otherwise scheduling is referred to WhatsApp. The widget is limited to public commercial pages and is not added to admin/auth or the legacy editor preview.

Content and capture helpers live in `src/modules/assistant/`; the interface reuses the installed Sheet and form primitives. Tests are included in `npm test`, and browser scenarios are prepared in `tests/browser/assistant.spec.ts`. The production build passes after the security update; assistant activation, real PostgreSQL and email delivery still require their separate operational checks. The feature specs and evidence are tracked in `odd/tasks/guided-assistant.md`.

## Run locally

```bash
npm install
```

Create `.env` (or `.env.local` for local overrides) manually, do not commit either file, and set these server-only variables:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Connection URL for a dedicated PostgreSQL database; use the TLS settings required by your provider in production |
| `BETTER_AUTH_URL` | `http://127.0.0.1:3100` locally; the exact HTTPS origin in production |
| `BETTER_AUTH_SECRET` | A random secret of at least 32 characters |
| `ADMIN_EMAILS` | Comma-separated exact email addresses permitted to register and access `/admin`; empty denies everyone |

Generate a secret locally, never paste it into chat:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Preview the authentication schema changes, inspect the SQL, then explicitly apply them to the intended database:

```bash
npm run auth:migrate
npm run auth:migrate -- --apply
npm run dev -- --hostname 127.0.0.1
```

`npm run dev` and `npm start` explicitly use port **3100**. Production startup requires `npm run build` first. If port 3100 is occupied, free it before starting another instance; do not rely on automatic port selection. An explicitly supplied `--port` argument can still override the default for isolated tests.

`auth:migrate` loads `.env`, then optional `.env.local` overrides; existing shell variables take precedence. It does not change the database unless `--apply` is supplied. `--help` describes the command. Review and back up an existing database before applying migrations; application startup never migrates automatically.

Use `http://127.0.0.1:3100` consistently with the local `BETTER_AUTH_URL` above. The development config explicitly allows `127.0.0.1` for Next.js dev resources; this does not relax Better Auth's trusted origin checks. Open `http://127.0.0.1:3100/register` to create an authorized account, then `/sign-in` to log in. `/admin` and `/admin/preview` validate sessions and the current email allowlist on the server. Registration and sign-in endpoints enforce the allowlist too. Changes to server environment variables require restarting the server. Keep the same host and port: browser content storage is origin-specific.

### Authentication behavior and limits

- `/sign-in` and `/register` adapt the official shadcn `login-03` block to the existing Base UI `base-nova` preset. No `/login`, social-login or password-reset routes are provided.
- Registration requires name, email and an 8–128-character password. Confirmation is checked in the UI and is not stored. Better Auth hashes passwords and stores users, accounts and sessions in PostgreSQL.
- Sessions last seven days with daily renewal during activity. Cookie session caching is disabled. Logout revokes the current session, not every device.
- An account outside `ADMIN_EMAILS` is denied access even with an otherwise valid session. There is no first-user-admin shortcut and no client-selected administrative role.
- Database-backed rate limits are enabled: 10 sign-in attempts and 5 registration attempts per minute. Until a trusted deployment proxy is configured, no client IP headers are trusted and clients share per-endpoint limits. Configure a real trusted ingress before production; never blindly trust incoming `X-Forwarded-For`.
- Forms are disabled until hydration, preventing an early native GET submission of credentials. JavaScript is required for authentication UI.
- **Production limitation:** email verification, invitations, password recovery and MFA are not implemented. An allowlist does not prove ownership of an email address. Do not expose registration publicly without addressing that limitation and reviewing deployment security.
- Content in IndexedDB is origin-wide, not partitioned by account. Logout does not delete local drafts or images. Do not treat the local editor as per-user or confidential server storage.
- Missing configuration or database failures fail closed; the auth API reports a generic service-unavailable response.

## Edit content

1. Open **Contenido** (its submenu starts collapsed), choose **Landing**, **Coaching**, **Talleres**, **Eventos**, **Transición de carrera**, **Sobre mí**, **Contacto**, **Reunión inicial**, **Navbar** or **Footer**, then select an element in the preview or the picker in the right panel's selected-element header. Use the previous/next arrows above it to move between elements.
2. Edit text, links, typography or image settings. The image panel shows a thumbnail of the selected image before the upload controls; it updates when you edit its alternative text or choose a replacement. Draft changes save automatically; the status message confirms completion.
3. Use the device controls to inspect widths 1440, 768, 390, 375 and 320 pixels.
4. Select **Aplicar local** to update the public pages in this browser. The preview link opens the selected page. Initial-meeting presentation text is editable; existing `diagnostico-inicial` editor/slot identifiers are retained to preserve local drafts, while the preview link uses `/reunion-inicial`. Previously saved custom copy is not overwritten by new defaults. Its form fields and submission behavior are not content settings, and the form is disabled in the editor preview.

Draft changes are not applied automatically. Images are converted to WebP in the browser, limited to 2400 pixels on their longest side and 10 MB, then stored locally. Supported source types: JPEG, PNG, WebP and AVIF. Upload failures retain the previous image.

The dashboard uses `dashboard-01`'s native `SidebarProvider`, inset sidebar, `SidebarInset` and header trigger, with the existing preview and editing controls in place of demo analytics, charts and tables. The sidebar is 288px wide when expanded and uses a compact icon rail when collapsed. No demo chart or table dependencies are required.

**Personalización** changes only the admin colors, not the public brand. Below 768px, the header navigation button opens shadcn's mobile sidebar; below 1024px, the editing button opens the editing sheet. The desktop sidebar animates between full navigation and a compact icon rail. The icons keep the same vertical positions in both sidebar states and remain keyboard-accessible and labeled; selecting **Contenido** from the rail expands the sidebar and its submenu. The **Contenido** submenu also animates when opening and closing; reduced-motion preferences disable these transitions. Hidden submenu items cannot receive keyboard focus.

## Important limits

- `/admin` and its preview require an authorized Better Auth session. The content editor remains local-only, not a production publishing system.
- Changes do not reach other devices or visitors. Clearing site data deletes local drafts, applied content, images and theme preferences; there is no server backup.
- Storage errors are displayed. A draft that cannot be loaded must not be overwritten through the editor.
- `/admin/preview` is the editor's same-origin iframe; it is not a separate publishing destination.
- The dashboard shell follows shadcn `dashboard-01`, adapted to Lisi branding and the existing local editor. Its preview card and 320px editing panel retain the selected-element controls and image thumbnail; the block's demo metrics and tables are intentionally omitted. This is a content editor, not a layout editor.

## Checks

```bash
npm test
npm run typecheck
npm run lint
```

Integration checks use the real Better Auth public handler against PostgreSQL when `TEST_DATABASE_URL` is supplied. Each integration run creates and removes its own unique schema. Use a disposable test database with schema creation privileges, never a production URL:

```bash
TEST_DATABASE_URL=postgresql://test-user@127.0.0.1:5432/lisi_test npm test
```

Without `TEST_DATABASE_URL`, the PostgreSQL integration case is explicitly skipped; unit and migration-CLI checks still run.

Browser checks use Playwright with installed Microsoft Edge and fresh contexts for browser-local content. Use a **fresh disposable PostgreSQL database** for each browser suite, migrate it, and start the app with that database, a test secret, the exact test origin, and `ADMIN_EMAILS=browser-admin@example.com,editor@example.com`. Never run browser registration tests against a personal or production database. The auth test creates `browser-admin@example.com`; editor fixtures use `editor@example.com` (override using `PLAYWRIGHT_ADMIN_EMAIL` and `PLAYWRIGHT_ADMIN_PASSWORD`). These are test identities, not built-in application accounts.

To leave another development server untouched, set `AUTH_TEST_BUILD=1` for the test server to use `.next-auth-test` and choose a different port:

```bash
# Set DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL and ADMIN_EMAILS
# for the disposable browser database before these commands.
npm run auth:migrate -- --apply
AUTH_TEST_BUILD=1 npm run dev -- --hostname 127.0.0.1 --port 3117
# In another terminal:
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3117 npm run test:browser
```

The default browser origin is `http://127.0.0.1:3100`. Shell examples use POSIX environment assignment; in PowerShell set `$env:VARIABLE = 'value'` before the command. No production build is required by browser checks.

## Implementation map

| Path | Responsibility |
| --- | --- |
| `src/modules/content/` | Content catalog, validation, storage, image optimization and shared page rendering |
| `src/modules/admin/` | Editor panels, state, dashboard and client preview |
| `src/lib/auth*.ts`, `src/modules/auth/` | Better Auth configuration/client, exact email authorization and server access gates |
| `src/app/(auth)/`, `src/components/*-form.tsx` | login-03 sign-in and registration UI |
| `src/app/api/auth/[...all]/` | Official Better Auth Next.js handler |
| `scripts/auth-migrate.ts` | Read-only schema planning and explicit migration application |
| `src/app/admin/preview/` | Same-origin interactive preview |
| `tests/content/`, `tests/admin/`, `tests/browser/` | Public API, editor state and browser regressions |
| `odd/tasks/admin-content.md` | Requirements and verified progress |
# lisi
