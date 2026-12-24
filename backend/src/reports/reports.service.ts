import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { SupabaseService } from '../supabase/supabase.service';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

@Injectable()
export class ReportsService {
  private readonly bucket = 'medical-reports';

  constructor(private readonly supabase: SupabaseService) {}

  async uploadReport(
    encounterId: string,
    patientId: string,
    file: Express.Multer.File,
  ) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Unsupported file type. Allowed: PDF, PNG, JPEG, WEBP.',
      );
    }

    const { data: encounter, error: encError } = await this.supabase.adminClient
      .from('encounters')
      .select('id, patient_id')
      .eq('id', encounterId)
      .single();

    if (encError || !encounter) {
      throw new NotFoundException('Intake encounter not found.');
    }
    if (encounter.patient_id !== patientId) {
      throw new ForbiddenException(
        'You can only upload reports to your own intake.',
      );
    }

    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${patientId}/${encounterId}/${Date.now()}-${sanitizedName}`;

    const { error: uploadError } = await this.supabase.adminClient.storage
      .from(this.bucket)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data: record, error: insertError } = await this.supabase.adminClient
      .from('medical_reports')
      .insert({
        encounter_id: encounterId,
        patient_id: patientId,
        file_name: file.originalname,
        storage_path: storagePath,
        mime_type: file.mimetype,
        file_size_bytes: file.size,
      })
      .select('*')
      .single();

    if (insertError) {
      throw insertError;
    }

    return record;
  }

  async getSignedUrl(reportId: string, user: AuthenticatedUser) {
    const { data: report, error } = await this.supabase.adminClient
      .from('medical_reports')
      .select('*')
      .eq('id', reportId)
      .single();

    if (error || !report) {
      throw new NotFoundException('Medical report not found.');
    }

    if (user.role === 'patient' && report.patient_id !== user.id) {
      throw new ForbiddenException('Access denied to this medical report.');
    }

    const { data: signed, error: signError } =
      await this.supabase.adminClient.storage
        .from(this.bucket)
        .createSignedUrl(report.storage_path, 300);

    if (signError || !signed) {
      throw signError || new NotFoundException('Could not create signed URL.');
    }

    return {
      id: report.id,
      file_name: report.file_name,
      mime_type: report.mime_type,
      signed_url: signed.signedUrl,
      expires_in_seconds: 300,
    };
  }
}
