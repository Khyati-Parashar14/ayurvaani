import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class DoctorsService {
  constructor(private readonly supabase: SupabaseService) {}

  async listIntakes(token?: string, status?: string, triage?: string) {
    let query = this.supabase.adminClient
      .from('encounters')
      .select(
        '*, medical_reports(*), patient:profiles!encounters_patient_id_fkey(id, full_name, email, phone, date_of_birth, gender, medical_history, allergies, current_medications)',
      )
      .order('is_emergency', { ascending: false })
      .order('created_at', { ascending: false });

    if (token && token.trim()) {
      query = query.ilike('token_code', `%${token.trim()}%`);
    }
    if (status && ['submitted', 'summarized', 'reviewed'].includes(status)) {
      query = query.eq('status', status);
    }
    if (triage && ['normal', 'urgent', 'emergency'].includes(triage)) {
      query = query.eq('triage_level', triage);
    }

    const { data, error } = await query;
    if (error) {
      throw error;
    }
    return data || [];
  }

  async reviewIntake(
    encounterId: string,
    doctorId: string,
    dto: { doctor_notes?: string; status?: 'submitted' | 'summarized' | 'reviewed' },
  ) {
    const updates: Record<string, unknown> = {
      reviewed_by: doctorId,
      reviewed_at: new Date().toISOString(),
      status: dto.status || 'reviewed',
    };
    if (dto.doctor_notes !== undefined) {
      updates.doctor_notes = dto.doctor_notes;
    }

    const { data, error } = await this.supabase.adminClient
      .from('encounters')
      .update(updates)
      .eq('id', encounterId)
      .select('*')
      .single();

    if (error || !data) {
      throw new NotFoundException('Intake encounter not found.');
    }
    return data;
  }
}
