import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { SupabaseService } from '../supabase/supabase.service';

const MEDICAL_DISCLAIMER =
  'AI-assisted documentation summary for clinician review only. This is not a medical diagnosis and does not replace evaluation by a qualified healthcare professional.';

@Injectable()
export class AiService {
  private readonly geminiApiKey: string;
  private readonly modelName: string;

  constructor(
    private readonly supabase: SupabaseService,
    private readonly config: ConfigService,
  ) {
    this.geminiApiKey = this.config.get<string>('GEMINI_API_KEY') || '';
    this.modelName =
      this.config.get<string>('GEMINI_MODEL') || 'gemini-2.5-flash';
  }

  async summarizeEncounter(
    encounterOrId: string | Record<string, any>,
    user?: AuthenticatedUser,
  ) {
    if (typeof encounterOrId !== 'string') {
      return this.generateStructuredSummary({
        token_code: encounterOrId.tokenCode || 'N/A',
        chief_complaint: encounterOrId.chiefComplaint,
        symptoms_text: encounterOrId.symptomsText,
        symptom_duration: encounterOrId.symptomDuration,
        severity: encounterOrId.severity,
        input_language: encounterOrId.inputLanguage,
        patient: {
          medical_history: encounterOrId.medicalHistory,
          allergies: encounterOrId.allergies,
          current_medications: encounterOrId.currentMedications,
        },
      });
    }

    const encounterId = encounterOrId;
    const { data: encounter, error } = await this.supabase.adminClient
      .from('encounters')
      .select(
        '*, patient:profiles!encounters_patient_id_fkey(full_name, date_of_birth, gender, medical_history, allergies, current_medications)',
      )
      .eq('id', encounterId)
      .single();

    if (error || !encounter) {
      throw new NotFoundException('Intake encounter not found.');
    }

    if (user?.role === 'patient' && encounter.patient_id !== user.id) {
      throw new ForbiddenException(
        'You can only summarize your own intake records.',
      );
    }

    const summary = await this.generateStructuredSummary(encounter);
    const nextStatus =
      encounter.status === 'reviewed' ? 'reviewed' : 'summarized';

    const { data: updated, error: updateError } =
      await this.supabase.adminClient
        .from('encounters')
        .update({
          ai_summary: summary,
          ai_generated_at: new Date().toISOString(),
          status: nextStatus,
        })
        .eq('id', encounterId)
        .select('*')
        .single();

    if (updateError) {
      throw updateError;
    }

    return updated;
  }

  private async generateStructuredSummary(encounter: any) {
    const patient = encounter.patient || {};
    const promptPayload = {
      token_code: encounter.token_code,
      chief_complaint: encounter.chief_complaint,
      symptoms_text: encounter.symptoms_text,
      symptom_duration: encounter.symptom_duration,
      severity_1_to_10: encounter.severity,
      input_language: encounter.input_language,
      structured_responses: encounter.responses || {},
      patient_context: {
        gender: patient.gender || 'Not specified',
        medical_history: patient.medical_history || 'None reported',
        allergies: patient.allergies || 'None reported',
        current_medications: patient.current_medications || 'None reported',
      },
    };

    if (!this.geminiApiKey) {
      return {
        mode: 'fallback-no-api-key',
        chief_complaint: encounter.chief_complaint,
        summary_overview: `Patient (${encounter.token_code}) reports: ${encounter.chief_complaint}. Symptoms: ${encounter.symptoms_text}. Duration: ${encounter.symptom_duration || 'Not specified'}. Severity: ${encounter.severity ?? 'Not specified'}/10.`,
        symptom_timeline: encounter.symptom_duration || 'Not specified',
        relevant_history_and_allergies: {
          medical_history: patient.medical_history || 'None reported',
          allergies: patient.allergies || 'None reported',
          current_medications: patient.current_medications || 'None reported',
        },
        suggested_doctor_questions: [
          'Confirm onset, progression, and triggers of the chief complaint.',
          'Verify allergies and current medication adherence.',
        ],
        red_flags_to_verify: [
          'Assess vital signs and rule out acute distress.',
        ],
        disclaimer: MEDICAL_DISCLAIMER,
      };
    }

    const genAI = new GoogleGenerativeAI(this.geminiApiKey);
    const model = genAI.getGenerativeModel({
      model: this.modelName,
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const instruction = `You are a clinical documentation assistant for AyurVaani.
Organize the patient-submitted intake information below into a clear, objective JSON object for a qualified doctor to review.
Do NOT diagnose or prescribe treatment. Translate any Hindi patient text into clear English clinical notes while preserving key patient-reported terms.
Return strictly valid JSON with these keys:
{
  "summary_overview": "concise 2-3 sentence clinical summary",
  "chief_complaint": "string",
  "symptom_timeline": "string",
  "relevant_history_and_allergies": {
    "medical_history": "string",
    "allergies": "string",
    "current_medications": "string"
  },
  "suggested_doctor_questions": ["string"],
  "red_flags_to_verify": ["string"]
}

Patient Intake Data:
${JSON.stringify(promptPayload, null, 2)}`;

    try {
      const result = await model.generateContent(instruction);
      const rawText = result.response.text();
      const parsed = JSON.parse(rawText);
      return {
        mode: 'gemini',
        model: this.modelName,
        ...parsed,
        disclaimer: MEDICAL_DISCLAIMER,
      };
    } catch (err) {
      return {
        mode: 'fallback-gemini-error',
        chief_complaint: encounter.chief_complaint,
        summary_overview: `Patient (${encounter.token_code}) reports ${encounter.chief_complaint}. Symptoms: ${encounter.symptoms_text}.`,
        symptom_timeline: encounter.symptom_duration || 'Not specified',
        relevant_history_and_allergies: {
          medical_history: patient.medical_history || 'None reported',
          allergies: patient.allergies || 'None reported',
          current_medications: patient.current_medications || 'None reported',
        },
        suggested_doctor_questions: [
          'Review raw patient intake and attached medical reports.',
        ],
        red_flags_to_verify: ['Verify clinical urgency during consultation.'],
        disclaimer: MEDICAL_DISCLAIMER,
        error_note: err instanceof Error ? err.message : 'Gemini call failed',
      };
    }
  }
}
