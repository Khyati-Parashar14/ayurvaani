export type UserRole = 'patient' | 'doctor' | 'admin';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type EncounterStatus = 'submitted' | 'summarized' | 'reviewed';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  approval_status: ApprovalStatus;
  phone?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  medical_history?: string;
  allergies?: string;
  current_medications?: string;
  specialization?: string | null;
  license_number?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AiStructuredSummary {
  chief_complaint_summary: string;
  symptom_highlights: string[];
  timeline_and_severity: string;
  relevant_background: {
    medical_history: string;
    allergies: string;
    current_medications: string;
  };
  suggested_clarifying_questions: string[];
  red_flags_to_verify: string[];
  disclaimer: string;
}

export interface MedicalReport {
  id: string;
  encounter_id?: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  uploaded_at: string;
}

export interface Encounter {
  id: string;
  patient_id: string;
  chief_complaint: string;
  symptoms_text?: string;
  symptom_duration?: string | null;
  severity?: number | null;
  input_language: string;
  input_method: 'text' | 'voice' | 'mixed';
  status: EncounterStatus;
  ai_summary?: AiStructuredSummary | null;
  ai_generated_at?: string | null;
  doctor_notes?: string | null;
  reviewed_at?: string | null;
  created_at: string;
  patient?: Partial<Profile>;
  reports?: MedicalReport[];
}

export interface AdminStats {
  total_patients: number;
  pending_doctors: number;
  approved_doctors: number;
  total_encounters: number;
}
