import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class AdminService {
  constructor(private readonly supabase: SupabaseService) {}

  async listDoctors() {
    const { data, error } = await this.supabase.adminClient
      .from('profiles')
      .select(
        'id, email, full_name, phone, role, approval_status, specialization, license_number, created_at',
      )
      .eq('role', 'doctor')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }
    return data || [];
  }

  async updateDoctorApproval(
    doctorId: string,
    approvalStatus: 'pending' | 'approved' | 'rejected',
  ) {
    const { data, error } = await this.supabase.adminClient
      .from('profiles')
      .update({ approval_status: approvalStatus })
      .eq('id', doctorId)
      .eq('role', 'doctor')
      .select(
        'id, email, full_name, role, approval_status, specialization, license_number',
      )
      .single();

    if (error || !data) {
      throw new NotFoundException('Doctor profile not found.');
    }
    return data;
  }
}
