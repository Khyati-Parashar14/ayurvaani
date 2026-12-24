import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolesGuard, SupabaseAuthGuard } from '../common/guards/auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser } from '../common/types/auth-user.interface';
import { EncountersService } from './encounters.service';
import { CreateEncounterDto } from './dto/create-encounter.dto';
import { ReviewEncounterDto } from './dto/review-encounter.dto';

@ApiTags('Encounters')
@ApiBearerAuth()
@UseGuards(SupabaseAuthGuard, RolesGuard)
@Controller('encounters')
export class EncountersController {
  constructor(private readonly encountersService: EncountersService) {}

  @Post()
  @Roles('patient')
  @ApiOperation({ summary: 'Submit a new patient symptom intake encounter' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateEncounterDto) {
    return this.encountersService.create(user, dto);
  }

  @Get()
  @Roles('patient', 'doctor', 'admin')
  @ApiOperation({ summary: 'List encounters (patients see own; approved doctors see all)' })
  list(@CurrentUser() user: AuthUser) {
    return this.encountersService.list(user);
  }

  @Get(':id')
  @Roles('patient', 'doctor', 'admin')
  @ApiOperation({ summary: 'Get encounter detail, patient background, reports, and AI summary' })
  getById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.encountersService.getById(id, user);
  }

  @Post(':id/summarize')
  @Roles('patient', 'doctor')
  @ApiOperation({ summary: 'Generate an AI-assisted structured summary using Google Gemini' })
  summarize(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.encountersService.generateSummary(id, user);
  }

  @Patch(':id/review')
  @Roles('doctor')
  @ApiOperation({ summary: 'Save doctor review notes and mark encounter as reviewed' })
  review(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ReviewEncounterDto,
  ) {
    return this.encountersService.review(id, user, dto);
  }
}
