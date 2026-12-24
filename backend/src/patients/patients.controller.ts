import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard, SupabaseAuthGuard } from '../common/guards/auth.guard';
import { PatientsService } from './patients.service';

class UpdatePatientProfileDto {
  @IsOptional()
  @IsString()
  full_name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  date_of_birth?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsString()
  medical_history?: string;

  @IsOptional()
  @IsString()
  allergies?: string;

  @IsOptional()
  @IsString()
  current_medications?: string;
}

@Controller('patients')
@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles('patient')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get('profile')
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.patientsService.getProfile(user.id);
  }

  @Put('profile')
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdatePatientProfileDto,
  ) {
    return this.patientsService.updateProfile(user.id, { ...dto });
  }
}
