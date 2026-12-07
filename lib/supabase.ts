import { createClient } from "@supabase/supabase-js";

// Server-only client using the service_role key (bypasses RLS). Never import from client code.
export function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_PUBLISHABLE_KEY) missing in .env.local");
  return createClient(url, key);
}
