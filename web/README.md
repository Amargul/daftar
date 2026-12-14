# Job Tracker web page

Next.js 16 (App Router, React 19, Tailwind CSS 4) front end for the Job Tracker API in `../api`.

- `/` lists your applications with status filters and counts. "Add application" and "Edit" open a drawer form.
- `/applications/<id>` shows one application and the AI match check: paste a job post and your skills to get a match score, with must-have and nice-to-have skills marked matched or missing.

## How it talks to the API
Pages are Server Components and forms use Server Actions (`src/app/actions.ts`), so the browser never calls the API directly. The API address is `API_URL` (default `http://127.0.0.1:3000`, see `.env.example`). No secrets live here: the Gemini key stays in the API.

## Run
```bash
npm install
npm run dev     # http://localhost:3001 (start the API first)
npm test        # unit tests for src/lib helpers
npm run lint
npm run build
```

## Structure
- `src/app/` pages, loading and error states, Server Actions
- `src/components/ui/` small shared pieces (button, status badge, match score, form fields, drawer)
- `src/components/applications/`, `src/components/analysis/` the list, the drawer form and the AI panel
- `src/lib/` API client, types and helpers (with tests)
- `DESIGN.md` the design rules every screen follows
