# Phase 2 — NestJS Backend API Documentation

## Running Locally (Without Docker)

```bash
cd backend
npm install
npm run start:dev
```

Make sure `.env` exists in the project root (`ayurvaani/.env`) with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY`.

- **Base URL:** `http://localhost:4000/api`
- **Health Check:** `http://localhost:4000/api/health`
- **Interactive Swagger Docs:** `http://localhost:4000/api/docs`

## Security & Authorization Model

Every protected endpoint runs through two NestJS guards:
1. **`SupabaseAuthGuard`** — Extracts `Authorization: Bearer <token>`, verifies it via `supabase.auth.getUser(token)`, and loads the user's `role` and `approval_status` from `public.profiles`.
2. **`RolesGuard`** — Checks `@Roles(...)` metadata and blocks any `doctor` whose `approval_status !== 'approved'` with HTTP `403`.

## Endpoint Reference

| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Docker/cloud health check |
| `GET` | `/api/profiles/me` | Any auth user | Fetch current user profile |
| `PATCH` | `/api/profiles/me` | Any auth user | Update profile, history, allergies, medications |
| `POST` | `/api/encounters` | `patient` | Submit new symptom intake |
| `GET` | `/api/encounters` | `patient`, `doctor` (approved), `admin` | List encounters |
| `GET` | `/api/encounters/:id` | `patient` (own), `doctor` (approved), `admin` | Encounter detail + patient background + reports |
| `POST` | `/api/encounters/:id/summarize` | `patient` (own), `doctor` (approved) | Call Google Gemini API & save structured summary |
| `PATCH` | `/api/encounters/:id/review` | `doctor` (approved) | Save doctor notes & mark `reviewed` |
| `POST` | `/api/reports/:encounterId` | `patient` (own) | Upload PDF/PNG/JPEG (max 10 MB) to private bucket |
| `GET` | `/api/reports/:reportId/signed-url` | `patient` (own), `doctor` (approved), `admin` | Generate 10-minute signed download URL |
| `GET` | `/api/admin/stats` | `admin` | Platform counts for admin dashboard |
| `GET` | `/api/admin/doctors?status=` | `admin` | List doctor accounts |
| `PATCH` | `/api/admin/doctors/:id/approval` | `admin` | Approve or reject a doctor registration |

## Gemini AI Summarization Guardrails
- `GEMINI_API_KEY` stays strictly server-side.
- Prompt enforces structured JSON output, Hindi/Hinglish → English translation, and **no diagnosis or prescribing**.
- Every summary always attaches the mandatory disclaimer string before saving to PostgreSQL.
