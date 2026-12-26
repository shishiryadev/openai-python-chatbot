# Sourcebook

Ask a company policy question and get an answer tied to the exact clause. Before publishing a policy change, see whose earlier answers would become wrong.

Northwind Labs, its policies and the people in the app are made up.

## The problem
Employees ask the same policy questions repeatedly, and answers given from memory go stale when a policy changes.

## What it does
- **Cited answers.** The model sees only the policy clauses. Cited clause ids are checked against the database, and an answer with no valid citation is shown as "not covered".
- **Change preview.** Redline a limit and see who was told something different.
- **Fallback.** If the AI service is unavailable or a limit is reached, the app shows the closest clause by keyword and says so.

## Stack
Next.js, Supabase Postgres, OpenRouter (server-side only), React Bits components.

## Run it
```bash
npm install
cp .env.example .env.local   # fill in the values
npm run dev
```

## Limits
Open demo with no sign-in. Policy changes stay in your browser session. Questions are sent to a third-party model, so do not enter confidential text.
