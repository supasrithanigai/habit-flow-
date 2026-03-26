import { createClient } from '@supabase/supabase-js';

const getSupabaseConfig = () => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return { url, key };
};

const createSupabaseClient = () => {
  const { url, key } = getSupabaseConfig();
  
  if (!url || !key) {
    console.warn("Supabase URL or Anon Key is missing. Please check your environment variables.");
    // Return a proxy that throws a clear error if any property is accessed
    return new Proxy({}, {
      get: (_, prop) => {
        throw new Error(`Supabase is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables. (Attempted to access: ${String(prop)})`);
      }
    }) as any;
  }
  
  return createClient(url, key);
};

export const supabase = createSupabaseClient();
