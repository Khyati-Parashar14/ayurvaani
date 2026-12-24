import { Controller, Param, Post, UseGuards } from '@nestjs/common';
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
import { AiService } from './ai.service';

@Controller('intakes')
@UseGuards(SupabaseAuthGuard, RolesGuard, ApprovedDoctorGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post(':id/summarize')
  @Roles('patient', 'doctor', 'admin')
  summarize(
    @Param('id') encounterId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.aiService.summarizeEncounter(encounterId, user);
  }
}
