# MISC / Markaz Sanaviyya Portal: ഫാൾട്ട് റിപ്പോർട്ടും ഫിക്സുകളും

**തീയതി:** 2026-12-22 · **Branch:** `fix/payments` (commit `23488ad`)
**Stack:** Express 4 + Mongoose 8 + Socket.IO (backend) · Next.js 15 + React 19 + Tailwind 4 (frontend)

> **ഇതിൽ എന്താണ് പരിശോധിച്ചത്:** കോഡ് വായിച്ചുള്ള static review (auth, payments, middleware, routing, file access, config, socket), `npm audit`, `tsc --noEmit`. ആപ്പ് റൺ ചെയ്തോ ലൈവ് DB-യിൽ ടെസ്റ്റ് ചെയ്തോ അല്ല ഇത് കണ്ടെത്തിയത്. ഓരോ module-ലെയും (exams, attendance, ...) business logic വരിവരിയായി audit ചെയ്തിട്ടില്ല.

---

## സംഗ്രഹം

| Severity | എണ്ണം | പ്രധാനപ്പെട്ടവ |
|---|---|---|
| 🔴 Critical | 4 | Payment signature replay, Stripe fake verification, ADMIN-ന് 2FA ഇല്ല, dependency CVEs |
| 🟠 High | 7 | OTP invalidation DoS, JWT revoke ചെയ്യാൻ പറ്റില്ല, rate limiter ഇരട്ടി, error leak, ... |
| 🟡 Medium | 9 | CORS, regex injection, logs, weak password policy, ... |
| 🔵 Low / Code quality | 8 | Tests ഇല്ല, README പഴയത്, dead code, ... |

**ആദ്യം ചെയ്യേണ്ടത്:** C1, C2 (പണം നഷ്ടപ്പെടാം), C3 (admin account), C4 (`npm audit fix`).

---

## 🔴 CRITICAL

### C1. Razorpay signature replay: ഒരു തവണ പണം അടച്ചാൽ എല്ലാ registrations-ഉം "paid" ആക്കാം
**ഫയൽ:** [payment.service.js:385](backend/src/modules/payments/payment.service.js:385), [payment.model.js:67](backend/src/modules/payments/payment.model.js:67)

```js
const orderId = razorpayOrderId || payment.gatewayOrderId || payment.transactionId;
```
`orderId` എടുക്കുന്നത് **client അയക്കുന്ന `razorpayOrderId`-ൽ നിന്നാണ്**, DB-യിൽ save ചെയ്ത `payment.gatewayOrderId`-ൽ നിന്നല്ല. Payment record കണ്ടെത്തുന്നത് `transactionId` കൊണ്ടും.

**ആക്രമണം:** വിദ്യാർത്ഥി Exam A-ക്ക് ശരിക്കും പണം അടയ്ക്കുന്നു, അങ്ങനെ സാധുവായ `(order_id, payment_id, signature)` കിട്ടുന്നു. പിന്നെ Exam B-യുടെ `transactionId` വെച്ച് അതേ മൂന്നെണ്ണം `/payments/verify`-ലേക്ക് അയക്കുന്നു. Signature ശരിയാകുന്നു, B-യും `SUCCESS` ആകുന്നു, hall ticket ഇഷ്യൂ ചെയ്യപ്പെടുന്നു. `gatewayPaymentId` unique അല്ലാത്തതുകൊണ്ട് ഒരു Razorpay payment എത്ര records-ലും ഉപയോഗിക്കാം.

Amount check ([:409-421](backend/src/modules/payments/payment.service.js:409)) ഇതിന് സഹായിക്കില്ല: അത് താരതമ്യം ചെയ്യുന്നത് server തന്നെ save ചെയ്ത `payment.amount`-നെ exam fee-യോടാണ്. **യഥാർത്ഥത്തിൽ അടച്ച തുക** എവിടെയും പരിശോധിക്കുന്നില്ല.

**ഫിക്സ്:**
```js
// 1. Order ID എപ്പോഴും DB-യിൽ നിന്ന്
if (!payment.gatewayOrderId || razorpayOrderId !== payment.gatewayOrderId) {
  throw httpError(400, "Order mismatch");
}
verifyRazorpaySignature({ orderId: payment.gatewayOrderId, paymentId, signature });

// 2. Razorpay API-യിൽ നിന്ന് payment fetch ചെയ്ത് status/amount ഉറപ്പാക്കുക
const rzp = await fetchRazorpayPayment(paymentId); // GET /v1/payments/:id
if (rzp.order_id !== payment.gatewayOrderId || rzp.status !== "captured" ||
    rzp.amount !== Math.round(payment.amount * 100)) throw httpError(400, "Amount/status mismatch");
```
```js
// payment.model.js
gatewayPaymentId: { type: String, unique: true, sparse: true, index: true },
```
Webhook-ലും ([:502-539](backend/src/modules/payments/payment.service.js:502)) `paymentEntity.amount` record-ലെ തുകയുമായി ഒത്തുനോക്കണം.

### C2. Stripe branch: ഏത് string കൊടുത്താലും payment SUCCESS ആകും
**ഫയൽ:** [payment.service.js:428-440](backend/src/modules/payments/payment.service.js:428)

`gatewaySignature` ശൂന്യമല്ലെങ്കിൽ ഒരു verification-ഉം ഇല്ലാതെ `status = "SUCCESS"` ആക്കുന്നു. Admin `gateway: "STRIPE"` വെച്ച് ഒരു PENDING record ഉണ്ടാക്കിയാൽ, ആ വിദ്യാർത്ഥിക്ക് `{"gatewaySignature":"x"}` അയച്ച് അത് paid ആക്കാം.

**ഫിക്സ്:** Stripe ശരിക്കും ഉപയോഗിക്കുന്നില്ലെങ്കിൽ ഈ branch മുഴുവൻ കളഞ്ഞ് `400 Unsupported gateway` എന്ന് throw ചെയ്യുക. ഉപയോഗിക്കുന്നുണ്ടെങ്കിൽ `stripe.paymentIntents.retrieve()` വഴി `status === "succeeded"`-ഉം amount-ഉം പരിശോധിക്കുക.

### C3. ADMIN login-ന് 2FA ഇല്ല, account lockout-ഉം ഇല്ല
**ഫയൽ:** [auth.controller.js:284-291](backend/src/modules/auth/auth.controller.js:284) (commit `f69133f`)

ഏറ്റവും കൂടുതൽ അധികാരമുള്ള account-നാണ് ഏറ്റവും ദുർബലമായ login. Email verification check-ഉം ADMIN-ന് ഒഴിവാക്കിയിരിക്കുന്നു ([:260](backend/src/modules/auth/auth.controller.js:260)). Brute-force-ന് എതിരെ ഉള്ളത് IP അടിസ്ഥാനമാക്കിയുള്ള 15 req/15 min limit മാത്രം. പല IP-കളിൽ നിന്ന് ശ്രമിച്ചാൽ അതും മറികടക്കാം.

**ഫിക്സ്:**
- `shouldRequire2FA`-ൽ ADMIN-നെ privileged roles-ൽ ചേർക്കുക: `["ADMIN","PRINCIPAL","HOD"]`.
- User model-ൽ `failedLoginAttempts`, `lockUntil` എന്നീ fields ചേർക്കുക. 5 തവണ തെറ്റിയാൽ 15 മിനിറ്റ് lock ചെയ്യുക.
- Email OTP മതിയാകില്ലെങ്കിൽ ADMIN-ന് TOTP (authenticator app) ഉപയോഗിക്കുക.

### C4. Dependencies-ൽ known vulnerabilities (`npm audit --omit=dev`)
**Backend: 13 എണ്ണം (3 critical, 6 high).** `mongoose`/`mongodb` (sanitizeFilter bypass, SRV redirect), `proxy-addr` (IP spoofing, ഇത് rate limiting-നെ ബാധിക്കും), `joi` (prototype pollution), `multer`, `body-parser`, `engine.io`, `ws` (DoS), `nodemailer`.
**Frontend: 6 എണ്ണം (1 critical).** `next <=15.5.28` (cache poisoning), `follow-redirects`, `ws`, `source-map-js`.

**ഫിക്സ്:**
```powershell
cd backend; npm audit fix; cd ..\frontend; npm audit fix
```
അതിനുശേഷം `npm audit` വീണ്ടും റൺ ചെയ്ത് നോക്കുക. `next`, `mongoose` എന്നിവയ്ക്ക് major/minor bump വേണ്ടിവന്നേക്കാം (`npm i next@latest mongoose@latest`). അത് ചെയ്താൽ login, payments, uploads എന്നിവ മാനുവലായി ടെസ്റ്റ് ചെയ്യണം.

---

## 🟠 HIGH

### H1. `/auth/send-otp` വഴി ആർക്കും മറ്റൊരാളുടെ OTP അസാധുവാക്കാം, email spam ചെയ്യാം
**ഫയൽ:** [auth.service.js:41-42](backend/src/modules/auth/auth.service.js:41), [auth.routes.js](backend/src/modules/auth/auth.routes.js)

Login ചെയ്യാതെ `{identifier: "victim@x.com", purpose: "LOGIN_2FA"}` അയച്ചാൽ ആ user-ന്റെ നിലവിലുള്ള OTP `deleteMany` വഴി മായും. അതോടെ അവർക്ക് login/verification പൂർത്തിയാക്കാൻ പറ്റില്ല. 30 സെക്കൻഡ് കൂടുമ്പോൾ ആവർത്തിച്ചാൽ victim-ന്റെ inbox-ൽ OTP mail നിറയും.
**ഫിക്സ്:** ഈ generic endpoint ഉപയോഗിക്കുന്നില്ലെങ്കിൽ കളയുക. ആവശ്യമുണ്ടെങ്കിൽ `LOGIN_2FA` purpose അനുവദിക്കരുത് (2FA OTP login flow-ൽ മാത്രം ഉണ്ടാക്കണം), കൂടാതെ identifier-ന് ഒരു മണിക്കൂറിൽ ഇത്ര എന്ന ഒരു per-identifier limit വെക്കുക.

### H2. JWT revoke ചെയ്യാൻ വഴിയില്ല, token `localStorage`-ൽ
**ഫയൽ:** [jwt.js](backend/src/shared/utils/jwt.js), [token.ts](frontend/src/utils/token.ts)

Password reset ചെയ്താലോ logout ചെയ്താലോ പഴയ token 24 മണിക്കൂർ വരെ പ്രവർത്തിക്കും. XSS ഉണ്ടായാൽ `localStorage`-ലെ token മോഷ്ടിക്കാം.
**ഫിക്സ്:** User model-ൽ `tokenVersion` (അല്ലെങ്കിൽ `passwordChangedAt`) ചേർത്ത് JWT-യിൽ ഉൾപ്പെടുത്തുക. `requireAuth`-ൽ അത് ഒത്തുനോക്കുക. Password reset, admin reset, logout എന്നിവയിൽ `tokenVersion++` ചെയ്യുക. ദീർഘകാലത്തേക്ക് `httpOnly; Secure; SameSite` cookie + short-lived access token + refresh token എന്ന രീതിയിലേക്ക് മാറുക.

### H3. Rate limiter ഓരോ `/api` request-നും രണ്ടുതവണ എണ്ണുന്നു, routes രണ്ടു തവണ mount ചെയ്തിരിക്കുന്നു
**ഫയൽ:** [app.js](backend/src/app.js)
```js
app.use("/api", globalApiLimiter);
app.use(globalApiLimiter);        // /api request വീണ്ടും count ചെയ്യുന്നു → ഫലത്തിൽ limit 250
app.use("/api", apiRoutes);
app.use(apiRoutes);               // എല്ലാ routes-ഉം /api ഇല്ലാതെയും കിട്ടും
```
**ഫിക്സ്:** `app.use(globalApiLimiter)`, `app.use(apiRoutes)` എന്നീ രണ്ടു വരികളും കളയുക. Frontend ഇപ്പോൾത്തന്നെ `/api` normalize ചെയ്യുന്നുണ്ട് ([axios.js](frontend/src/api/axios.js)). കൂടാതെ `/academic`/`/academics`, `/cms`/`/downloads`/`/enquiries` എന്നീ duplicate mounts ഓരോന്നായി ചുരുക്കുക.

### H4. 500 errors-ൽ internal error message client-ലേക്ക് പോകുന്നു
**ഫയൽ:** [payment.controller.js](backend/src/modules/payments/payment.controller.js) (എല്ലാ handlers-ഉം), [auth.controller.js:342](backend/src/modules/auth/auth.controller.js:342)
Controllers സ്വന്തമായി catch ചെയ്ത് `error.message` തിരികെ അയക്കുന്നു. അങ്ങനെ Mongo/network errors പുറത്തുപോകുന്നു, കൂടാതെ `statusCode` ഇല്ലാത്ത errors-ന് 400 കൊടുക്കുന്നു. `globalErrorHandler`-ലെ production sanitization ഇവിടെ പ്രവർത്തിക്കുന്നില്ല.
**ഫിക്സ്:** Controllers-ൽ `catch (e) { next(e); }` മാത്രം വെക്കുക (അല്ലെങ്കിൽ ഒരു `asyncHandler` wrapper ഉപയോഗിക്കുക). Service-ൽ `AppError(statusCode, message)` throw ചെയ്യുക. [AppError.js](backend/src/shared/errors/AppError.js) ഇപ്പോൾത്തന്നെ ഉണ്ട്.

### H5. Verify endpoint വീണ്ടും വീണ്ടും വിളിച്ചാൽ notifications ആവർത്തിക്കുന്നു, payment-ലേക്ക് client data കയറുന്നു
**ഫയൽ:** [payment.service.js:351-353](backend/src/modules/payments/payment.service.js:351), [:376-379](backend/src/modules/payments/payment.service.js:376)
- Payment ഇതിനകം `SUCCESS` ആണെങ്കിലും ഓരോ verify call-ഉം `updateTargetRegistrationStatus` വിളിക്കുന്നു. അങ്ങനെ "Payment success", "Hall ticket" emails/notifications ഓരോ തവണയും പോകും.
- Ownership check-ന് **മുമ്പ്** client അയച്ച `examRegistrationId` payment-ലേക്ക് എഴുതുന്നു.
- Signature തെറ്റിയാൽ payment `FAILED` ആക്കുന്നു, പിന്നീട് ശരിയായ verify വന്നാലും അത് തടയുന്നില്ല. State machine വ്യക്തമല്ല.

**ഫിക്സ്:** SUCCESS ആണെങ്കിൽ ഒന്നും ചെയ്യാതെ return ചെയ്യുക. Client-ൽ നിന്നുള്ള `examRegistrationId` ഉപയോഗിച്ച് payment-ൽ ഒന്നും എഴുതരുത്. Status മാറ്റം atomic ആക്കുക: `Payment.findOneAndUpdate({_id, status: {$ne:"SUCCESS"}}, {$set:{status:"SUCCESS",...}})`. ഈ update നടന്നാൽ മാത്രം notification അയക്കുക. ഇത് webhook-ഉം verify-ഉം ഒരേ സമയം വരുമ്പോഴുള്ള race-ഉം പരിഹരിക്കും.

### H6. Auth middleware-ൽ DB error വന്നാൽ "Invalid token" (401), അതോടെ എല്ലാവരും logout ആകുന്നു
**ഫയൽ:** [auth.middleware.js:120-125](backend/src/middleware/auth.middleware.js:120)
Mongo ഒന്നു തടസ്സപ്പെട്ടാൽ എല്ലാ request-നും 401 കിട്ടും. Frontend അപ്പോൾ token മായ്ച്ച് `/login`-ലേക്ക് മാറ്റും.
**ഫിക്സ്:** `jwt.verify` പരാജയപ്പെട്ടാൽ മാത്രം 401 കൊടുക്കുക. മറ്റ് errors `next(err)` വഴി 500/503 ആയി വിടുക.

### H7. Server DB connect ആകുന്നതിന് മുമ്പ് listen ചെയ്യുന്നു, unhandled rejections അവഗണിക്കപ്പെടുന്നു
**ഫയൽ:** [server.js](backend/src/server.js)
`connectDB()` await ചെയ്യുന്നില്ല. `unhandledRejection` log ചെയ്യുക മാത്രമാണ് ചെയ്യുന്നത്. `validateEmailConfig()`-ന്റെ ഫലവും ആരും നോക്കുന്നില്ല ([app.js](backend/src/app.js)), അതുകൊണ്ട് production-ൽ SMTP ഇല്ലെങ്കിലും server നിശ്ശബ്ദമായി ഓടും.
**ഫിക്സ്:** `await connectDB()` കഴിഞ്ഞ ശേഷം മാത്രം `listen` ചെയ്യുക. Production-ൽ SMTP/Razorpay env ഇല്ലെങ്കിൽ startup-ൽ തന്നെ fail ചെയ്യുക. Unhandled rejection വന്നാൽ log ചെയ്ത് graceful shutdown ചെയ്യുക.

---

## 🟡 MEDIUM

| # | പ്രശ്നം | ഫയൽ | ഫിക്സ് |
|---|---|---|---|
| M1 | **Regex injection / ReDoS**: `new RegExp(filter.chapter, "i")` escape ചെയ്യുന്നില്ല | [study-material.service.js:51](backend/src/modules/study-materials/study-material.service.js:51) | മറ്റു services-ലെ പോലെ `escapeRegex()` ഉപയോഗിക്കുക |
| M2 | **CORS**: non-production-ൽ ഏത് origin-നും credentials സഹിതം അനുവാദം. ഒരു Vercel preview URL hardcode ചെയ്തിരിക്കുന്നു. Socket.IO-യിലും ഇതേ logic | [cors.js](backend/src/config/cors.js), [socket/index.js](backend/src/socket/index.js) | Origins `CORS_ORIGINS` env-ൽ നിന്ന് എടുക്കുക. ഒരു list രണ്ടിടത്തും share ചെയ്യുക. Staging-ലും allow-all ഒഴിവാക്കുക |
| M3 | **Login diagnostics logs**: role, status, "Password match: false" എന്നിവ എല്ലാ login-നും log ചെയ്യുന്നു | [auth.controller.js:237,249,254](backend/src/modules/auth/auth.controller.js:237) | ഈ `console.log`-കൾ കളയുക. Structured logger (pino) ഉപയോഗിച്ച്, PII ഇല്ലാതെ, failed attempts മാത്രം log ചെയ്യുക |
| M4 | **User enumeration**: setup പൂർത്തിയാകാത്തതിന് 403, parent-ന് 403, `/parent/request-otp` കണ്ടെത്തിയില്ലെങ്കിൽ 404, resend-setup-link-ന് വ്യത്യസ്ത messages | [auth.controller.js](backend/src/modules/auth/auth.controller.js) | Unauthenticated endpoints-ൽ എല്ലാ കേസിലും ഒരേ generic മറുപടി കൊടുക്കുക |
| M5 | **Weak password policy**: min 6 chars | [auth.validator.js](backend/src/modules/auth/auth.validator.js), admin validator | കുറഞ്ഞത് 10 chars, പൊതുവായ passwords-ന്റെ blocklist |
| M6 | **Validator ഇല്ലാത്ത auth routes**: `/verify-email-otp`, `/resend-setup-link`, `/parent/*` | [auth.routes.js](backend/src/modules/auth/auth.routes.js) | Joi schemas ചേർക്കുക. ഇപ്പോൾ array/object കൊടുത്താൽ `.toLowerCase()` crash ആകുന്നു |
| M7 | **Public event registration-ന് rate limit ഇല്ല** | [event.routes.js:25](backend/src/modules/events/event.routes.js:25) | `enquiryLimiter` പോലെ ഒന്ന് ചേർക്കുക, കൂടാതെ CAPTCHA/honeypot പരിഗണിക്കുക |
| M8 | **എല്ലാ JSON request-ന്റെയും `rawBody` string ആയി memory-ൽ, limit 25 MB** | [app.js](backend/src/app.js) | Webhook route-ന് മാത്രം `express.raw({type:"application/json"})`. Global JSON limit 1 MB ആക്കുക (files multer വഴിയാണ് വരുന്നത്) |
| M9 | **File access check**: ഓരോ signed-URL request-നും 7 collections-ൽ unanchored, unindexed regex search | [file-access.js](backend/src/shared/utils/file-access.js) | Upload ചെയ്യുമ്പോൾ `{filename, ownerType, ownerId}` ഒരു `UploadedFile` collection-ൽ save ചെയ്ത് exact lookup ചെയ്യുക. Private uploads S3/R2-ലേക്ക് മാറ്റുക (disk ephemeral ആണെങ്കിൽ redeploy-ൽ files നഷ്ടപ്പെടും) |

---

## 🔵 LOW / Code quality

1. **Automated tests ഫലത്തിൽ ഇല്ല.** ആകെ ഉള്ളത് [cors.test.js](backend/tests/cors.test.js). അതും `jest`/`supertest` devDependencies-ൽ ഇല്ല, `test` script-ഉം ഇല്ല. `scripts/test*.js` എന്ന പേരിലുള്ള 50-ഓളം ഫയലുകൾ DB-യിൽ നേരിട്ട് ഓടുന്ന manual scripts ആണ്. **ഫിക്സ്:** `jest` + `supertest` + `mongodb-memory-server` ചേർക്കുക. ആദ്യം payment verify (C1/C2 regressions), login/2FA, file access എന്നിവയ്ക്ക് tests എഴുതുക. CI-യിൽ (GitHub Actions) `npm test`, `tsc`, `npm audit` റൺ ചെയ്യുക.
2. **Frontend `lint` script പ്രവർത്തിക്കില്ല.** `next lint`-ന് ESLint dependency ഇല്ല. `.oxlintrc.json` ഉണ്ട്, പക്ഷേ script ഇല്ല. **ഫിക്സ്:** `"lint": "oxlint"` ആക്കുക, അല്ലെങ്കിൽ ESLint config ചേർക്കുക.
3. **README പഴയതാണ്.** Vite, `controllers/` folders എന്നിങ്ങനെയാണ് എഴുതിയിരിക്കുന്നത്, എന്നാൽ project ഇപ്പോൾ Next.js + modules structure ആണ്. Root-ലെ `dist/` ഒരു പഴയ Vite build ആണ് (gitignored), അത് delete ചെയ്യാം.
4. **Transactions ഇല്ല.** Payment SUCCESS ആക്കലും registration update-ഉം വെവ്വേറെയാണ് നടക്കുന്നത്. ഇടയ്ക്ക് crash ആയാൽ data inconsistent ആകും. `mongoose.startSession().withTransaction()` ഉപയോഗിക്കുക (replica set വേണം, Atlas-ൽ default ആയി ഉണ്ട്).
5. **`enforceInstitutionScope` ഒരു no-op ആണ്** ([auth.middleware.js:133](backend/src/middleware/auth.middleware.js:133)). Routes-ൽ നിന്ന് കളയുക, അല്ലെങ്കിൽ security ഉണ്ടെന്ന ഒരു തെറ്റിദ്ധാരണ ഉണ്ടാക്കും.
6. **Uploads-ൽ extension മാത്രമാണ് പരിശോധിക്കുന്നത്** (general upload-ൽ MIME/magic bytes ഇല്ല) ([upload.middleware.js](backend/src/middleware/upload.middleware.js)). `file-type` package ഉപയോഗിച്ച് content പരിശോധിക്കുക. `.zip/.rar` ആവശ്യമില്ലെങ്കിൽ കളയുക.
7. **Session JWT-ക്കും file-access token-നും ഒരേ secret.** `purpose` check ഉള്ളതുകൊണ്ട് ഇപ്പോൾ സുരക്ഷിതമാണ്, പക്ഷേ `FILE_TOKEN_SECRET` വേറെ ആക്കുന്നതാണ് നല്ലത്. `jwt.verify`-ൽ `{ algorithms: ["HS256"] }` pin ചെയ്യുക.
8. **`console.log` debugging** frontend Socket context-ലും backend-ലും ഉണ്ട്. Production build-ൽ നിന്ന് മാറ്റുക.

---

## ഫിക്സ് ചെയ്യേണ്ട ക്രമം

| ഘട്ടം | ഇനങ്ങൾ | ഏകദേശ സമയം |
|---|---|---|
| **1. ഉടനെ (ഈ branch-ൽ)** | C1, C2, H5 (payments), C4 (`npm audit fix`) | 1–2 ദിവസം |
| **2. ഈ ആഴ്ച** | C3 (admin 2FA + lockout), H1, H3, H4, H6, M1, M3 | 2–3 ദിവസം |
| **3. അടുത്ത sprint** | H2 (token revocation/cookies), H7, M2, M4–M8 | 1 ആഴ്ച |
| **4. ഇതിനിടയിൽ തുടർച്ചയായി** | Tests + CI (L1, L2), M9 storage, transactions (L4) | 1–2 ആഴ്ച |

## പോസിറ്റീവ് ആയി കണ്ടത്
- OTP `crypto.randomInt` വഴി ഉണ്ടാക്കി SHA-256 hash ആയാണ് save ചെയ്യുന്നത്, 5 attempts limit-ഉം ഉണ്ട്. Reset/setup tokens hash ചെയ്തിട്ടുണ്ട്, expiry-ഉം ഉണ്ട്.
- `helmet`, `express-mongo-sanitize`, bcrypt (cost 12), production-ൽ JWT_SECRET ≥ 32 chars വേണമെന്ന check എന്നിവയുണ്ട്.
- Private uploads-ന് signed token, path traversal check, SVG/HTML block എന്നിവയുണ്ട്.
- Exam results, payments list/get എന്നിവയിൽ role അനുസരിച്ചുള്ള scoping (IDOR protection) ഉണ്ട്.
- Webhook HMAC `timingSafeEqual` ഉപയോഗിച്ചാണ് verify ചെയ്യുന്നത്.
- Frontend `tsc --noEmit` errors ഇല്ലാതെ pass ആകുന്നു.
