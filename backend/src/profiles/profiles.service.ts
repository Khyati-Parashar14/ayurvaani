import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfilesService {
  constructor(private readonly supabase: SupabaseService) {}

  async getMyProfile(userId: string) {
    const { data, error } = await this.supabase
      .getAdminClient()
      .from('profiles')
      .select(
        'id, email, full_name, role, approval_status, phone, date_of_birth, gender, medical_history, allergies, current_medications, specialization, license_number, created_at, updated_at',
      )
      .eq('id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundException('Profile not found');
    }
    return data;
  }

  async updateMyProfile(userId: string, dto: UpdateProfileDto) {
    // Only allow safe profile fields (role & approval_status are intentionally excluded)
    const { data, error } = await this.supabase
      .getAdminClient()
      .from('profiles')
      .update(dto)
      .eq('id', userId)
      .select(
        'id, email, full_name, role, approval_status, phone, date_of_birth, gender, medical_history, allergies, current_medications, specialization, license_number, created_at, updated_at',
      )
      .single();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    return data;
  }
}
