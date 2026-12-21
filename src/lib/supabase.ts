import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supabase's "Connect" snippet calls it PUBLISHABLE_KEY; older docs call it ANON_KEY. Accept both.
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** null until .env.local has the project URL and key (the app then shows setup help). */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
