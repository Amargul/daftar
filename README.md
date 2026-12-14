# Daftar

[![CI](https://github.com/Amargul/job-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Amargul/job-tracker/actions/workflows/ci.yml)

**Daftar** (Urdu and Persian for a register) is a job application tracker. It tells you who to chase today,
lists every application in the order of how close it is to a decision, and checks how well you match a
job post with AI. Built step by step in December 2026.

![The Daftar overview: the question for today, the chase list on an emerald band, and the register](docs/screenshots/overview-desktop.png)

| Match check | Add an application |
| --- | --- |
| ![The detail page with the stage control and an 87 match score](docs/screenshots/detail-match-desktop.png) | ![The add application drawer](docs/screenshots/add-drawer-desktop.png) |

| Phone | Phone detail | Not found |
| --- | --- | --- |
| ![The overview on a phone](docs/screenshots/overview-phone.png) | ![The detail page on a phone](docs/screenshots/detail-phone.png) | ![The 404 page](docs/screenshots/not-found-desktop.png) |

All data in the screenshots is made up.

## What it does

- **Chase today:** overdue and due follow-ups first, then what is coming up this week.
- **The register:** every application grouped by stage (Interviewing, Offer, Applied, Saved, Closed),
  with search (`/`), filters and a quick add (`N`).
- **Stage control:** move an application forward in one click. The change shows at once and rolls back if saving fails.
- **AI match check:** paste a job post and your skills. Google Gemini extracts the must-have and
  nice-to-have skills; the API computes the score in code, so the number is explainable
  ("6 of 6 must-haves, 1 of 3 nice-to-haves, 13 of 15 points").

## Stack

- **API:** NestJS 12 (TypeScript), MongoDB with Mongoose (Atlas or a Docker container), Google Gemini, Vitest and Supertest.
- **Web:** Next.js 16 (App Router, Server Components, Server Actions, Partial Prerendering), React 19, Tailwind CSS 4.
- **Delivery:** Docker images for both, docker compose, GitHub Actions CI.

## Design

The interface was designed, not themed. Four design directions competed as real screens, three judges
scored them, and the winning "ledger" direction was built with grafts from the others. It uses three
colours (parchment, deep emerald, antique gold) in a 60/30/10 split, Newsreader and Hanken Grotesk,
square corners, ruled lines instead of cards, and motion tuned to custom easing curves that switches
off under reduced motion. Every text pair meets WCAG AA. The full system is in [web/DESIGN.md](web/DESIGN.md).

## Plan

1. API skeleton (NestJS) - done 10 Dec 2026
2. Connect MongoDB Atlas (free tier) with Mongoose - done 11 Dec 2026 (`GET /health` checks the database)
3. Endpoints to add, list, update and delete applications, with input validation - done 11 Dec 2026
4. Tests for the endpoints - done 11 Dec 2026 (an e2e test for every route and its main errors)
5. Docker (Dockerfile and docker-compose) and CI with GitHub Actions - done 11 Dec 2026
6. AI feature: paste a job description and get the required skills and a match score - done 11 Dec 2026 (`POST /applications/:id/analysis`, uses Google Gemini)
7. Next.js page to view and manage applications - done 11 Dec 2026
8. Daftar: name, logo and a full design system for the web app, plus a Docker image for it - done 14 Dec 2026

## Run the API locally

```bash
cd api
npm install
npm run start:dev   # http://localhost:3000
npm test            # unit tests
npm run test:e2e    # end-to-end tests
```

## Run the web app

Start the API first (above), then:

```bash
cd web
npm install
npm run dev         # http://localhost:3001 (the API stays on 3000)
npm test            # unit tests for the helpers
```

The web app talks to the API from the server only (`API_URL`, default `http://127.0.0.1:3000`; see
`web/.env.example`). More in [web/README.md](web/README.md).

## Run with Docker

```bash
docker compose up -d --build   # MongoDB, the API and the web app
                               # web: http://127.0.0.1:3001, API: http://127.0.0.1:3000
docker compose down            # stop (add -v to also delete the local database)
```

## Continuous integration

On every push, GitHub Actions lints, builds and tests the API against a MongoDB container, and lints,
tests and builds the web app. It then builds both Docker images, starts everything with docker compose,
checks `/health`, creates and lists an application through the API, and checks that the web page shows
it. See `.github/workflows/ci.yml`.

## Secrets

Database and API keys go in `api/.env`, which is never committed. Copy `api/.env.example` to start. The
Gemini key (`JOB_TRACKER_GEMINI_API_KEY`) also goes in `api/.env`. Docker Compose does not read
`api/.env`: set the key in your shell or in the repo-root `.env` (git-ignored) before
`docker compose up`. CI needs no secrets: it uses its own MongoDB container.
