import { createClient } from '@supabase/supabase-js';
import { Database } from './database.types';

let client: ReturnType<typeof createClient<Database>> | null = null;

export const getSupabaseClient = () => {
  if (client) return client;
  
  client = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: {
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      },
    }
  );
  
  return client;
};