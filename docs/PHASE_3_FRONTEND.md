# Phase 3 — SvelteKit Frontend UI Documentation

## Running Locally (Without Docker)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` (with the NestJS backend running on `http://localhost:4000`).

## UI Design System
- **Primary Brand Color:** Deep Teal (`#0D7377`) with Soft Teal tint (`#E6F4F4`).
- **Aesthetic:** Clean clinical workflow inspired by One Medical / Practo (Patient portal) and Linear (Doctor review split-pane & Admin queue).
- **Typography:** `Inter`.

## Screens Implemented
| Route | Role | Key Features |
| :--- | :--- | :--- |
| `/` | Public | Landing page highlighting voice intake, private storage, AI review & doctor approval |
| `/login`, `/signup`, `/forgot-password` | Public | Supabase Auth flows; Doctor signup collects specialization & license # |
| `/patient` | Patient | Profile snapshot (allergies, history, meds), New Intake CTA, submissions table |
| `/patient/profile` | Patient | Edit demographics, medical history, allergies, current medications |
| `/patient/intake` | Patient | Symptom form, **English (`en-IN`) / Hindi (`hi-IN`) Web Speech API voice input**, severity slider, PDF/PNG/JPEG report upload, optional instant AI summary |
| `/doctor` | Doctor | Pending-approval gate screen OR KPI dashboard + searchable encounter queue |
| `/doctor/encounters/[id]` | Doctor | Split-pane view: allergies banner, patient history, original text, private signed-URL report launcher, **AI-Assisted Summary + Disclaimer Banner**, review notes |
| `/admin` | Admin | KPI summary cards + tabbed Doctor Approval queue (`Pending`, `Approved`, `Rejected`, `All`) |
