# AyurVaani — AI-Assisted Healthcare Intake & Triage Platform

AyurVaani connects **Patients** and **Clinicians** in a voice-first OPD intake, emergency triage, visit token generation, medical report management, and Gemini AI-assisted documentation workflow.

## Implemented Features
- **Supabase Auth, PostgreSQL & Private Storage**: Role-based access (`patient`, `doctor`) with Row-Level Security (RLS) and private `medical-reports` storage bucket.
- **7-Step Guided Patient Kiosk**: `Language (English / हिन्दी)` → `Login (New / Returning Patient, optional Email ID)` → `Profile & Consent` → `Voice & Touch Interview` → `Documents & AV-Token` → `AI Summary` → `Done`.
- **Emergency Triage Desk**: Fast-track `/patient?triage=emergency` intake that flags encounters (`is_emergency = true`, `triage_level = 'emergency'`) and pins them to the top of the Physician Dashboard.
- **Atomic Visit Token Generation**: PostgreSQL trigger (`trg_assign_encounter_token`) assigns sequential daily tokens (`AV-YYYYMMDD-NNNN`).
- **Voice Command & Dictation Mode**: Browser Web Speech API (`en-IN` and `hi-IN`) with automatic mic pause during question readback and hands-free commands (`next`, `previous`, `clear`, `repeat`, `submit`).
- **Gemini AI-Assisted Summarization**: Server-side NestJS integration with Google Gemini API producing structured clinical drafts with non-diagnostic disclaimers.

---

## 1. Local Docker Deployment

1. Ensure `.env` exists in the project root (copied from `.env.example`) with `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY`.
2. Build and start both containers in detached mode:
   ```powershell
   docker compose up --build -d
   docker compose ps
   ```
3. Verify endpoints:
   - **Frontend (SvelteKit)**: `http://localhost:3000`
   - **Backend Health (NestJS)**: `http://localhost:3001/api/health`

---

## 2. Cloud Deployment Options

> **Important**: When deploying to the cloud, update `FRONTEND_URL` (on Backend) and `PUBLIC_API_URL` (on Frontend) to your deployed HTTPS URLs, and add your deployed Frontend URL to **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.

### Option A: Google Cloud Run (Fastest)
```bash
# 1. Deploy Backend
gcloud run deploy ayurvaani-backend \
  --source ./backend \
  --region asia-south1 \
  --port 3001 \
  --allow-unauthenticated \
  --set-env-vars "SUPABASE_URL=...,SUPABASE_ANON_KEY=...,SUPABASE_SERVICE_ROLE_KEY=...,GEMINI_API_KEY=...,GEMINI_MODEL=gemini-2.5-flash,FRONTEND_URL=https://YOUR_FRONTEND_URL"

# 2. Deploy Frontend (use the backend URL printed above for PUBLIC_API_URL)
gcloud run deploy ayurvaani-frontend \
  --source ./frontend \
  --region asia-south1 \
  --port 3000 \
  --allow-unauthenticated \
  --set-env-vars "PUBLIC_SUPABASE_URL=...,PUBLIC_SUPABASE_ANON_KEY=...,PUBLIC_API_URL=https://YOUR_BACKEND_URL"
```

### Option B: Azure Container Apps
```bash
az containerapp up --name ayurvaani-backend --source ./backend --ingress external --target-port 3001 --env-vars SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... GEMINI_API_KEY=... FRONTEND_URL=https://YOUR_FRONTEND_URL
az containerapp up --name ayurvaani-frontend --source ./frontend --ingress external --target-port 3000 --env-vars PUBLIC_SUPABASE_URL=... PUBLIC_SUPABASE_ANON_KEY=... PUBLIC_API_URL=https://YOUR_BACKEND_URL
```

### Option C: AWS (Amazon ECR + App Runner / ECS Fargate)
1. Build and push `ayurvaani-backend` and `ayurvaani-frontend` images to Amazon ECR.
2. Create two App Runner services (or ECS Fargate tasks) pointing to ports `3001` (backend) and `3000` (frontend) with the environment variables from `.env.example`.
