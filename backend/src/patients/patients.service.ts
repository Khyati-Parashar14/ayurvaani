import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class PatientsService {
  constructor(private readonly supabase: SupabaseService) {}

  async getProfile(userId: string) {
    const { data, error } = await this.supabase.adminClient
      .from('profiles')
      .select(
        'id, email, full_name, phone, date_of_birth, gender, medical_history, allergies, current_medications, updated_at',
      )
      .eq('id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundException('Patient profile not found.');
    }
    return data;
  }

  async updateProfile(userId: string, dto: Record<string, unknown>) {
    const allowedFields = [
      'full_name',
      'phone',
      'date_of_birth',
      'gender',
      'medical_history',
      'allergies',
      'current_medications',
    ];

    const payload: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (dto[key] !== undefined) {
        payload[key] = dto[key] === '' && key === 'date_of_birth' ? null : dto[key];
      }
    }

    const { data, error } = await this.supabase.adminClient
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select(
        'id, email, full_name, phone, date_of_birth, gender, medical_history, allergies, current_medications, updated_at',
      )
      .single();

    if (error) {
      throw error;
    }
    return data;
  }
}
