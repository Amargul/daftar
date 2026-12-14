<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/daftar-logo-dark.png">
    <img src="docs/brand/daftar-logo-light.png" alt="Daftar" width="300">
  </picture>
</h1>

<p align="center">
  <strong>Know who to chase today.</strong><br>
  Track every job application, never miss a follow-up,<br>
  and see how well you fit each job before you apply.<br>
  Free, open source and private: your data stays with you.
</p>

<p align="center">
  <a href="https://github.com/Amargul/daftar/actions/workflows/ci.yml"><img src="https://github.com/Amargul/daftar/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-C9A24A" alt="MIT licence"></a>
  <img src="https://img.shields.io/badge/Next.js-16-0C3C2D?logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/NestJS-12-0C3C2D?logo=nestjs&logoColor=white" alt="NestJS 12">
  <img src="https://img.shields.io/badge/MongoDB-0C3C2D?logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/TypeScript-0C3C2D?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Gemini-AI-0C3C2D?logo=googlegemini&logoColor=white" alt="Google Gemini">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a>&nbsp;&nbsp;&nbsp;
  <a href="#features">Features</a>&nbsp;&nbsp;&nbsp;
  <a href="#how-it-works">How it works</a>&nbsp;&nbsp;&nbsp;
  <a href="web/DESIGN.md">Design system</a>&nbsp;&nbsp;&nbsp;
  <a href="#roadmap">Roadmap</a>
</p>

![Daftar: today's question, the chase list on an emerald band, and the register of applications](docs/screenshots/overview-desktop.png)

## Why Daftar

A job search is dozens of applications, follow-ups that slip, and job posts you are not sure you fit.
Spreadsheets hold the data but never tell you what to do next.

Daftar (Urdu and Persian for *register*) opens with one answer: **who to chase today**. Every
application sits in the order of how close it is to a decision, and an AI match check tells you how
well you fit a post, with the arithmetic shown so you can trust the number.

It runs on your own machine or server. Your applications stay in your own database.

## Features

- **Chase today.** Overdue and due follow-ups first, then the week ahead, so nothing slips.
- **A register, not a spreadsheet.** Applications grouped by stage (Interviewing, Offer, Applied,
  Saved, Closed), with search on `/` and a quick add on `N`.
- **One-click stages.** Move an application forward and it updates at once; if saving fails, it
  rolls back and tells you why.
- **AI match check you can explain.** Paste a job post and your skills. Gemini lists the must-have and
  nice-to-have skills; the score is computed in code ("6 of 6 must-haves, 1 of 3 nice-to-haves,
  13 of 15 points"), never guessed by the model.
- **Email drafts that sound like you.** Follow-ups, thank-you notes, "is this role still open?" and replies
  to HR, written from what Daftar knows about the application. Facts it does not have become visible blanks
  such as `[your expected salary]`, never guesses. You edit, send from your own email, and tap "I sent it"
  to log it and set the next reminder.
- **Private by design.** The browser never talks to the API or the AI directly, the job post is never
  stored, and the AI key stays on the server.
- **Designed, not themed.** Three colours, two typefaces, ruled lines instead of cards, motion that
  respects reduced-motion settings, and WCAG AA contrast, measured in the browser.
- **Ships like a product.** Docker images, one-command `docker compose up`, and CI that runs unit and
  end-to-end tests, then boots the whole stack and checks the page shows real data.

| Match check | Add an application |
| --- | --- |
| ![The detail page with the stage control and an 87 match score](docs/screenshots/detail-match-desktop.png) | ![The add application drawer](docs/screenshots/add-drawer-desktop.png) |

| Phone | Phone detail | Not found |
| --- | --- | --- |
| ![The overview on a phone](docs/screenshots/overview-phone.png) | ![The detail page on a phone](docs/screenshots/detail-phone.png) | ![The 404 page](docs/screenshots/not-found-desktop.png) |

<sub>All data in the screenshots is made up.</sub>

## Quick start

### With Docker (one command)

```bash
git clone https://github.com/Amargul/daftar.git
cd daftar
docker compose up -d --build
```

Open <http://127.0.0.1:3001>. MongoDB, the API and the web app all start together.

To turn on the AI match check, create a free key in
[Google AI Studio](https://aistudio.google.com/apikey) and set `JOB_TRACKER_GEMINI_API_KEY` in your
shell or in a repo-root `.env` file before `docker compose up`. Everything else works without a key.

### For development

Requirements: Node.js 24 and a MongoDB (local, Docker or a free Atlas cluster).

```bash
# API on http://localhost:3000
cd api
cp .env.example .env        # add your MongoDB connection string (and the Gemini key, optional)
npm install
npm run start:dev

# Web app on http://localhost:3001 (in a second terminal)
cd web
npm install
npm run dev
```

## How it works

```mermaid
flowchart LR
  B["Browser"] -->|"pages and form actions"| W["Next.js 16 web app<br/>Server Components, Server Actions"]
  W -->|"REST, server side only"| A["NestJS 12 API<br/>validation, scoring"]
  A --> M[("MongoDB")]
  A -->|"match check, email drafts"| G["Google Gemini"]
```

Decisions worth knowing:

- **The browser never calls the API.** Pages are Server Components and forms are Server Actions, so
  the API address and the AI key never reach the client.
- **The model extracts, the code decides.** Gemini returns the skills as structured JSON; the API
  checks the shape, matches skills against yours in code, and computes the score.
- **Prompt injection is handled.** The job post is passed as tagged, JSON-encoded data, and the model
  is told to treat it as text, never as instructions.
- **One attempt per AI call.** No silent retries burning free quota; every failure maps to a clear
  HTTP status (429 limit reached, 504 timeout, 422 blocked, and so on).
- **Nothing half-saved.** A failed analysis saves nothing, and a double click cannot pay for two model calls.

## Tech stack

| Layer | Tools |
| --- | --- |
| Web | Next.js 16 (App Router, Partial Prerendering), React 19, Tailwind CSS 4, Vitest |
| API | NestJS 12, Mongoose, Zod validation, Google Gen AI SDK, Vitest and Supertest |
| Data | MongoDB (Atlas or the Docker container) |
| Delivery | Docker multi-stage images, docker compose, GitHub Actions |

```text
api/      NestJS REST API: applications, AI match check, health check
web/      Next.js app: overview, detail page, drawer, design system (DESIGN.md)
docs/     screenshots, logo, product spec
```

## Design

The interface was designed before it was built. Four design directions competed as real screens,
three judges scored them, and the winning ledger direction was built with the best ideas of the
others. Parchment, deep emerald and antique gold in a 60/30/10 split; Newsreader and Hanken Grotesk;
gold kept for the one thing that needs you on each screen. Read the full system in
[web/DESIGN.md](web/DESIGN.md).

## Testing and CI

```bash
cd api && npm test && npm run test:e2e   # unit tests and end-to-end tests against MongoDB
cd web && npm test && npm run build      # helper tests and the production build
```

On every push, GitHub Actions lints, builds and tests both apps, builds the Docker images, starts the
whole stack with docker compose, creates an application through the API and checks the web page shows
it. No secrets are needed: CI uses its own MongoDB container and a fake AI client.

## Roadmap

- [x] REST API with validation, pagination and end-to-end tests
- [x] Docker and CI
- [x] AI match check with an explainable score
- [x] Web app with a full design system
- [x] AI email drafts: replies to HR, follow-ups and thank-you notes, written as drafts you edit and send
- [x] Interview prep: likely questions from the role's skills, your stories, questions to ask, practice
- [x] Add a job from its link (or its pasted text): company, role and location fill in, and the job text feeds the match check
- [ ] A public demo with sample data

The product thinking behind the next two features is in
[docs/product/email-writer-and-interview-prep.md](docs/product/email-writer-and-interview-prep.md).

## Contributing

Issues and pull requests are welcome. Please run the tests for the part you change (see above) and
keep the [design rules](web/DESIGN.md) for anything visual.

If Daftar helps your job search, a star helps other people find it.

## Licence

[MIT](LICENSE), copyright 2026 Amar Gul.
