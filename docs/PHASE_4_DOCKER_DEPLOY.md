# Phase 4 — Docker Containerization, Cloud Deployment & Demo Guide

## 1. Run Locally with Docker Compose

From the project root (`ayurvaani/`):

```powershell
# 1. Create your .env file from the template and fill in your Supabase & Gemini keys
Copy-Item .env.example .env

# 2. Build and start both containers
docker compose up --build -d

# 3. Check container health
docker compose ps
docker compose logs -f
```

### Verify Services
| Service | URL |
| :--- | :--- |
| SvelteKit Frontend | `http://localhost:3000` |
| NestJS API Health | `http://localhost:4000/api/health` |
| Swagger API Docs | `http://localhost:4000/api/docs` |

To stop and remove containers:
```powershell
docker compose down
```

---

## 2. Cloud Deployment Options

### Option A — Google Cloud Run (Fastest Serverless Container Deploy)

```bash
# Deploy Backend (NestJS)
gcloud run deploy ayurvaani-backend \
  --source ./backend \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 4000 \
  --set-env-vars "SUPABASE_URL=...,SUPABASE_ANON_KEY=...,SUPABASE_SERVICE_ROLE_KEY=...,GEMINI_API_KEY=...,FRONTEND_ORIGIN=https://YOUR_FRONTEND_URL"

# Deploy Frontend (SvelteKit)
gcloud run deploy ayurvaani-frontend \
  --source ./frontend \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 3000 \
  --set-env-vars "PUBLIC_SUPABASE_URL=...,PUBLIC_SUPABASE_ANON_KEY=...,PUBLIC_API_BASE_URL=https://YOUR_BACKEND_URL/api"
```

### Option B — AWS EC2 (Runs the exact `docker-compose.yml`)
1. Launch an **Ubuntu 24.04** `t3.small` instance.
2. Security Group inbound rules: SSH (`22`), HTTP (`80`), Frontend (`3000`), Backend (`4000`).
3. Install Docker & Docker Compose, clone the repo, copy `.env.example` to `.env`, update `FRONTEND_ORIGIN` and `PUBLIC_API_BASE_URL` with your EC2 public IP/domain.
4. Run `docker compose up --build -d`.

### Option C — Azure Container Apps
Use `az containerapp up` for `./backend` (port `4000`) and `./frontend` (port `3000`) with the same environment variables as above.

---

## 3. Troubleshooting
- **Frontend cannot reach backend (CORS error):** Make sure `FRONTEND_ORIGIN` in `.env` exactly matches the browser URL (e.g., `http://localhost:3000` with no trailing slash).
- **Doctor sees `403 Forbidden`:** Log in as Admin (`/admin`) and approve the doctor account.
- **AI summary fails:** Confirm `GEMINI_API_KEY` is valid and `GEMINI_MODEL` is set (default: `gemini-2.5-flash`).
- **Report upload fails:** Confirm `supabase/schema.sql` ran completely and the private bucket `medical-reports` exists.

---

## 4. 5-Minute Interview Demo Script (Synthetic Data Only)
1. **Landing & Auth:** Show `/` and sign up as a **Patient** (`patient.demo@ayurvaani.test`).
2. **Medical Profile:** Add synthetic history (`Mild seasonal asthma`), allergies (`Penicillin`), and medications (`Salbutamol inhaler PRN`).
3. **Voice Intake & Upload:** Go to **New Symptom Intake**, dictate symptoms in **English or Hindi**, attach a sample PDF lab report, and submit.
4. **Doctor Gate:** Sign up as a **Doctor** (`doctor.demo@ayurvaani.test`) and show they are blocked on **Pending Administrator Approval**.
5. **Admin Approval:** Sign in as `admin@ayurvaani.demo` → `/admin` → click **Approve**.
6. **Doctor Review & AI Summary:** Sign back in as the doctor → open the encounter → show allergies highlighted, click **Generate/Regenerate Summary**, point out the **AI Disclaimer Banner**, open the report via **signed URL**, enter review notes, and click **Save & Mark Reviewed**.
7. **Wrap Up:** Show `docker compose ps` and `http://localhost:4000/api/docs` (Swagger).
