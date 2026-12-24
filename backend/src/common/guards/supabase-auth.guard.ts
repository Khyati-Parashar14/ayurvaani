import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { SupabaseService } from '../../config/supabase.service';
import { AuthUser } from '../types/auth-user.interface';

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(private readonly supabase: SupabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or malformed Authorization Bearer token');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedException('Empty access token');
    }

    const client = this.supabase.getAdminClient();
    const { data: userData, error: userError } = await client.auth.getUser(token);

    if (userError || !userData.user) {
      throw new UnauthorizedException('Invalid or expired access token');
    }

        const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('id, email, full_name, role, approval_status')
      .eq('id', userData.user.id)
      .single();

    if (profileError || !profile) {
      console.error('Profile lookup failed:', { userId: userData.user.id, profileError });
      throw new UnauthorizedException(
        profileError?.message || 'User profile not found in database',
      );
    }

    request.user = profile as AuthUser;
    return true;

  }
}
