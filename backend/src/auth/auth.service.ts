import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class AuthService {
  constructor(private readonly supabase: SupabaseService) {}

  async getProfile(userId: string) {
    const { data, error } = await this.supabase.adminClient
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundException('Profile not found.');
    }
    return data;
  }

  async bootstrapProfile(
    user: AuthenticatedUser,
    dto: {
      full_name?: string;
      requested_role?: 'patient' | 'doctor';
      phone?: string;
      specialization?: string;
      license_number?: string;
    },
  ) {
    const updates: Record<string, unknown> = {};
    if (dto.full_name) updates.full_name = dto.full_name.trim();
    if (dto.phone !== undefined) updates.phone = dto.phone.trim();

    // Never allow self-promoting to admin; only allow patient -> doctor registration if currently patient/pending
    if (dto.requested_role === 'doctor' && user.role !== 'admin') {
      updates.role = 'doctor';
      if (user.role === 'patient') {
        updates.approval_status = 'pending';
      }
      if (dto.specialization !== undefined) {
        updates.specialization = dto.specialization.trim();
      }
      if (dto.license_number !== undefined) {
        updates.license_number = dto.license_number.trim();
      }
    }

    if (Object.keys(updates).length === 0) {
      return this.getProfile(user.id);
    }

    const { data, error } = await this.supabase.adminClient
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select('*')
      .single();

    if (error) {
      throw error;
    }
    return data;
  }
}
