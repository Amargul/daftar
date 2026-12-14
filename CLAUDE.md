# Daftar: project brief

Daftar (Urdu and Persian for a register or ledger) is a job search register. It answers "who do I
chase today?", checks how well you fit a job post, drafts the emails you send, and prepares you for
interviews. Repo: github.com/Amargul/daftar. The decisions and progress log is `docs/progress-log.md`:
read it first, and add a dated entry for every finished step or decision.

## How it is built

- `api/`: NestJS 12, Mongoose on MongoDB Atlas, Zod request schemas (`@Body({ schema })`), Vitest and
  Supertest. AI features call Google Gemini through one shared helper, `api/src/ai/gemini.ts`
  (`generateJson`: one attempt, a timeout, block detection, errors mapped by `api/src/ai/ai-http.ts`).
  Feature modules: `applications`, `analysis` (match check), `messages` (email drafts and contacts),
  `interviews` (prep and practice), `job-imports` (job post from a link or text; the page fetch only
  ever reaches public addresses, see `api/src/job-imports/safe-fetch.ts`). See `api/README.md` and `api/AGENTS.md`.
- `web/`: Next.js 16 (App Router, Server Actions, Cache Components and partial prefetching), React 19,
  Tailwind CSS 4. The browser never calls the API: pages and Server Actions do, through `web/src/lib/api.ts`.
  See `web/README.md`.
- Design system: `web/DESIGN.md`. Three colours (parchment, emerald, gold), Newsreader and Hanken
  Grotesk, square corners, one gold button per screen, no cards, shadows, gradients or icons.

## Rules

- **Privacy.** Notes are never sent to the AI. Email addresses and phone numbers are removed before
  pasted text reaches the AI (`api/src/messages/redact.ts`). Interview stories and the skills list stay
  in the browser (localStorage). Pasted messages, drafts and practice answers are never stored.
- **No invented facts.** AI prompts ask for [blanks] instead of made-up numbers or company facts.
- **Times.** Interview times are wall-clock times stored as UTC (11:00 is saved as 11:00Z) and shown
  with `timeZone: 'UTC'`. "Today" is the UTC calendar day for now (see the known limits in the log).
- **Writing.** Plain English, sentence case, no em dashes, no exclamation marks.
- **Git.** Commit as Amar Gul only, never with Claude attribution (no Co-Authored-By, no "Generated
  with Claude"). Ask before pushing, deleting files or changing anything outside this project.
- **Secrets.** Never open or print `.env` files, keys or passwords. The API key variable is
  `JOB_TRACKER_GEMINI_API_KEY` in `api/.env`.
- **Local only.** Nothing from this project goes to Claude on the web (no artifacts, no shared docs).

## Run and check

- API: `cd api`, `npm run start:dev` (port 3000). Tests: `npm test`, `npm run test:e2e` (throwaway
  databases named `jobtracker_test_*`, kept under the 38-byte Atlas name limit).
- Web: `cd web`, `npm run dev` (port 3001, `API_URL` points at the API). Checks: `npx tsc --noEmit`,
  `npm run lint`, `npm test`, `npm run build`.
- Demo data: run the API with `MONGODB_DB_NAME=jobtracker_demo` (seeded demo applications).

## Next work

See the end of `docs/progress-log.md`.
