# Loom script (up to 7 minutes)

## Before you hit record
- `npm run dev` is running (port 3000).
- Open: this repo in your editor (`app/api/triage/route.ts`), the Supabase table editor on `contact_messages`, the slides, and a terminal in this folder.
- Don't add the new messages yet. Adding them is part of the live test.
- Close anything showing `.env.local` or keys.

## 1 · Walkthrough (about 1.5 min)
- **What:** Crumb & Co. gets contact-form messages. This sorts each into question, complaint, order, spam or job, and flags the urgent ones.
- **Who for:** the bakery owner, so complaints get answered first and spam never gets read.
- **Parts:** Supabase table → Next.js route `/api/triage` → Gemini, once per message → label written back. Show slide 2.

## 2 · Live test, one take, no cuts (about 2 min)
In the terminal:
```
npm run demo:add -- 1
npm run demo
```
- `demo:add` puts 6 messages the build has never seen into the table. Refresh Supabase to show them untagged. **That's the input.**
- `demo` shows the input, runs the route (**the run**) and prints every label (**the output**).
- Refresh Supabase to show the labels saved in the table.

Second take needed? Use `npm run demo:add -- 2`, which is a different set of 5.

What a good result looks like (for you, not to read out):

| Set 1 message | Expect |
|---|---|
| 3-tier wedding cake, 14 Feb, cost? | order |
| “Nut-free” brownies had walnuts | complaint · urgent |
| Deliver to Whitefield, Sunday hours? | question |
| Free SEO audit, reply YES | spam |
| Pastry chef role still open? | job |
| Charged twice for order #4471 | complaint · urgent |

If one comes out differently, don't cut. Say so on camera; it leads into section 4.

## 3 · How it works (about 1.5 min)
- Open `route.ts`. The code does every step; the LLM does one thing: read one message and return `{category, urgent}`.
- Show the `SYSTEM` prompt (the rubric) and `responseSchema` (the output can only be one of the five categories).
- Mention the scorecard (slide 1): the workflow got 5/5 in about 4 s and 1,020 tokens; the agent got 3/5 in about 30 s and 93,000 tokens.

## 4 · Two faults (about 1.5 min)
Show slide 3.
1. **Urgency is a judgement call.** The first prompt treated any date as a deadline. Fix: a written rubric (done) and a labelled test set run on every prompt change.
2. **One call at a time on a free tier.** Rate limits and slow at scale; a crash halfway leaves rows untagged. Fix: capped parallel calls, retry with backoff (done), mark failed rows.

## Submit
- Loom link, set to anyone with the link can view.
- Repo: https://github.com/brijeshattal-svg/Tech-
