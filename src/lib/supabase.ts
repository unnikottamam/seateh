import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL');
if (!supabaseAnonKey) throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY');

/**
 * Server-side admin client — uses service role key.
 * Has full DB access and bypasses Row Level Security.
 * NEVER expose to the browser.
 */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey || supabaseAnonKey, {
    auth: { persistSession: false },
});

/**
 * Browser client factory — uses the public anon key.
 * Call once per component/hook, not at module level.
 */
let supabaseBrowserClient: SupabaseClient | undefined;

export function createSupabaseBrowserClient() {
    if (!supabaseBrowserClient) {
        supabaseBrowserClient = createClient(supabaseUrl, supabaseAnonKey);
    }
    return supabaseBrowserClient;
}
