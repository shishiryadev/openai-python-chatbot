# Sourcebook

Ask your own documents and see the exact line that answers.

- Upload PDF, Word or text files, or paste text
- AI answers point to one line, and are rejected if that line does not exist
- Pull out dates, requirements and risks, and compare two versions
- Send requirements to Planline
- Google sign-in, one private workspace shared across the three apps, a guided tour and an owner-only visit log

## Stack
Next.js, Supabase (Google sign-in and Postgres with row level security), OpenRouter. If the model is unavailable, a simpler rule-based result is shown and labelled as such.

## Run locally
Copy `.env.example` to `.env.local`, fill it in, then `npm install && npm run dev`.

The database tables are shared by the three apps (`pf_state`, `pf_events`). Sign-in needs the Google provider enabled in Supabase.

UI components in `components/bits` come from React Bits; see the licence file there.
