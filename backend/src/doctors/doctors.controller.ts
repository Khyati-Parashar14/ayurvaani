import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IsIn, IsOptional, IsString } from 'class-validator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  ApprovedDoctorGuard,
  RolesGuard,
  SupabaseAuthGuard,
} from '../common/guards/auth.guard';
import { DoctorsService } from './doctors.service';

class ReviewEncounterDto {
  @IsOptional()
  @IsString()
  doctor_notes?: string;

  @IsOptional()
  @IsIn(['submitted', 'summarized', 'reviewed'])
  status?: 'submitted' | 'summarized' | 'reviewed';
}

@Controller('doctor')
@UseGuards(SupabaseAuthGuard, RolesGuard, ApprovedDoctorGuard)
@Roles('doctor', 'admin')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Get('intakes')
  listIntakes(
    @Query('token') token?: string,
    @Query('status') status?: string,
    @Query('triage') triage?: string,
  ) {
    return this.doctorsService.listIntakes(token, status, triage);
  }

  @Patch('intakes/:id/review')
  reviewIntake(
    @Param('id') encounterId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReviewEncounterDto,
  ) {
    return this.doctorsService.reviewIntake(encounterId, user.id, dto);
  }
}
