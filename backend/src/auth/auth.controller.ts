import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsOptional, IsString } from 'class-validator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { SupabaseAuthGuard } from '../common/guards/auth.guard';
import { AuthService } from './auth.service';

class BootstrapProfileDto {
  @IsOptional()
  @IsString()
  full_name?: string;

  @IsOptional()
  @IsIn(['patient', 'doctor'])
  requested_role?: 'patient' | 'doctor';

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  specialization?: string;

  @IsOptional()
  @IsString()
  license_number?: string;
}

@Controller('auth')
@UseGuards(SupabaseAuthGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  async getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getProfile(user.id);
  }

  @Post('bootstrap')
  async bootstrap(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BootstrapProfileDto,
  ) {
    return this.authService.bootstrapProfile(user, dto);
  }
}
