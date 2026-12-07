// Approach A: the WORKFLOW. We write the steps; the model only fills in the label.
// fetch untagged rows -> one Gemini call per message -> write the label back.
import { NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase";

const CATEGORIES = ["question", "complaint", "order", "spam", "job"] as const;
const MODEL = process.env.TRIAGE_MODEL || "gemini-3.5-flash-lite";

const SYSTEM = `You triage contact messages for Crumb & Co., a bakery.
Pick exactly one category:
- question: asks whether something is available, or asks for info (even if it mentions a date or need), without giving a quantity or asking to place an order
- complaint: reports a problem with a past order or service
- order: gives a quantity of items and/or asks for a price or quote to place an order
- spam: scams, get-rich-quick, unsolicited promotion
- job: applying for or asking about a job at the bakery
Set urgent to true ONLY for a complaint about something that already went wrong
(late, damaged, wrong, unsafe or unpaid order) that needs an apology or fix right away.
Questions, orders, spam and job applications are NEVER urgent, even if they mention a date.`;

async function withRetry(call: () => Promise<Response>) {
  let res = await call();
  for (let i = 0; i < 4 && (res.status === 429 || res.status >= 500); i++) {
    await new Promise((r) => setTimeout(r, 2000 * 2 ** i));
    res = await call();
  }
  return res;
}

async function classify(message: string) {
  const res = await withRetry(() => fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              category: { type: "STRING", enum: [...CATEGORIES] },
              urgent: { type: "BOOLEAN" },
            },
            required: ["category", "urgent"],
          },
        },
      }),
    }
  ));
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message ?? "Gemini call failed");
  const parsed = JSON.parse(data.candidates[0].content.parts[0].text) as {
    category: (typeof CATEGORIES)[number];
    urgent: boolean;
  };
  return { ...parsed, tokens: (data.usageMetadata?.totalTokenCount ?? 0) as number };
}

export async function POST(req: NextRequest) {
  if (!process.env.TRIAGE_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.TRIAGE_SECRET}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!process.env.GEMINI_API_KEY) {
    return Response.json({ error: "GEMINI_API_KEY missing in .env.local" }, { status: 500 });
  }
  let supabase;
  try {
    supabase = getSupabase();
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }

  const started = Date.now();
  const { data: rows, error } = await supabase
    .from("contact_messages")
    .select("id, message")
    .is("category", null);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  let tokens = 0;
  const results: { message: string; category: string; urgent: boolean }[] = [];
  try {
    for (const row of rows) {
      const r = await classify(row.message);
      tokens += r.tokens;
      const { error: upErr } = await supabase
        .from("contact_messages")
        .update({ category: r.category, urgent: r.urgent })
        .eq("id", row.id);
      if (upErr) throw new Error(upErr.message);
      results.push({ message: row.message, category: r.category, urgent: r.urgent });
    }
  } catch (e) {
    return Response.json({ error: (e as Error).message, results }, { status: 500 });
  }

  return Response.json({
    labelled: results.length,
    seconds: (Date.now() - started) / 1000,
    tokens,
    results,
  });
}
