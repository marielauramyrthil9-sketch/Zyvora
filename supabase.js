import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'COLLE_TON_PROJECT_URL_ICI';

const SUPABASE_ANON_KEY = 'COLLE_TA_PUBLISHABLE_KEY_ICI';

export const configured =
  SUPABASE_URL.startsWith('https://') &&
  SUPABASE_ANON_KEY.length > 0;

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
