// Cliente de Supabase. Las consultas pasan por el modo sin conexión (src/lib/offline.ts).
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { createOfflineFetch, initOffline } from '@/lib/offline';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
  global: { fetch: createOfflineFetch() },
});

// Al volver la conexión, los cambios guardados se envían con la sesión de ese momento.
initOffline({
  headers: async () => {
    const { data } = await supabase.auth.getSession();
    return {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${data.session?.access_token ?? SUPABASE_PUBLISHABLE_KEY}`,
    };
  },
});
