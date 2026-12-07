// Adds a fresh set of untagged messages for a live demo.
// Usage: npm run demo:add -- 1   (or 2 for a second take)
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const set = process.argv[2] ?? "1";
const sets = JSON.parse(readFileSync(new URL("./demo-messages.json", import.meta.url), "utf8"));
if (!sets[set]) {
  console.error(`No demo set "${set}". Choose one of: ${Object.keys(sets).join(", ")}`);
  process.exit(1);
}

const s = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const { error } = await s.from("contact_messages").insert(sets[set].map((message) => ({ message })));
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`Added ${sets[set].length} new untagged messages (set ${set}).`);
