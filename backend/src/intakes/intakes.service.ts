import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class IntakesService {
  constructor(private readonly supabase: SupabaseService) {}

  async createIntake(
    patientId: string,
    dto: {
      chief_complaint: string;
      symptoms_text: string;
      symptom_duration?: string;
      severity?: number;
      input_language?: string;
      input_method?: 'text' | 'voice' | 'mixed';
      responses?: Record<string, unknown>;
      is_emergency?: boolean;
      triage_level?: 'normal' | 'urgent' | 'emergency';
    },
  ) {
    const isEmergency = Boolean(dto.is_emergency || dto.triage_level === 'emergency');
    const triageLevel = dto.triage_level || (isEmergency ? 'emergency' : 'normal');

    const { data, error } = await this.supabase.adminClient
      .from('encounters')
      .insert({
        patient_id: patientId,
        chief_complaint: dto.chief_complaint.trim(),
        symptoms_text: dto.symptoms_text.trim(),
        symptom_duration: dto.symptom_duration?.trim() || null,
        severity: dto.severity ?? null,
        input_language: dto.input_language || 'en-IN',
        input_method: dto.input_method || 'text',
        responses: dto.responses || {},
        is_emergency: isEmergency,
        triage_level: triageLevel,
        status: 'submitted',
      })
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async listByPatient(patientId: string) {
    const { data, error } = await this.supabase.adminClient
      .from('encounters')
      .select('*, medical_reports(*)')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }
    return data || [];
  }

  async getAuthorizedEncounter(encounterId: string, user: AuthenticatedUser) {
    const { data, error } = await this.supabase.adminClient
      .from('encounters')
      .select(
        '*, medical_reports(*), patient:profiles!encounters_patient_id_fkey(id, full_name, email, phone, date_of_birth, gender, medical_history, allergies, current_medications)',
      )
      .eq('id', encounterId)
      .single();

    if (error || !data) {
      throw new NotFoundException('Intake encounter not found.');
    }

    if (user.role === 'patient' && data.patient_id !== user.id) {
      throw new ForbiddenException('You can only view your own intake records.');
    }

    return data;
  }
}
