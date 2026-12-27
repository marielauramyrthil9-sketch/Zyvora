import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://xiyhkomfeqebpxyqqmgw.supabase.co';

const SUPABASE_ANON_KEY = 'sb_publishable_SB6yR7kK1TNBoAla325J0w_0kHsNBh2';

export const configured =
  SUPABASE_URL.startsWith('https://') &&
  SUPABASE_ANON_KEY.length > 0;

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
