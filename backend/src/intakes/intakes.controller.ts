import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';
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
import { IntakesService } from './intakes.service';

class CreateIntakeDto {
  @IsString()
  @MinLength(2)
  chief_complaint: string;

  @IsString()
  @MinLength(2)
  symptoms_text: string;

  @IsOptional()
  @IsString()
  symptom_duration?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  severity?: number;

  @IsOptional()
  @IsIn(['en-IN', 'hi-IN', 'en', 'hi'])
  input_language?: string;

  @IsOptional()
  @IsIn(['text', 'voice', 'mixed'])
  input_method?: 'text' | 'voice' | 'mixed';

  @IsOptional()
  @IsObject()
  responses?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  is_emergency?: boolean;

  @IsOptional()
  @IsIn(['normal', 'urgent', 'emergency'])
  triage_level?: 'normal' | 'urgent' | 'emergency';
}

@Controller('intakes')
@UseGuards(SupabaseAuthGuard, RolesGuard)
export class IntakesController {
  constructor(private readonly intakesService: IntakesService) {}

  @Post()
  @Roles('patient')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateIntakeDto,
  ) {
    return this.intakesService.createIntake(user.id, dto);
  }

  @Get('my')
  @Roles('patient')
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.intakesService.listByPatient(user.id);
  }

  @Get(':id')
  @Roles('patient', 'doctor', 'admin')
  @UseGuards(ApprovedDoctorGuard)
  getOne(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.intakesService.getAuthorizedEncounter(id, user);
  }
}
