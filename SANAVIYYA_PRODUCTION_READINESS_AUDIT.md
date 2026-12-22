# SANAVIYYA Production Readiness Audit

**Audit date:** 16 November 2026  
**Repository examined:** `C:\Users\hp\OneDrive\Desktop\misc`, branch `main`, working tree snapshot at audit time  
**Decision:** **Not ready for public production launch.** Resolve the payment verification flaw and patch affected dependencies first; then establish deploy, data recovery, and release evidence.

## Scope, method, and limits

This is a static repository audit of the current working tree. I inspected the frontend and backend manifests and lockfiles, route and module structure, security and database code, upload/auth/payment flows, representative UI and service code, deployment files, and tests/maintenance scripts. I did not run the application, build, test suite, migrations, cleanup scripts, or any database operation. No existing source files were modified.

The working tree was already substantially changed before this audit: **257 tracked files changed, including 107 deletions, plus 8 untracked paths**. The deleted files include prior deployment/status reports, the old public route pages, and a backend environment config module. New public and HOD files are also present. Therefore findings describe the checkout as it exists now, not an assumed clean commit; deployment should be based on a reviewed, reproducible commit.

Production services, credentials, DNS, deployed headers, database contents and indexes, backup jobs, and actual user journeys were not accessible. Local ignored environment files exist; their values were not printed or included in this report. Online dependency audit requests failed because the registry host could not be resolved. I checked the lockfile versions against the cited upstream advisories, but this is not a full dependency-tree audit.

Severity meanings: **Critical** can allow remote compromise or major data/money impact; **High** can materially compromise privileged access, payments, or service availability; **Medium** is a meaningful but narrower security, integrity, reliability, or privacy risk; **Low** is limited impact or defense-in-depth.

---

## 1. Executive Summary

SANAVIYYA is a substantial school/institution portal, not the Vite scaffold described by the README. It has a Next.js App Router frontend, an Express/Mongoose API, role-specific screens for administrators, students, parents, faculty, HODs and institutions, and modules for academics, attendance, examinations, payments, assignments, events, CMS, notifications, and more. The backend is organized by domain and includes Joi validation, JWT authentication, password hashing, role checks, OTP flows, upload filters, security headers, and some database indexes.

The design has useful foundations, but production readiness is blocked by concrete code and release-evidence gaps:

1. **Payment verification does not bind the client-supplied Razorpay order ID to the order stored on the local payment record.** A valid signature for a different order can be submitted against another owned pending payment, which can then be marked paid and issue a hall ticket. The Stripe branch checks only that a signature string exists; it does not verify it with Stripe.
2. **Locked dependencies include versions in current security advisory ranges:** Next.js 15.5.25, Mongoose 8.24.4, and Multer 2.4.0. Applicability varies by advisory and code path, but they should be patched before launch.
3. **ADMIN password login explicitly bypasses the email-OTP second factor.** The highest-privilege accounts have no enforced MFA in the login path.
4. **Authentication tokens are stored in browser localStorage, and the frontend logs the full login response.** That response contains the session token.
5. **An operations script prints the full MongoDB connection URI and writes a local audit file containing personal data.** The script was not run; it should be fixed before anyone runs it against a real database.
6. **There is no verifiable backend production deployment, CI pipeline, automated backup/recovery plan, or integrated test command in the repository.**
7. **The checkout is not release-reproducible until the extensive pre-existing changes and deletions are reviewed and committed deliberately.**

**Overall score: 41/100.** This is the arithmetic mean of the category scores in section 15. It does not mean a launch is acceptable: the High/Critical findings are release gates.

### Immediate implementation order

1. Correct payment-to-order binding and disable/fix unverified Stripe verification.
2. Upgrade Next.js to a patched 15.5.x release or newer supported stable release, Mongoose to at least 8.24.7, and Multer to at least 2.5.0; rerun a full online dependency audit.
3. Require MFA for all ADMIN accounts; remove token logging and move away from localStorage token storage.
4. Fix operational audit-script secret/PII exposure; add a safe, reviewed maintenance runbook.
5. Complete route/resource authorization review and confirm the single-institution assumption.
6. Add tests and CI for payment, authentication, authorization, file access, and critical student/parent workflows.
7. Establish production runtime configuration, monitoring, backups, restore testing, and rollback.
8. Verify the public UX/content, accessibility, performance, and launch checklist against the production deployment.

---

## 2. Project Overview

The codebase implements an institutional public site and authenticated portal. The frontend currently contains **83 App Router page files** grouped by role and workflow. The backend contains **41 Mongoose model files** and domain modules for users/authentication, institutions, academics, students, faculty, parents, attendance, leaves, exams, payments, events, assignments, mentorship, development, discipline, CMS/downloads, analytics, and notifications.

The public page in the current checkout is a static Sanaviyya landing page with a hero carousel and institutional content. The portal is a client-heavy React application that calls the Express API. Socket.IO is used for user-targeted notifications. No production database was inspected, so actual users, data volume, duplicate records, index state, payment state, and retention behavior remain unknown.

---

## 3. Existing Technology Stack

| Area | Repository evidence |
|---|---|
| Frontend | Next.js 15 App Router, React 19, TypeScript plus JavaScript, Tailwind CSS 4, Axios, Socket.IO client, Lucide icons, Sharp. Versions are declared in `frontend/package.json`; resolved versions come from `frontend/package-lock.json`. |
| Backend | Node.js/CommonJS, Express 4, Mongoose 8, MongoDB, Joi, jsonwebtoken, bcryptjs, Multer, Helmet, CORS, express-mongo-sanitize, express-rate-limit, Nodemailer, Socket.IO. |
| Persistence | MongoDB collections mapped by Mongoose models; ObjectId references, schema validation, timestamps, soft-delete/status fields, and declared indexes. |
| Payments | Razorpay REST order creation and HMAC verification/webhook handling; Stripe/manual/bank transfer values also appear in payment schemas and service logic. |
| Deployment hints | Frontend has `frontend/vercel.json`; no backend Docker, process, container, or hosting manifest was found. |
| Root scripts | The root workspace includes the frontend only. Root build/start delegate to Next.js; backend scripts live separately. |
| Documentation drift | `README.md` still says React/Vite/Tailwind and describes the backend as an architecture shell. It does not describe the current Next/Mongoose application. |

No API OpenAPI/Swagger specification, database migration framework, or CI workflow was found.

---

## 4. Current Architecture Analysis

### Frontend

The frontend uses route groups for admin, auth, faculty, HOD, institution, parent, student, and public routes. Shared layouts/components, typed service modules, a central Axios client, auth context, and reusable portal components provide a useful structure. The UI is primarily client-side for authenticated features; server-side authorization still has to remain authoritative.

The current public layout imports new `components/public` files and the home page uses a new static design. The old public routes for about, academics, contact, downloads, examination, and institutions are deleted in the current working tree. The header/footer now link to same-page anchors, but the current homepage only declares `welcome` and `updates` IDs; About, Academics, Articles, and Contact links have no matching targets. Several visible home metrics render as em dashes.

### Backend

The API uses a reasonable controller/service/model split under domain modules. Route handlers combine `requireAuth`, `requireRole`, and Joi schema middleware, with coverage varying by endpoint. A global error handler normalizes common Mongoose errors. Auth also checks the database on each request, allowing inactive/deleted accounts to be rejected.

Routes are mounted under both `/api` and the root for compatibility. There is no version prefix. The global limiter is installed once on `/api` and again for all requests, so API requests are counted twice. Startup begins listening before the asynchronous Mongo connection has completed; the health endpoint returns 503 while Mongo is not ready, but traffic may still reach the API during startup.

### Service boundaries and background work

Email is sent synchronously through Nodemailer in request flows. There is no job queue or scheduler configured. This can extend request latency and make email delivery/provider outages affect user journeys. Socket.IO supports user rooms, but connection recovery is configured to skip authentication middleware; a recently deactivated user may therefore resume a recovered socket for the configured recovery window.

---

## 5. Frontend Audit

### Architecture and integration

- **Strengths:** Next.js App Router, role-separated route groups, shared portal layouts, typed domain service modules, a central Axios client, auth context, loading UI in representative screens, and API 401 handling.
- **Maintainability gap:** TypeScript has `strict: false` with only null checks enabled; JavaScript and TypeScript coexist. Across 83 page files, form, error, loading, and data-refresh behavior needs a route-by-route consistency review.
- **API integration:** the Axios client adds bearer auth and clears local session state on 401. Production API URL is controlled by a public build-time variable with a localhost fallback. A missing Vercel build variable would send browser requests to localhost.
- **Auth state:** token and user data are persisted in localStorage. This exposes a bearer token to any successful same-origin script injection; a one-day JWT increases the theft window. The login method also logs the full response to the browser console, which includes the token.
- **Registration:** the current frontend `/register` route redirects to login, while the backend blocks public registration. This is coherent for invite/admin-managed enrollment, but the product should explicitly treat self-registration as unavailable and make the enrollment route clear.
- **Static content:** public metrics show placeholder dashes. Public content is hardcoded in the page rather than loaded from the available CMS API. Confirm all copy and metrics before launch.
- **Responsive/accessibility evidence:** responsive Tailwind breakpoints are common in the inspected layouts. The public carousel includes alt text, keyboard arrows, pause controls, ARIA labels, and reduced-motion handling. This is positive source evidence, not a WCAG audit; keyboard traversal, contrast, focus, screen-reader output, zoom, and mobile/tablet rendering still need manual checks.
- **SEO:** root metadata, Open Graph/Twitter metadata, organization JSON-LD, and a robots route exist. Robots advertises `/sitemap.xml`, but no sitemap route/file was found. Confirm canonical host and metadata against the actual production domain.

### Findings

| Finding | Severity | Evidence and action |
|---|---|---|
| Session token logged to browser console | Medium | `frontend/src/context/AuthContext.tsx:115-145` logs the login response; remove before release and prohibit logging auth payloads. |
| LocalStorage bearer token | High | `frontend/src/utils/token.ts:27-47` and `frontend/src/api/axios.js:15-22`. Prefer a server/BFF session with Secure, HttpOnly, SameSite cookies, short session lifetime, refresh rotation, CSRF protections, and explicit revocation. |
| Broken same-page nav targets | Medium | `frontend/src/components/public/Header.tsx:8-15`, `Footer.tsx:6-13`, versus current IDs in `frontend/src/app/(public)/page.tsx\). Add the intended section IDs or remove/retarget links. |
| Placeholder institutional metrics | Medium | `frontend/src/app/(public)/page.tsx:76-138`. Replace with approved values or remove the metrics before public release. |
| No sitemap implementation | Low | `frontend/src/app/robots.ts:21` points to sitemap.xml, but none is generated in the checked-in routes. Add a sitemap route or remove the advertised path. |

---

## 6. Backend Audit

### Architecture and API design

- Domain modules keep controllers, services, models, validators, and routes largely together.
- API response envelopes are present in many endpoints, but error mapping and response shape are not uniform across all controllers.
- API routes lack versioning and are mounted twice for compatibility.
- Joi validation is implemented and strips unknown body fields when used. Some endpoints, including parent OTP endpoints, do not use a route-level validator. Inventory every write route and validate body, query, and path input consistently.
- The global error middleware handles cast, validation, duplicate-key, and production 500 errors. Controllers also catch errors independently, sometimes returning raw provider/database messages; standardize errors and redact logs.
- Health is database-aware in `backend/src/routes/index.js`, but the platform's liveness/readiness probes, external availability, and actual uptime are unverified.
- No request correlation IDs, structured logging, metrics, tracing, alert rules, or API documentation are configured.
- Password reset and email flows are synchronous; no durable retry queue or dead-letter handling was found.

### Findings

| Finding | Severity | Evidence and action |
|---|---|---|
| Global limiter applied twice to API paths | Medium | `backend/src/app.js:52-59`; mount one shared limiter once at the canonical API prefix and use separate policies for public/auth/payment endpoints. |
| Rate limit store is process-local | Medium | `backend/src/middleware/rate-limit.middleware.js:10-29` uses the library default store. Limits reset per process/restart and do not coordinate across replicas. Use a shared store such as Redis and verify trusted-proxy IP handling. |
| Oversized JSON and raw-body memory | Medium | `backend/src/app.js:25-32` accepts 25 MB JSON and retains a string copy of each parsed body. Restrict raw-body capture to the payment webhook and use small JSON limits for ordinary API calls. |
| Proxy trust depends on topology | Needs verification | `backend/src/app.js:17` trusts one proxy hop. Confirm the deployment chain and prevent direct access that could make client-IP rate limiting spoofable. |
| Startup not gated on database readiness | Medium | `backend/src/server.js:38-48` calls connect without awaiting it before listening. Start serving only after required services are ready, or explicitly gate all non-health routes. |
| Multi-institution scope is disabled | High if multi-tenant | `backend/src/middleware/auth.middleware.js` documents institution-scope middleware as a pass-through for the single-institute architecture. This is acceptable only while the service is truly single-institution. Restore verified tenant scoping before onboarding another institution. |

---

## 7. Database Audit

### Schema and query design

There are 41 Mongoose model files with references between users, profiles, institutions, classes, subjects, exams, attendance, assignments, payments, and other records. Many models declare compound or single-field indexes; role, exam-registration, exam-result, and attendance models have useful uniqueness/index declarations. Mongoose references do not by themselves provide foreign-key integrity or cascade rules.

Pagination helpers cap normal page size at 100, and many list services use sort/skip/limit. Coverage is not universal: some list services can still return whole collections when called without pagination, and large offset pagination becomes more expensive as data grows. Actual query plans and index usage require production-like data and database access.

Some business operations use Mongo transactions in student service flows, but payment settlement and related registration updates are not wrapped as one transaction. If payment is saved successfully and the registration update fails, records can diverge. The Razorpay webhook returns early when a payment is already marked successful, before repairing the registration state, so replay alone does not necessarily heal that split.

### Findings

| Finding | Severity | Evidence and action |
|---|---|---|
| Event registration duplicate prevention missing | Medium | `event-registration.model.js` declares no unique index; `event.service.js` creates records directly. Add the correct deduplication key (for example event plus user/email) and enforce it with a unique database index. |
| No migration/versioned schema process | High operational risk | No migrations directory/tool or deployment migration command was found. Establish ordered, reversible migrations and test index changes against production-sized data before relying on schema declarations. |
| Production index state unverified | Needs verification | Mongoose schema declarations do not prove indexes exist in MongoDB. Compare deployed indexes to model declarations and plan safe index builds. |
| Backup and restore plan absent | Not implemented in repository | No scheduled backup, retention, encryption, restore drill, or RPO/RTO runbook was found. Configure managed Mongo backups and test restoration. |
| Retention/archival policy absent | Not implemented | OTP/reset tokens have TTL indexes; durable student, email-event, notification, enquiry, attendance, and payment data have no repository-level retention/archival policy. Define retention and deletion workflows. |
| Query/index hot spots need profiling | Needs verification | Run explain plans and load testing on attendance, analytics, exam results, students, payment history, and notification feeds after production data sizing. |

---

## 8. Security Audit

### High and critical findings

| ID | Severity | Confirmed or conditional issue | Required fix |
|---|---|---|---|
| SEC-1 | **High** | `backend/src/modules/payments/payment.service.js:314-405` locates a local payment, then validates a client-supplied Razorpay order/payment/signature. The HMAC proves a Razorpay order/payment pair but the code does not require that the supplied order ID equals the local payment's stored gateway order ID. A user with two pending exam payments could submit a valid signature from one paid order against the other owned pending transaction and trigger SUCCESS/hall-ticket processing. | Require exact order-ID equality against the local payment before HMAC verification; bind payment ID, local amount/currency, registration, and provider status; reject replay/mismatch; add regression tests for cross-order reuse. |
| SEC-2 | **High** | The Stripe branch in `payment.service.js:428-440` checks that a Stripe secret exists and a signature string is non-empty, then sets SUCCESS. It does not verify a Stripe signature or query Stripe. Stripe appears in payment schemas and Joi enums, so the branch should not be reachable in a production feature until real verification exists. | Disable Stripe in enum/route until implemented; then verify provider webhook signature and server-side payment intent amount/currency/status. Never accept an arbitrary signature string. |
| SEC-3 | **Critical upstream advisory; exploitability conditional** | Lockfile resolves Next.js 15.5.25. Vercel's advisory lists Next versions through 15.5.27 as affected by a critical unauthenticated image-optimization RCE on glibc Linux when SVGs are used; patched release is 15.5.28. The advisory documents Sharp >=0.35.5 as a workaround, and this lockfile includes Sharp 0.35.5, but the actual production runtime/image path is unknown. Next 15.5.29 also includes later image-optimization security fixes. | Upgrade the 15.5 line to 15.5.29 or later patched stable release, lock it, then audit the complete dependency tree and verify deployed runtime. Sources: [Next.js RCE advisory](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw), [15.5.29 release](https://github.com/vercel/next.js/releases/tag/v15.5.29). |
| SEC-4 | **High** | Lockfile resolves Mongoose 8.24.4. Upstream CVE-2026-125117 affects Mongoose 8 versions below 8.24.7. It covers inherited-property handling in hydration, setting, and update merging; the upstream advisory describes process-wide denial of service and shared schema-state changes when attacker-controlled object paths reach affected APIs. | Upgrade to Mongoose 8.24.7 or later patched 8.x. Review Mixed paths and every request-to-Mongoose object/update flow. Source: [Mongoose CVE-2026-125117 advisory](https://github.com/advisories/GHSA-8332-j7wj-wjw4). |
| SEC-5 | **High upstream advisory; current trigger mitigated** | Lockfile resolves Multer 2.4.0, below the 2.5.0 patch for CVE-2026-113872. The advisory's specific crash requires an asynchronous fileFilter; inspected project file filters call back synchronously, so that trigger is not present in the current implementation. | Upgrade to 2.5.0 or later and keep upload filters synchronous unless the patch is present. Source: [Multer CVE-2026-113872 advisory](https://github.com/expressjs/multer/security/advisories/GHSA-q7qp-rjg7-q26m). |
| SEC-6 | **High** | `auth.controller.js:283-303` explicitly excludes ADMIN from the 2FA branch; admin gets a direct JWT after password verification. | Enforce MFA for all ADMIN accounts, preferably phishing-resistant TOTP/WebAuthn; add break-glass accounts with controlled recovery and audited use. |
| SEC-7 | **High operational exposure if run** | `backend/scripts/run_readonly_audit.js:7-9` prints the full MONGODB_URI, which commonly contains database credentials. The same script reads all collections and writes `audit_output.json` with usernames, emails, student/faculty/parent fields, and other personal data; it has no production guard. This script was not run during the audit. | Remove URI logging; use a least-privilege read-only account; default to synthetic/staging data; redact/minimize report fields; encrypt and strictly control any export; require explicit target confirmation and retention/deletion controls. |
| SEC-8 | **High** | Session token is in browser localStorage and the full login response is logged by AuthContext. A same-origin script injection or copied console logs can expose a bearer credential. JWT lifetime defaults to one day and there is no refresh/revocation/version claim. | Remove response logging immediately. Move session handling to Secure/HttpOnly/SameSite cookies or a BFF session; add short access lifetime, rotation/revocation, password-reset session invalidation, CSP, and CSRF controls for cookie auth. |

### Other security controls and gaps

| Control | Evidence-based status |
|---|---|
| Password hashing | bcryptjs cost 12 is implemented in `backend/src/shared/utils/password.js`. Good code evidence; verify passwords created by every import/seed path use it. |
| JWT startup secret | Production startup requires a JWT secret of at least 32 characters and Mongo URI. Development has a predictable fallback; never expose development/staging with that fallback. Production key rotation and storage remain unverified. |
| OTP | Six-digit cryptographic random code, hash-at-rest, 10-minute expiry, five failed attempts, cooldown, and TTL index exist. The hash is unsalted SHA-256, which is brute-forceable after database theft because of the small OTP space; use a keyed HMAC or per-record salt and short retention. Rate limiting must also be distributed. |
| Password reset | Random 32-byte reset token is stored hashed and expires in 30 minutes. The reset path updates the password but does not invalidate existing JWT sessions, and update/use marking is not transactional. Revoke sessions and atomically consume the reset token. |
| Parent account enumeration | Parent login OTP endpoints return distinct 404 and verification/status responses for unknown/unverified accounts in `auth.controller.js:701-800`. Return a generic response and use uniform timing to reduce enumeration. |
| Authorization / IDOR | Role middleware and parent-to-student checks exist; file access checks model ownership. The payment verifier has the order-binding issue above. Complete a route-by-route resource-scope review; roles alone are not sufficient proof of ownership. |
| NoSQL injection | Mongo input sanitizer and Joi validation are mounted. Coverage varies by route; the Mongoose advisory above remains relevant. Validate query/params as well as bodies and reject dangerous object paths rather than relying only on sanitization. |
| XSS / CSRF | React output encoding is the default frontend behavior. No HttpOnly cookie session currently exists, so classical cookie CSRF is not the primary session risk; XSS/localStorage theft is. CMS rich text rendering and production CSP still require review. |
| CORS / headers | Helmet and a production origin allow-list exist. CORS includes hard-coded Vercel deployment URLs and local origins; trim these to the exact production domain(s). Verify frontend CSP/HSTS and deployed headers. |
| Rate limiting | Login, OTP, reset, and global limits exist, but default storage is per process. Do not treat this as brute-force protection across replicas or IP-rotating attackers. |
| Upload security | Extension allow-lists, blocked SVG/HTML/script extensions, request size caps, private signed downloads, and profile-photo MIME/extension checks exist. No file signature sniffing, malware scanning, quarantine, object storage, or retention controls were found. |
| Signed file URLs | Files are checked against ownership models and use a dedicated file-purpose token. Tokens are placed in query strings and expire after one hour; shorten lifetime and use a delivery design that avoids URL/referrer/log leakage. |
| Socket revocation | Socket handshake checks JWT and current user status, but recovery uses `skipMiddlewares: true`; define how quickly deactivated users must lose socket access and re-check identity on recovery if immediate revocation is required. |
| Secrets in Git | `.env` files are ignored and not tracked in this checkout. This does not prove secret rotation, production secret-manager configuration, or absence of secrets in historical Git commits. |

---

## 9. Performance Audit

No application-level benchmarks, tracing, real database query plans, or load tests were run. Static evidence identifies the following work:

- Next image optimization is configured and the public hero uses Next Image. Existing public assets include several large JPEG files around 7.7–9.9 MB; determine whether they are referenced, compress to AVIF/WebP, and keep only optimized source assets in deploy artifacts.
- `express.json` accepts 25 MB and copies raw request bodies. Reduce JSON limits and capture raw bytes only on the Razorpay webhook.
- Pagination caps list page size at 100 in the shared helper, but some services can return unpaged results and large skip offsets remain expensive. Add cursor pagination for high-volume history feeds and add compound indexes from measured query plans.
- Every authenticated API request performs database account checks; profile roles also perform profile lookups. This supports rapid deactivation but adds Mongo round trips. Measure before caching; preserve revocation guarantees.
- SMTP calls happen synchronously in request handling. Move durable email delivery to a queue with retry/backoff and idempotency.
- There is no cache/CDN policy, API compression configuration, bundle budget, load profile, or resource utilization monitoring in the repository. Validate cacheability and payload size with production-like workloads.
- Local disk upload storage will not scale safely across ephemeral/multiple API instances. Use persistent object storage with signed access and lifecycle policies.

---

## 10. Testing & QA Audit

Only one checked-in file exists under `backend/tests` (`cors.test.js`). Backend `package.json` has no test script. Frontend has a lint script but no visible unit/E2E test setup. Many `test*`, QA, and audit scripts are present under `backend/scripts`, but they are not integrated into package scripts or CI. Several scripts can connect to or mutate a database and must only run against controlled fixtures. No tests/build were run for this audit.

### Critical user journeys to automate before release

1. ADMIN login with enforced second factor, recovery, logout, password reset, and deactivation/session revocation.
2. Student account invitation/setup, email verification, password creation, login, profile, and photo upload.
3. Parent OTP request/verify, linked-child authorization, and attempts to access an unlinked child's profile/resources.
4. Faculty attendance marking, assignment creation/submission/grading, marks entry, and HOD review.
5. Exam creation/publication, registration, payment-order creation, successful/failing/duplicate/replayed webhook and callback, and hall-ticket issuance.
6. Student results publication/withholding and parent-safe results visibility.
7. File upload validation, private download authorization, signed-token expiry, path traversal, and cross-role access.
8. Admin CRUD and bulk actions, plus audit trail and rollback behavior.
9. Notifications and Socket.IO reconnect after account suspension.
10. Public navigation, mobile menu, contact/enquiry form, SEO robots/sitemap, and 404 behavior.

### Recommended stack-fit tools

- Backend unit/integration/API: Node test runner or Jest/Vitest plus Supertest and a disposable MongoDB replica set for transaction cases.
- Frontend component/unit: Vitest/Testing Library.
- End-to-end: Playwright on production-like build, with role-specific seeded fixtures.
- Accessibility: axe-core/Playwright plus manual keyboard and screen-reader review.
- Performance: k6 or Artillery for API journeys; Lighthouse/Web Vitals for public pages.
- Security/dependency: online npm audit/Dependabot or OSV scanner, secret scanning, auth/authorization regression tests, and upload fuzzing.

---

## 11. DevOps & Infrastructure Audit

- **Frontend:** `frontend/vercel.json` identifies Next.js. Vercel project root, domain, environment variables, preview policy, deployment history, and production status are external and unverified.
- **Backend:** no Dockerfile, compose, process manager, platform manifest, or infrastructure-as-code was found. API host, DNS, TLS, database network rules, and persistent storage are unknown.
- **CI/CD:** no GitHub workflow or other CI configuration was found. Builds, lint, tests, dependency audit, secret scanning, and deploy gates are not repository-defined.
- **Configuration:** server checks NODE_ENV, JWT length, and MONGODB_URI. SMTP configuration logs an error but does not stop production startup; Razorpay and webhook secrets are checked when those functions are called. Central environment schema/validation is absent in the current checkout (the previous backend config/env file is deleted).
- **Database:** use a managed MongoDB replica set with private network access, least-privilege app credentials, TLS, automated encrypted backups, point-in-time recovery, and a tested restore runbook.
- **Files:** local filesystem upload storage needs durable object storage or a persistent volume with explicit backup and cleanup lifecycle.
- **Observability:** console logging is used; no structured log pipeline, metrics, traces, exception tracking, uptime monitor, or actionable alerts are configured.
- **Rollback/disaster recovery:** no release rollback mechanism or RTO/RPO definition is documented.

**Recommended deployment:** keep the Next.js site on Vercel if that matches the existing project. Deploy Express as a separate Node service/container with pinned Node LTS and health/readiness checks. Use managed MongoDB, a shared Redis-compatible limiter store, durable object storage for uploads, a mail provider, and a background queue. Keep secrets in the hosting secret manager. Deploy database migrations before compatible application code and keep rollback-compatible schema changes.

---

## 12. Missing or Incomplete Features

| Feature | Current status | Why it matters / recommendation | Priority / effort |
|---|---|---|---|
| Secure payment reconciliation | Implemented but unsafe in callback path | Bind local and provider order/payment IDs; add Stripe verification or disable Stripe. | P0 / 1–2 days |
| ADMIN MFA | Explicitly bypassed | Highest privilege needs an enforced second factor and tested recovery. | P0 / 1–2 days |
| Dependency security monitoring | Not implemented; current versions have upstream advisories | Patch locked versions and run recurring CI dependency audits. | P0 / 0.5–1 day |
| Safe audit exports | Unsafe script behavior | Remove URI logging, minimize personal fields, control export encryption/retention. | P0 / 0.5–1 day |
| Session revocation and safe storage | Partial | Move off localStorage, remove token log, revoke sessions on reset/deactivation. | P1 / 2–4 days |
| Tenant boundary | Single-institution pass-through | Enforce scope before multi-institution launch; verify every query path. | P1 if multi-tenant / 3–5 days |
| Event deduplication | No unique index or duplicate guard | Prevent duplicate participant entries and capacity races. | P1 / 1–2 days |
| Database migrations | Not found | Version and safely apply schema/index changes. | P1 / 2–4 days |
| Backups and restore drills | Not implemented in repository | Protect academic and financial records; define RPO/RTO. | P1 / 2–3 days |
| CI release gates | Not implemented | Require build/lint/tests/audit before deploy. | P1 / 2–4 days |
| Backend deploy config/runbook | Not found | Make API release reproducible, observable, and reversible. | P1 / 2–4 days |
| Automated test suite | Partial scripts, not wired | Turn critical journeys into deterministic CI checks. | P1 / 5–8 days |
| Background email retries | Synchronous SMTP only | Avoid user-facing failure/latency when mail provider is slow. | P2 / 2–4 days |
| Upload scanning/object storage | Local disk + extension/MIME checks | Protect files and support multi-instance/ephemeral hosting. | P1 / 3–6 days |
| Public content completeness | Static page with placeholder metrics and incomplete anchors | Approve content and ensure every nav anchor resolves. | P1 / 1–3 days |
| Sitemap and legal/privacy pages | Sitemap missing; legal docs not found | SEO discoverability and clear handling of student/parent personal data. | P1 / 2–4 days plus legal review |
| Monitoring/alerting | Not found | Detect outages, mail/payment failures, database degradation, and abuse. | P1 / 2–4 days |
| Data retention/archival | Not found | Meet operational/privacy requirements and bound storage growth. | P2 / 2–4 days |

Effort values are engineering estimates, not commitments; they exclude business/content approval and legal counsel time.

---

## 13. Critical Issues & Risks

1. **Payment integrity:** mismatched Razorpay order IDs can mark a different local payment as paid; Stripe verification is incomplete. Do not accept real payments until fixed and covered by regression tests.
2. **Privileged access:** ADMIN does not use MFA; all frontend users store bearer tokens in localStorage, and login tokens are logged in the browser console.
3. **Known vulnerable dependencies:** Mongoose 8.24.4 is below the upstream 8.24.7 patch; Next.js 15.5.25 falls within a critical advisory range, subject to runtime/image conditions; Multer 2.4.0 is below the 2.5.0 fix although the specific async-filter trigger is absent in the inspected code.
4. **Operational data exposure:** running the read-only audit script prints MONGODB_URI and writes PII to a local JSON export.
5. **Unknown actual deployment:** no evidence establishes HTTPS, security headers, exact origins, production secret settings, file persistence, monitoring, backups, or restoration.
6. **Data integrity/concurrency:** event registrations lack a unique constraint; payment settlement and registration updates can split across failures.
7. **Unreviewed release state:** 257 tracked files are modified/deleted and 8 paths are untracked. The branch's committed state does not describe the current code shown by this audit.
8. **Single-institution assumption:** scope middleware is pass-through. A second institution would create cross-tenant exposure unless every query is scoped.
9. **Public release polish:** the current header/footer contain dead anchors and the homepage still shows placeholder metrics.
10. **Privacy/legal:** repository does not establish a privacy notice, data retention schedule, incident response process, consent basis, or student/guardian data handling requirements. Obtain local legal/privacy review before collecting real student data.

---

## 14. Architecture Recommendations

1. **Keep the modular monolith.** The existing Express domain modules and Next.js application do not justify a rewrite or microservices.
2. **Establish trust boundaries.** Use a backend-for-frontend or HttpOnly session design for browser auth; keep API authorization authoritative and scope queries by user/child/institution.
3. **Centralize production config.** Validate all required environment variables at startup by environment and feature flags. Fail startup when a production-critical payment/mail configuration is missing if that feature is enabled.
4. **Use one canonical API prefix and version.** Prefer `/api/v1`; remove the duplicate root mount after migrating clients or add an explicit deprecation period.
5. **Separate provider payment states.** Model order, provider payment, webhook event, reconciliation, amount/currency, and settlement idempotency. Store provider event IDs uniquely and make state transitions explicit.
6. **Add migration and integrity controls.** Version indexes and schema changes; add unique indexes for event registrations and provider IDs; use transactions or an outbox/reconciliation design for multi-record financial changes.
7. **Add a queue only where needed.** Start with transactional email and retryable notification dispatch. Keep API requests responsive and failures observable.
8. **Move uploads to object storage.** Keep private objects private, use short-lived signed access, verify file content, scan/quarantine, set safe download disposition, and define lifecycle retention.
9. **Adopt structured observability.** Correlation IDs, structured/redacted logs, error reporting, metrics, payment/mail alerts, database health, and uptime checks.
10. **Avoid premature caching/rewrite.** Measure bundle, query, and load performance first; optimize hotspots and indexes from actual traces.

---

## 15. Production Readiness Scorecard

| Category | Score | Repository-based reasoning |
|---|---:|---|
| Frontend Quality | 54/100 | Modern Next App Router, role route groups, shared components, typed services, responsive utility classes; offset by localStorage auth, token logging, static placeholders, incomplete nav anchors, mixed JS/TS, and no frontend tests. |
| Backend Quality | 53/100 | Domain modules, services, validators, global error handling, health route, and auth middleware exist; payment verification flaw, inconsistent validation/error handling, duplicate mounts/limiter, synchronous email, and missing API docs lower score. |
| Database Design | 60/100 | 41 models, references, significant index coverage, some transactions, unique exam/payment/user constraints, and paginated helpers; no migrations/backups/restore evidence, event duplicate gap, nontransactional payment settlement, and unknown production indexes. |
| Security | 24/100 | Password hashing, email OTP, role middleware, Helmet, sanitization, CORS, private file access exist; critical/high payment and dependency findings, admin MFA bypass, localStorage/token logging, process-local rate limits, and operational URI/PII exposure dominate. |
| Performance | 43/100 | Next image optimization, capped pagination, and database indexes are present; no measurement, 25 MB JSON/raw body copies, local disk uploads, synchronous mail, unbounded list paths, and no cache/monitoring plan. |
| Testing & QA | 18/100 | One backend CORS test and many standalone QA/test scripts exist; no npm test command, no frontend test harness, no CI, no coverage evidence, and no tests were run. |
| DevOps & Deployment | 18/100 | Frontend Vercel framework file, environment examples, startup validation, and health endpoint exist; backend host/CI/CD/secrets/monitoring/backups/rollback are not defined or verifiable. |
| Maintainability | 48/100 | Domain split, service files, shared types, utilities, and reusable portal layouts are good foundations; README is stale, TS strict mode is off, root excludes backend, API has dual mount, and the working tree has extensive unreviewed changes. |
| UX & Accessibility | 52/100 | Responsive classes, loading patterns, metadata, meaningful image alt text, and reduced-motion carousel support appear in source; dead public anchors, placeholder metrics, and lack of manual/accessibility verification remain. |
| **Overall** | **41/100** | Arithmetic mean of the nine category scores. Critical release gates override the mean. |

---

## 16. Prioritized Implementation Roadmap

### Phase 1 — Critical Security Fixes

**Estimate:** 3–5 engineering days  
**Priority:** P0  
**Dependencies:** Confirm the intended payment providers and privileged login policy.

- Bind the Razorpay callback order ID to the exact local payment record; verify payment ID, amount, currency, target registration, provider status, and state transition.
- Disable Stripe payment verification until Stripe webhook/signature verification exists.
- Patch Next.js, Mongoose, and Multer; run a full online audit of all direct/transitive dependencies and commit updated locks.
- Enforce MFA for ADMIN.
- Remove frontend login-response logging.
- Remove the Mongo URI audit log and replace full PII audit exports with minimization/redaction and explicit staging/read-only controls.
- Move auth away from localStorage; define session rotation, revocation, and password-reset invalidation.
- Replace unsafe file-path prefix checks with path-relative containment.

**Acceptance:** cross-order payment replay, arbitrary Stripe signature, admin password-only login, token-log, and audit-export tests fail safely; patched versions are in the committed lockfiles; no credential values appear in application logs.

### Phase 2 — Core Architecture & Backend Improvements

**Estimate:** 6–9 engineering days  
**Priority:** P1  
**Dependencies:** Phase 1 payment/auth decisions.

- Inventory every write/read endpoint; add body/query/param validation and resource ownership checks.
- Decide and enforce single-institution vs multi-tenant access. If multi-tenant, add scoped filters to every read/write path.
- Add event registration deduplication, provider ID uniqueness, idempotent webhook event records, and payment/registration consistency strategy.
- Add versioned migrations and safe index deployment.
- Centralize startup configuration validation; remove double API limiter and choose canonical API path.
- Add shared Redis-backed rate limiting and tune payload/body limits.
- Make payment settlement and related record state durable/idempotent with transactions or outbox/reconciliation.
- Standardize API error envelopes and structured redacted logs.

**Acceptance:** route authorization matrix is reviewed and automated; duplicate event/payment races are rejected; migration and rollback are exercised on a staging database; API schema and errors are documented.

### Phase 3 — Frontend & UX Improvements

**Estimate:** 5–8 engineering days  
**Priority:** P1/P2  
**Dependencies:** API/auth contracts from Phase 2.

- Correct the dead public anchors; replace placeholder metrics with approved values or remove them.
- Keep registration clearly invite/admin managed or implement an approved self-registration workflow.
- Complete public/legal/privacy pages and contact/enquiry behavior.
- Improve session bootstrap, expiry messaging, loading/error/empty states, and form feedback consistently.
- Optimize referenced media and remove unused large assets.
- Run WCAG-focused keyboard, contrast, labels, focus, zoom, screen-reader, and responsive checks.
- Generate a real sitemap and validate SEO/canonical URLs.

**Acceptance:** navigation targets resolve, no placeholder content remains, mobile/tablet/desktop critical flows pass, keyboard/screen-reader review has no unresolved critical issue.

### Phase 4 — Testing & Quality Assurance

**Estimate:** 5–8 engineering days  
**Priority:** P1  
**Dependencies:** Phases 1–3 endpoints and stable fixtures.

- Add backend unit/integration/API tests with disposable replica-set Mongo for transaction behavior.
- Add Playwright end-to-end journeys for all roles and payment.
- Add auth, authorization/IDOR, upload, OTP, webhook replay, and session revocation tests.
- Add frontend component tests, axe checks, and regression screenshots where valuable.
- Wire build, lint, tests, and dependency audit into CI; use test credentials/isolated data.
- Review existing scripts for environment safety; never run mutation scripts against production without an approved change procedure.

**Acceptance:** all CI gates run on each pull request; payment/auth critical paths are deterministic; test reports and coverage thresholds are published.

### Phase 5 — Performance & Scalability

**Estimate:** 3–6 engineering days  
**Priority:** P2  
**Dependencies:** Working test suite and staging workload.

- Set performance budgets and baseline Lighthouse/Web Vitals and API p95/p99.
- Convert large images; review client bundle/code splitting and lazy loading.
- Profile analytics, attendance, result, and list queries; add measured indexes and cursor pagination for high-volume feeds.
- Move email to a retryable queue; move uploads to object storage.
- Run load and concurrency tests on student, attendance, exam, payment, and notification journeys.
- Tune DB connection pool, Node resources, response compression, and cache headers from measurements.

**Acceptance:** agreed p95 targets hold at expected launch traffic with headroom; no unbounded query or disk growth is observed; load test has documented capacity.

### Phase 6 — DevOps & Production Deployment

**Estimate:** 4–7 engineering days  
**Priority:** P1  
**Dependencies:** Phases 1–5 and hosting/vendor decisions.

- Pin supported Node LTS and backend host/runtime configuration.
- Define CI/CD with staging, manual production promotion, health gates, and rollback.
- Configure exact domains, TLS, strict CORS, frontend security headers, private database networking, and secret-manager values.
- Add Mongo backups, retention, point-in-time recovery, restore drill, and RPO/RTO.
- Add structured logs, error reporting, metrics, uptime checks, and alerts for payment/mail/database/auth spikes.
- Define file object retention and deployment rollback.
- Publish operational runbooks and incident contacts.

**Acceptance:** a staging deployment is reproducible from a clean commit; production secrets are not present in logs or Git; restore and rollback drills complete; monitoring alerts are tested.

### Phase 7 — Final Production Verification

**Estimate:** 2–3 engineering days  
**Priority:** P0 release gate  
**Dependencies:** All prior phases.

- Verify patched lockfiles and clean CI.
- Run security, functional, authorization, accessibility, performance, and recovery checks against staging.
- Verify production env keys, actual CORS and security headers, health/readiness, payment provider webhook, backup restore, and no test accounts.
- Freeze and tag the reviewed release commit; obtain business signoff for content, privacy, terms, and support readiness.

**Acceptance:** all launch checklist FAIL items are closed; all NEEDS VERIFICATION items have evidence and an owner; no unresolved Critical/High security finding remains.

---

## 17. Estimated Development Timeline

A reasonable first estimate is **28–46 engineering days**, or roughly **6–10 calendar weeks** for one full-time full-stack engineer with part-time QA/DevOps support. Phases 2–4 can overlap after the P0 fixes and API contracts stabilize. Add time if historical data cleanup, multi-tenant isolation, legal review, or migration/backfill work is required. This estimate excludes stakeholder response time and vendor onboarding.

---

## 18. Production Deployment Checklist

Status meanings: **PASS** means code evidence exists only; **FAIL** means a release requirement is absent or contradicted by current code; **NOT IMPLEMENTED** means no implementation was found; **NEEDS VERIFICATION** means deployment/runtime or manual evidence is required.

### Code and release

- [ ] **FAIL** — Current branch is a reproducible, reviewed release commit; audit snapshot had 257 changed tracked files, 107 deletions, and 8 untracked paths.
- [ ] **FAIL** — README and setup/runbook describe current Next.js + Express/Mongoose architecture.
- [ ] **NEEDS VERIFICATION** — Clean checkout installs from both lockfiles without local-only files.
- [ ] **NOT IMPLEMENTED** — CI build/lint/test/security gates.

### Security and authentication

- [ ] **FAIL** — Razorpay verification binds callback order/payment to the same local payment.
- [ ] **FAIL** — Stripe route either has real provider verification or is disabled.
- [ ] **FAIL** — Next.js, Mongoose, and Multer lockfiles are patched.
- [ ] **FAIL** — ADMIN MFA is enforced.
- [ ] **FAIL** — Auth token is removed from localStorage and all login-response logging is removed.
- [ ] **NEEDS VERIFICATION** — Production JWT key is unique, strong, stored in secret manager, and rotated without logging.
- [ ] **PASS (code evidence)** — Passwords use bcryptjs hashing with cost 12.
- [ ] **PASS (code evidence)** — OTP/reset codes have expiry and attempt/cooldown controls.
- [ ] **NEEDS VERIFICATION** — Rate limits use a shared store and trusted proxy configuration.
- [ ] **NEEDS VERIFICATION** — CORS is limited to exact production origins; frontend CSP/HSTS/other headers are verified.
- [ ] **FAIL** — Audit scripts do not log DB URIs or export unredacted PII without controls.
- [ ] **NEEDS VERIFICATION** — Secrets are absent from current and historical Git, CI logs, and hosting logs.

### Database, files, and payments

- [ ] **PASS (code evidence)** — Mongoose schemas, relationship refs, and indexes are declared.
- [ ] **NOT IMPLEMENTED** — Versioned migration process and rollback-compatible schema procedure.
- [ ] **FAIL** — Event registration duplicate constraint.
- [ ] **NEEDS VERIFICATION** — Actual production indexes match schema and query plans.
- [ ] **FAIL** — Automated encrypted backup, retention, restore test, RPO/RTO, and disaster-recovery runbook.
- [ ] **FAIL** — Durable object storage, file scanning/content validation, and file-retention lifecycle.
- [ ] **NEEDS VERIFICATION** — Razorpay webhook secret, signature, amount/currency reconciliation, idempotency, and live/sandbox separation.
- [ ] **NEEDS VERIFICATION** — Payment refund/reversal and settlement reconciliation workflow.

### API and frontend

- [ ] **PASS (code evidence)** — Helmet, Mongo sanitizer, JWT auth, role middleware, Joi validators, and a database-aware health endpoint exist.
- [ ] **FAIL** — One canonical API prefix, no double limiter, and consistent validation/error envelope across all endpoints.
- [ ] **NEEDS VERIFICATION** — Complete role/resource ownership matrix and IDOR regression suite.
- [ ] **FAIL** — Public nav links resolve and homepage contains no placeholder values.
- [ ] **NEEDS VERIFICATION** — All forms have consistent validation, loading, failure, empty, and success states.
- [ ] **NEEDS VERIFICATION** — Mobile/tablet/desktop rendering, current browser support, keyboard and screen-reader use, contrast, and zoom.
- [ ] **NEEDS VERIFICATION** — Public metadata, canonical URL, robots, and generated sitemap.

### Testing, operations, and legal

- [ ] **NOT IMPLEMENTED** — Integrated backend/frontend unit and integration test commands in CI.
- [ ] **NOT IMPLEMENTED** — Playwright E2E, axe accessibility, and load/performance regression gates.
- [ ] **NEEDS VERIFICATION** — Login, parent-child scoping, exam/payment, file access, results, and recovery critical paths passed on staging.
- [ ] **NOT IMPLEMENTED** — Structured log/metric/trace, exception reporting, uptime monitoring, and actionable alerts.
- [ ] **NOT IMPLEMENTED** — Deployment rollback and incident response runbooks.
- [ ] **NEEDS VERIFICATION** — Production domain/DNS, TLS, API hosting, DB network rules, environment variables, and email deliverability.
- [ ] **NEEDS VERIFICATION** — Privacy notice, terms, consent/guardian data policy, retention/deletion, and jurisdiction-specific legal review.

---

## 19. Final Recommendations

Do not launch the current checkout with real payment processing. Fix the payment binding flaw, remove or complete Stripe verification, patch the dependency versions, enforce ADMIN MFA, remove token logging, and secure session storage first. Protect operational exports and establish a reproducible committed release.

After P0 work, prioritize database migrations/integrity, shared rate limiting, resource-level authorization, CI tests, object storage, backups/restores, production observability, and a staging deployment. Then complete public content/accessibility and capacity verification.

The work is an incremental hardening and release-engineering effort; the current architecture does not require a complete rewrite. The exact first-to-last order is: **payment binding and provider verification → dependency patches → ADMIN MFA and session security → audit/export secret and PII controls → route/tenant authorization → database integrity/migrations → automated tests/CI → production deploy/backups/monitoring → performance/accessibility/content verification → final staged launch approval.**

