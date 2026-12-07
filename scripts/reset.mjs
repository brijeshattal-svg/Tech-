// Clears labels so a run starts from zero. Usage: npm run reset
import { createClient } from "@supabase/supabase-js";
const s = createClient(process.env.SUPABASE_URL, (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY));
const { error } = await s
  .from("contact_messages")
  .update({ category: null, urgent: null })
  .not("id", "is", null);
console.log(error ? error.message : "labels cleared");
