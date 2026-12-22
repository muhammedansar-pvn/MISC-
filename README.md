# MISC — Markaz Integrated Studies Council

Integrated portal and public website for Markaz Sanaviyya (Jamia Markaz, Karanthur, Kozhikode).

## Stack

| Part | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, Tailwind CSS 4, TypeScript |
| Backend | Node.js 20+, Express 4, Mongoose 8 (MongoDB), Socket.IO, Joi, Nodemailer |

```
misc/
├── frontend/            # Next.js portal + public website (npm workspace)
│   └── src/{app,components,services,types,context,api}
└── backend/             # Express API
    ├── src/
    │   ├── modules/     # One folder per domain: routes, controller, service, model, validator
    │   ├── middleware/  # auth, roles, validation, uploads, rate limits, error handling
    │   ├── config/      # db, cors, mail
    │   ├── socket/      # real-time notifications
    │   └── shared/      # utils, email templates, constants
    ├── scripts/         # one-off maintenance and seed scripts (run manually, never in production)
    └── tests/           # automated tests (node:test)
```

## Local development

```powershell
# Backend
cd backend
copy .env.example .env   # then fill in values (NODE_ENV=development for local)
npm install
npm run dev              # http://localhost:5000, API under /api

# Frontend (from the repo root)
npm install
npm run dev              # http://localhost:3000
```

Frontend env: `NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api` (see `frontend/.env.example`).

## Checks

```powershell
cd backend; npm test                     # backend tests
npm run typecheck --workspace=frontend   # frontend type check
npm run build                            # frontend production build
```

CI runs the same checks on every pull request (`.github/workflows/ci.yml`).

## Production configuration

All backend settings are documented in [backend/.env.example](backend/.env.example). In production the server refuses to start unless:

- `JWT_SECRET` (and `FILE_TOKEN_SECRET` if set) is at least 32 characters,
- `MONGODB_URI` is set,
- `APP_URL` is the `https://` frontend URL (it is also the CORS allow-list; add more origins with `CORS_ORIGINS`),
- SMTP settings are valid (email OTP and admin 2FA depend on them).

Security behaviour worth knowing:

- **Admin login needs an emailed 2FA code** (`ADMIN_2FA_ENABLED=false` turns this off; not recommended). PRINCIPAL and HOD always use 2FA.
- **5 wrong passwords lock an account for 15 minutes.**
- **Changing a password signs the user out on every device.** `POST /api/auth/logout-all` does the same on request.
- Passwords need at least 8 characters with a letter and a number.

## Exam fees (paid at the office)

There is no online payment. The flow is:

1. A student registers for an exam. Free exams (fee ₹0) get the hall ticket immediately.
2. For paid exams the student sees **"Pay ₹X at the office"**.
3. After the student pays in person, an admin opens **Admin → Exams → Registrations**, clicks **Paid at Office**, optionally enters the receipt number, and confirms.
4. The registration becomes `HALL_TICKET_ISSUED`, the student and parent are notified, and the hall ticket can be viewed and printed.

API: `POST /api/exams/exam-registrations/:id/confirm-office-fee` (admin only), `GET /api/exams/exam-registrations/:id/fee-status`.
