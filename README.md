# Job Tracker

[![CI](https://github.com/Amargul/job-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Amargul/job-tracker/actions/workflows/ci.yml)

A personal project to track job applications (company, role, status, follow-up dates), built step by step in December 2026.

**Stack:** NestJS 12 (TypeScript) REST API, MongoDB (Atlas or a Docker container), Google Gemini for the AI match check, a Next.js 16 web page (React 19, Tailwind CSS 4), Docker and GitHub Actions.

## Plan
1. API skeleton (NestJS) - done 10 Dec 2026
2. Connect MongoDB Atlas (free tier) with Mongoose - done 11 Dec 2026 (`GET /health` checks the database)
3. Endpoints to add, list, update and delete applications, with input validation - done 11 Dec 2026
4. Tests for the endpoints - done 11 Dec 2026 (an e2e test for every route and its main errors)
5. Docker (Dockerfile and docker-compose) and CI with GitHub Actions - done 11 Dec 2026
6. AI feature: paste a job description and get the required skills and a match score - done 11 Dec 2026 (`POST /applications/:id/analysis`, uses Google Gemini)
7. Next.js page to view and manage applications - done 11 Dec 2026 (`web/`: list with status filters, add/edit drawer, detail page with the AI match check)

## Run the API locally
```bash
cd api
npm install
npm run start:dev   # http://localhost:3000
npm test            # unit tests
npm run test:e2e    # end-to-end tests
```

## Run the web page
Start the API first (above), then:
```bash
cd web
npm install
npm run dev         # http://localhost:3001 (the API stays on 3000)
npm test            # unit tests for the helpers
```
The page talks to the API from the server only (`API_URL`, default `http://127.0.0.1:3000`; see `web/.env.example`). Design rules: `web/DESIGN.md`.

## Run with Docker
```bash
docker compose up -d --build   # the API and a local MongoDB; API at http://127.0.0.1:3000
docker compose down            # stop (add -v to also delete the local database)
```

## Continuous integration
On every push, GitHub Actions lints, builds and tests the API against a MongoDB container, and lints, tests and builds the web page. It then builds the Docker image, starts it with docker compose, and checks `/health` and a real create-and-list. See `.github/workflows/ci.yml`.

## Secrets
Database and API keys go in `api/.env`, which is never committed. Copy `api/.env.example` to start. The Gemini key (`JOB_TRACKER_GEMINI_API_KEY`) also goes in `api/.env`. Docker Compose does not read `api/.env`: set the key in your shell or in the repo-root `.env` (git-ignored) before `docker compose up`. CI needs no secrets: it uses its own MongoDB container.
