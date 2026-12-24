# AyurVaani — AI-Assisted Healthcare Platform

AyurVaani connects **Patients**, **Doctors**, and **Administrators** in a centralized intake, voice-guided symptom collection, report management, and AI-assisted documentation workflow.

## Features Implemented
- **Supabase Auth, PostgreSQL & Private Storage**: Role-based access (`patient`, `doctor`, `admin`) with Row-Level Security (RLS) and private `medical-reports` storage bucket.
- **Post-Intake Token Generation**: Atomically generates a unique daily visit token (`AV-YYYYMMDD-NNNN`) via PostgreSQL trigger (`trg_assign_encounter_token`) when a patient completes intake.
- **Voice Command & Dictation Mode**: Browser Web Speech API (`en-IN` and `hi-IN`) for dictating answers and navigating questions using voice commands (`next`, `previous`, `clear`, `repeat`, `submit` and Hindi equivalents).
- **Gemini AI-Assisted Summarization**: Server-side NestJS integration with Google Gemini API producing structured clinical documentation summaries with explicit non-diagnostic disclaimers.
- **Doctor Approval Workflow**: Admin portal to approve/reject doctor registrations before doctors can access patient records.
- **Docker Containerization**: Multi-stage Dockerfiles for NestJS (`backend/`) and SvelteKit (`frontend/`) orchestrated via `docker-compose.yml`.

## Quick Start (Docker Compose)

1. Copy `.env.example` to `.env` and fill in `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
2. Build and start both containers:
   ```bash
   docker compose up --build
   ```
3. Open the app:
   - Frontend (SvelteKit): `http://localhost:3000`
   - Backend Health Check (NestJS): `http://localhost:3001/api/health`

## Cloud Deployment Notes
Both `backend` and `frontend` images are stateless and ready for:
- **AWS**: Push images to Amazon ECR and deploy to ECS Fargate or App Runner.
- **GCP**: Push images to Artifact Registry and deploy to Cloud Run (`--port 3001` for backend, `--port 3000` for frontend).
- **Azure**: Push images to Azure Container Registry and deploy to Azure Container Apps.
