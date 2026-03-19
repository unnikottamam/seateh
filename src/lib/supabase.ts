import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL');
if (!supabaseAnonKey) throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY');


/**
 * Singleton for browser client.
 */
let supabaseBrowserClient: SupabaseClient | undefined;

export function createSupabaseBrowserClient() {
    if (typeof window === 'undefined') {
        return {} as SupabaseClient;
    }

    if (!supabaseBrowserClient) {
        supabaseBrowserClient = createClient(supabaseUrl, supabaseAnonKey);
    }
    return supabaseBrowserClient;
}

/**
 * Server-side admin client — uses service role key.
 * Guarded to prevent multiple instances or browser-side instantiation.
 */
export const supabaseAdmin = (typeof window === 'undefined' && supabaseServiceKey)
    ? createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false },
    })
    : ({} as SupabaseClient);
