# Crumb & Co. message triage

Sorts a bakery's contact-form messages into **question, complaint, order, spam or job**, and flags the ones that need an urgent reply. The same job is built two ways and compared:

- **A, Workflow:** `POST /api/triage`, a Next.js route. The code reads untagged rows from Supabase, makes one Gemini call per message (output forced to a JSON schema) and writes the label back.
- **B, Agent:** Claude with the Supabase tools and the job description in [`CLAUDE.md`](CLAUDE.md). It decides the steps itself.

## Results (same 5 messages, 2 runs each)

| | Right (of 5) | Same twice? | Time (avg) | Tokens (avg) |
|---|---|---|---|---|
| A · Workflow | 5 / 5 | Yes | 3.65 s | 1,020 |
| B · Agent | 3 / 5 | Yes, wrong the same way | 29.8 s | 93,410 |

The agent got every category right but flagged the dated question and order as urgent. **Ship A.**

## How workflow A works

1. **Read:** fetch rows of `contact_messages` where `category` is empty.
2. **Label:** one Gemini call per message with a written rubric; the response must match `{category, urgent}`.
3. **Write:** update the row; retry with backoff if the free tier returns 429.
4. **Report:** return the labels, seconds and tokens.

Files: [`app/api/triage/route.ts`](app/api/triage/route.ts), [`lib/supabase.ts`](lib/supabase.ts), [`supabase/migrations`](supabase/migrations), [`scripts/reset.mjs`](scripts/reset.mjs).

## Run it

```bash
cp .env.example .env.local   # fill in the keys (never commit this file)
npm install
npm run dev
curl -X POST -H "Authorization: Bearer $TRIAGE_SECRET" localhost:3000/api/triage
npm run reset                # clear labels to run again
npm run demo:add -- 1        # add a fresh set of untagged messages
npm run demo                 # show input, run the route, show the output
```

[`DEMO.md`](DEMO.md) is the script for recording a walkthrough.

Agent B: `claude -p "Triage every untagged message"` in this folder, with the Supabase MCP server from [`.mcp.json`](.mcp.json).

## Known faults

1. **Urgency is a judgement call.** An earlier prompt treated any date as a deadline. Fix: an explicit rubric (done) plus a labelled test set run on every prompt change.
2. **One call at a time on a free tier.** Slow at scale and rate-limited. Fix: capped parallel calls, retry with backoff (done), and mark failed rows for a re-run.
