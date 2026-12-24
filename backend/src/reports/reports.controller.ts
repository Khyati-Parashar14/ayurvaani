import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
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
import { ReportsService } from './reports.service';

@Controller()
@UseGuards(SupabaseAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post(['intakes/:id/reports', 'reports/:id'])
  @Roles('patient')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadReport(
    @Param('id') encounterId: string,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Please attach a medical report file.');
    }
    return this.reportsService.uploadReport(encounterId, user.id, file);
  }

  @Get('reports/:id/url')
  @Roles('patient', 'doctor', 'admin')
  @UseGuards(ApprovedDoctorGuard)
  getSignedUrl(
    @Param('id') reportId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.getSignedUrl(reportId, user);
  }
}
