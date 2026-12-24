import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { AiService } from '../ai/ai.service';
import { AuthUser } from '../common/types/auth-user.interface';
import { CreateEncounterDto } from './dto/create-encounter.dto';
import { ReviewEncounterDto } from './dto/review-encounter.dto';

@Injectable()
export class EncountersService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly aiService: AiService,
  ) {}

  async create(patient: AuthUser, dto: CreateEncounterDto) {
    const { data, error } = await this.supabase
      .getAdminClient()
      .from('encounters')
      .insert({
        patient_id: patient.id,
        chief_complaint: dto.chief_complaint,
        symptoms_text: dto.symptoms_text,
        symptom_duration: dto.symptom_duration || null,
        severity: dto.severity ?? null,
        input_language: dto.input_language || 'en-IN',
        input_method: dto.input_method || 'text',
        status: 'submitted',
      })
      .select()
      .single();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    return data;
  }

  async list(user: AuthUser) {
    const client = this.supabase.getAdminClient();
    let query = client
      .from('encounters')
      .select(
        `
        id,
        patient_id,
        chief_complaint,
        symptom_duration,
        severity,
        input_language,
        input_method,
        status,
        ai_generated_at,
        reviewed_at,
        created_at,
        patient:profiles!encounters_patient_id_fkey(id, full_name, email, allergies)
      `,
      )
      .order('created_at', { ascending: false });

    if (user.role === 'patient') {
      query = query.eq('patient_id', user.id);
    } else if (user.role === 'doctor') {
      if (user.approval_status !== 'approved') {
        throw new ForbiddenException('Doctor account is pending administrator approval');
      }
    } else if (user.role !== 'admin') {
      throw new ForbiddenException('Unauthorized role');
    }

    const { data, error } = await query;
    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    return data;
  }

  async getById(id: string, user: AuthUser) {
    const client = this.supabase.getAdminClient();
    const { data, error } = await client
      .from('encounters')
      .select(
        `
        *,
        patient:profiles!encounters_patient_id_fkey(
          id, full_name, email, phone, date_of_birth, gender,
          medical_history, allergies, current_medications
        ),
        reports:medical_reports(
          id, file_name, mime_type, file_size_bytes, uploaded_at
        )
      `,
      )
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException('Encounter not found');
    }

    this.assertEncounterReadAccess(data.patient_id, user);
    return data;
  }

  async generateSummary(id: string, user: AuthUser) {
    const encounter = await this.getById(id, user);
    const patient = encounter.patient;

    const summary = await this.aiService.summarizeEncounter({
      chiefComplaint: encounter.chief_complaint,
      symptomsText: encounter.symptoms_text,
      symptomDuration: encounter.symptom_duration,
      severity: encounter.severity,
      medicalHistory: patient?.medical_history,
      allergies: patient?.allergies,
      currentMedications: patient?.current_medications,
      inputLanguage: encounter.input_language,
    });

    const nextStatus = encounter.status === 'reviewed' ? 'reviewed' : 'summarized';
    const { data, error } = await this.supabase
      .getAdminClient()
      .from('encounters')
      .update({
        ai_summary: summary,
        ai_generated_at: new Date().toISOString(),
        status: nextStatus,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    return data;
  }

  async review(id: string, doctor: AuthUser, dto: ReviewEncounterDto) {
    // Ensure encounter exists
    await this.getById(id, doctor);

    const { data, error } = await this.supabase
      .getAdminClient()
      .from('encounters')
      .update({
        doctor_notes: dto.doctor_notes,
        reviewed_by: doctor.id,
        assigned_doctor_id: doctor.id,
        reviewed_at: new Date().toISOString(),
        status: 'reviewed',
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    return data;
  }

  private assertEncounterReadAccess(patientId: string, user: AuthUser) {
    if (user.role === 'patient' && patientId !== user.id) {
      throw new ForbiddenException('You can only view your own medical records');
    }
    if (user.role === 'doctor' && user.approval_status !== 'approved') {
      throw new ForbiddenException('Doctor account is pending administrator approval');
    }
  }
}
