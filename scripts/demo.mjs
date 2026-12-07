// One-take demo: show the untagged input, run POST /api/triage, show the output.
// Usage: npm run demo   (needs `npm run dev` running; DEMO_URL overrides the address)
import { createClient } from "@supabase/supabase-js";

const URL_ = process.env.DEMO_URL ?? "http://localhost:3000/api/triage";
const s = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const cut = (t, n = 70) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
const line = "─".repeat(96);

// 1. INPUT
const { data: input, error } = await s
  .from("contact_messages")
  .select("message")
  .is("category", null)
  .order("created_at");
if (error) throw new Error(error.message);

console.log(`\n${line}\n 1 · INPUT: ${input.length} untagged messages in contact_messages\n${line}`);
input.forEach((r, i) => console.log(` ${String(i + 1).padStart(2)}. ${cut(r.message, 90)}`));
if (!input.length) {
  console.log("\n Nothing to triage. Add messages first: npm run demo:add -- 1\n");
  process.exit(0);
}

// 2. RUN
console.log(`\n${line}\n 2 · RUN: POST ${URL_}  (one Gemini call per message)\n${line}`);
const res = await fetch(URL_, {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.TRIAGE_SECRET}` },
});
const out = await res.json();
if (!res.ok) {
  console.error(` Failed (${res.status}): ${out.error}`);
  process.exit(1);
}

// 3. OUTPUT
console.log(`\n${line}\n 3 · OUTPUT: labels written back to Supabase\n${line}`);
console.log(` ${"MESSAGE".padEnd(72)}${"CATEGORY".padEnd(12)}URGENT`);
for (const r of out.results) {
  console.log(` ${cut(r.message).padEnd(72)}${r.category.padEnd(12)}${r.urgent ? "YES" : "no"}`);
}
const urgent = out.results.filter((r) => r.urgent);
console.log(`\n ${out.labelled} labelled in ${out.seconds} s · ${out.tokens} tokens · ${urgent.length} urgent`);
urgent.forEach((r) => console.log(`   ! ${cut(r.message, 90)}`));
console.log();
