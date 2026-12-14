# Product spec: email writer and interview prep

Status: step 9 (email writer) and step 10 (interview prep) shipped 15 Dec 2026.

## The problem

Daftar already answers "where does each application stand?" and "who do I chase today?". The next two
moments in a job search are where people lose offers:

1. **Writing to HR.** A follow-up that is too early, too long or sounds machine-written gets ignored.
   In one survey of 625 hiring managers, 57% said they were far less likely to hire someone who used AI
   in their application. Most guides say: wait 5 to 7 working days, keep it under 150 words, end with
   one question, and nudge at most twice.
2. **Preparing for the interview.** Candidates prepare generic answers instead of answers for this
   role's must-have skills, and forget the questions they should ask.

Both features use what Daftar already knows about each application (company, role, stage, dates and
the match check), so their output is specific instead of generic. That context is the product's edge
over a blank chat window.

## Principles

- **Drafts, never auto-send.** Daftar writes; the person edits and sends from their own email.
  No inbox connection, no access to anyone's account.
- **Never invent facts.** Salary, notice period, dates, experience and achievements are the person's
  to state. When an email needs one, Daftar leaves a visible blank such as `[your expected salary]`
  and counts the blanks left before sending.
- **Sound like a person.** Short sentences, no stock phrases ("I hope this email finds you well",
  "excited", "passionate"), no em dashes, one clear question at the end.
- **Close the loop.** After sending, one tap logs it in the application's history and sets the next
  follow-up date, so the overview's "Chase today" stays true.
- **Private by default.** The person's name and signature stay in their browser and are added to the
  draft locally. Email addresses and phone numbers are removed from pasted text before it reaches
  the AI, and pasted messages are never stored. (On Gemini's free tier, Google may have people review
  prompts, so this matters.)

## Feature 1: write an email (step 9)

**Entry point.** The detail page title block. When a follow-up is due, the button becomes the
screen's gold action, "Write the follow-up"; otherwise it is "Write an email". The drawer opens with
the most useful email already chosen. (One entry point, so the page never offers the same action twice.)

**Email kinds and when Daftar suggests them**

| Kind | For | Suggested when |
| --- | --- | --- |
| Follow up | Applied or Interviewing with no news | The follow-up date is due or overdue |
| Thank you | After an interview | The stage is Interviewing |
| Ask if the role is open | A saved post that looks old | The stage is Saved |
| Introduce myself | A company with no open post | Chosen by hand |
| Reply to a message | Anything HR sends | Default otherwise |

**Advice shown in the drawer** (from the research):
- Follow up before 5 working days since applying: "It's early. Most recruiters expect a follow-up
  after 5 to 7 working days."
- A third follow-up: "You have followed up twice. If they stay silent, it may be time to move on."

**Flow**
1. Choose the kind (pre-selected). For a reply, paste their message. Optionally add the person's name
   and the points to include ("available from 5 January").
2. "Write the email": Daftar returns a subject and a body of at most about 150 words.
3. Edit freely. Daftar shows the blanks still to fill and adds the saved signature.
4. Copy, or open it in the email app (optional "To" address, never stored or sent to the AI).
5. "I sent it": logs the email in the history and offers a reminder date (a week later by default;
   off for thank-you notes).

**What the AI receives:** company, role, stage, applied date, the role summary and matched must-have
skills from the match check, the chosen kind, the points to include, and the pasted message with
email addresses and phone numbers removed. Never the notes, the signature or the "To" address.

**API**
- `POST /applications/:id/email-drafts` returns `{ kind, subject, body, aiModel }`. Nothing is stored.
- `POST /applications/:id/contacts` logs `{ kind, sentAt }` (the last 50 are kept) and sets or clears
  `followUpAt` in the same write.

## Feature 2: interview prep (step 10)

**Entry point.** When the stage is Interviewing, the detail page shows the interview (date, time,
type) and "Prepare for the interview", which opens a focused prep page for that application.

**The prep page**
- **Likely questions** built from the role's must-have skills plus a few behavioural ones, each with
  what the interviewer is checking. No invented facts about the company.
- **Brush up**: the gaps from the match check, as a short study list.
- **Your stories**: three STAR stories (Situation, Task, Action, Result), written once and reused.
- **Questions to ask them**: three, specific to the role.
- **Checklist**: research the company site and recent news, look up the interviewer, test the camera,
  have the CV open. Ticks are saved.
- **Practice**: type an answer, get what is missing and a stronger outline. Client names are best left
  out of practice answers.

The overview also lists upcoming interviews in "Coming up" ("Interview Thu 17 Dec, 11:00").

**As built (15 Dec 2026)**
- Entry points: the gold "Prepare for the interview" in the title block while the stage is Interviewing
  (outlined when a follow-up is due, because that one is gold); an "Interview" row in Facts for every
  stage ("Add an interview" or "Open interview prep"); interview rows in the overview's "Coming up".
- An interview today becomes the overview headline ("Interview with Northwind Labs today."), ahead of
  any follow-up, because it cannot move.
- Interview times are wall-clock times: 11:00 is stored as 11:00Z and always shown as 11:00.
- Prep is one AI call (8 questions, the brush-up list, 3 questions to ask) and is saved on the
  application. The AI sees the company, the role, the match check summary and its skills. Never notes,
  never stories. Answer plans use [blanks] instead of invented facts.
- Practice is one AI call per answer: what works, what is missing, and a stronger answer built only
  from what was written. Email addresses and phone numbers are removed first. Nothing is stored.
- Your stories are kept in the browser only (localStorage), never sent to the API or the AI.
- Checklist ticks and interview rounds save on the application and show at once (optimistic).

## Out of scope (on purpose)

- Sending email, reading an inbox, or scraping LinkedIn.
- Facts about a company from the AI (small companies are where models invent the most).
- Storing pasted HR messages or full drafts.

## How we will know it works

- Follow-ups are sent on the due day more often (the history shows the dates).
- Drafts are sent with few edits and no blanks left.
- Fewer overdue rows in "Chase today".
