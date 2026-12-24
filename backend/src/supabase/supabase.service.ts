import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  private readonly url: string;
  private readonly serviceRoleKey: string;
  private readonly anonKey: string;
  public readonly adminClient: SupabaseClient;

  constructor(private readonly config: ConfigService) {
    this.url = this.config.get<string>('SUPABASE_URL') || '';
    this.serviceRoleKey = this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY') || '';
    this.anonKey = this.config.get<string>('SUPABASE_ANON_KEY') || '';

    if (!this.url || !this.serviceRoleKey) {
      throw new InternalServerErrorException(
        'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.',
      );
    }

    this.adminClient = createClient(this.url, this.serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  getAdminClient(): SupabaseClient {
    return this.adminClient;
  }

  /**
   * Returns a request-scoped Supabase client using the caller's JWT so RLS applies.
   */
  getUserClient(accessToken: string): SupabaseClient {
    return createClient(this.url, this.anonKey || this.serviceRoleKey, {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
}
