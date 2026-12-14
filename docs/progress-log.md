# Daftar: decisions and progress

One dated entry per finished step or decision, newest at the bottom, so a new session can continue
where the last one stopped.

## 2026-12-11: the API

- Steps 1 to 5: NestJS API skeleton, MongoDB Atlas, job applications (create, list with cursor
  pagination, get, update, delete), Docker and GitHub Actions CI, and the AI match check with Gemini.
- Decision: the match score is computed by the API from the skills the AI lists, not by the AI, so it
  can be explained ("8 of 10 must-haves").

## 2026-12-14: the web app and the Daftar identity

- Step 6: the Next.js web app. Step 7: redesign as Daftar (four directions drawn and judged; the
  "ledger" won). Design system in `web/DESIGN.md`.
- Step 8: one shared Gemini call (`generateJson`) for every AI feature.
- The repository was renamed to daftar, with a README, MIT licence, logo and social card.

## 2026-12-15: step 9, the email writer

- Drafts for a follow-up, a thank-you, "is the role still open", an introduction and replies to HR.
  The person edits and sends it themselves, then logs it with "I sent it" (kind and date only).
- Decision: Daftar never sends or reads email.

## 2026-12-15: step 10, interview prep

- Built: interview rounds on the application, the prep page (`/applications/<id>/interview`), likely
  questions with what each one checks and a numbered answer plan, brush up (the match check's gaps),
  questions to ask them, a 7-item checklist, three STAR stories kept in the browser, and answer
  practice with feedback in a drawer.
- Entry points: gold "Prepare for the interview" on the detail page while interviewing (outlined when
  a follow-up is due), an "Interview" row in Facts, interview rows in the overview's "Coming up", and
  an interview today becomes the overview headline.
- Checked: API unit 105 and e2e 62 tests, web 47 tests, lint, type check and build; in the browser at
  1440 and 390 px with real Gemini on the demo data (prep, practice, checklist, rounds, stories).
- Fixed on the way: when Next stops a prerender early it cancels fetches, and the API client logged that
  as "Could not reach the API". It now hands those signals back to Next (`unstable_rethrow`).
- Seen: Gemini answered 503 "high demand" to the larger prep request several times in a row while small
  requests worked; a later attempt succeeded. The page shows the error and keeps the last saved set.

## Known limits

- "Today" is the UTC calendar day. In Pakistan (UTC+5) the app is one day behind from midnight to 05:00
  local time. A fix is an app time zone setting (for example `APP_TIME_ZONE=Asia/Karachi`) used by every
  date helper.
- One AI attempt per request. A single retry on 503 "high demand" would smooth over Google's busy spells.

## Ideas under discussion (not approved yet)

- Fill the add form from a job link, with pasted job text as the fallback for sites that block fetching.
- Calendar reminders for interviews and follow-ups, starting with "Add to calendar" (.ics file).
- From the competitor research: contacts per application, stats, a keyword-gap view, a public demo.

## Next

- Decide on the ideas above.
- Drop the demo databases (`jobtracker_demo`, `jobtracker_demo_empty`) when the demo is no longer needed.
