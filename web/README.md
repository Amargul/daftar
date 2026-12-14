# Daftar web app

Next.js 16 (App Router, React 19, Tailwind CSS 4) front end for the API in `../api`.

- `/` is the overview: today's chase, the stage bar and the register, with search (`/`), filters
  and the add drawer (`N`). The add drawer starts from the job post: paste its link (or its text) and
  the company, role and location fill in; the job text is saved for the match check.
- `/applications/<id>` is one application: the stage control, the AI match check, the email writer
  (drafts you edit and send yourself, then log with "I sent it"), its facts and history, the follow-up
  date and delete.
- `/applications/<id>/interview` is interview prep: the interview dates, likely questions with how to
  answer them, answer practice with feedback, the skills to brush up on, questions to ask, a checklist,
  and three STAR stories kept in this browser only.
- Loading skeletons, an empty register, a failed load and a designed 404 page are all handled.

## How it talks to the API

Pages are Server Components and forms use Server Actions (`src/app/actions.ts`), so the browser never
calls the API directly. The API address is `API_URL` (default `http://127.0.0.1:3000`, see
`.env.example`). If the API is down, the page says so without showing the address; the address goes to
the server log. No secrets live here: the Gemini key stays in the API.

## Run

```bash
npm install
npm run dev     # http://localhost:3001 (start the API first)
npm test        # unit tests for the src/lib helpers
npm run lint
npm run build
```

## Docker

`Dockerfile` builds a small standalone image (`NEXT_OUTPUT=standalone`, a non-root user, port 3001).
The repo-root `docker-compose.yml` runs it next to the API with `API_URL=http://api:3000`.

## Structure

- `src/app/` pages, loading, error and not-found states, Server Actions, the favicon (`icon.svg`)
- `src/components/overview/` the question headline, chase band, stage bar, search, tabs and register
- `src/components/detail/` the stage control, match block and check form, facts, follow-up and delete
- `src/components/applications/` the add and edit drawer form, and the job import panel
- `src/components/email/` the email writer drawer
- `src/components/interview/` the prep page: rounds, questions and practice, brush up, stories, checklist
- `src/components/ui/` shared pieces: button, chip, field, drawer
- `src/components/brand/` the Ledger D logo
- `src/lib/` API client, types and helpers (with tests)
- `DESIGN.md` the design system every screen follows

## Security headers

`next.config.ts` sends `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin` and a permissions policy that turns off the camera,
microphone and location. It also hides the `X-Powered-By` header.
