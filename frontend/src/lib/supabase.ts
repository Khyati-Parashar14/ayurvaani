import { createClient } from '@supabase/supabase-js';
import { env } from '$env/dynamic/public';

const supabaseUrl =
  env.PUBLIC_SUPABASE_URL || 'https://xiozzofdemhcgrvuotdu.supabase.co';
const supabaseAnonKey =
  env.PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_kDXLlSSzIlfxLMRUlC2TMQ_vWy3Rd1o';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
