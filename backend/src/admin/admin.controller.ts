import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { IsIn } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard, SupabaseAuthGuard } from '../common/guards/auth.guard';
import { AdminService } from './admin.service';

class UpdateApprovalDto {
  @IsIn(['pending', 'approved', 'rejected'])
  approval_status: 'pending' | 'approved' | 'rejected';
}

@Controller('admin')
@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('doctors')
  listDoctors() {
    return this.adminService.listDoctors();
  }

  @Patch('doctors/:id/approval')
  updateApproval(
    @Param('id') doctorId: string,
    @Body() dto: UpdateApprovalDto,
  ) {
    return this.adminService.updateDoctorApproval(doctorId, dto.approval_status);
  }
}
