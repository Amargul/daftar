# Daftar: design system

Daftar (Urdu and Persian for a register or ledger) is a job search register. It answers one question
first, "who do I chase today?", then lists every application in the order of how close it is to a decision.
These rules apply to every screen. The tokens live in `src/app/globals.css`; the shared pieces live in
`src/components/ui/`.

## How the direction was chosen

1. Research: the frontend skills from Anthropic, emilkowalski/skills (motion), pbakaus/impeccable,
   Leonxlnx/taste-skill, nextlevelbuilder/ui-ux-pro-max-skill and heydamir/unslop, plus Refero DESIGN.md examples.
2. Four directions (editorial, product, luxury, workflow) were drawn as real overview and detail screens
   at desktop and phone size.
3. Three judges scored them on premium feel, clarity, daily speed, originality, phones and accessibility.
   The workflow "ledger" won. It took the large serif headline from the editorial direction, the Manage
   separation from luxury, and the stage bar and filter tabs from product.

## Principles

- **Ledger, not dashboard.** Ruled lines and type size do the grouping. No cards, no shadows, no gradients.
- **One question per screen.** The overview headline names today's chase. The detail page leads with the company.
- **Gold means "this needs you".** It is used only where action or judgement is due.
- **Square corners everywhere.** Buttons, inputs, chips, drawer. One shape rule, no exceptions.
- **Light only.** `color-scheme: light`. The parchment page is part of the identity, so there is no dark theme to keep in step.

## Colour: three colours, 60 / 30 / 10

| Token | Value | Role |
| --- | --- | --- |
| `--base` | `#F6F2E9` parchment | The page (about 60%) |
| `--anchor` | `#0C3C2D` deep emerald | Text, rules, the emerald blocks (about 30%) |
| `--accent` | `#C9A24A` antique gold | The main action, overdue chips, the match score (about 10%) |

Every other tone is a mix of these three (`color-mix(in oklab, ...)`), so no fourth hue appears:

| Derived token | Mix | Used for |
| --- | --- | --- |
| `--muted` | anchor 78% | Secondary text (`#406152`) |
| `--rule` | anchor 16% | Hairlines between rows |
| `--rule-strong` | anchor 32% | Section and header rules |
| `--rule-control` | anchor 56% | Edges of inputs and segmented controls |
| `--tint` | anchor 6% | Row hover, skeletons |
| `--on-anchor-muted` | base 74% | Secondary text on emerald |
| `--on-anchor-rule` | base 20% | Rules on emerald |
| `--accent-hover` | accent 85%, toward base | Gold button hover (lighter, not darker) |
| `--scrim` | anchor 40% | Behind the drawer |

**Gold budget.** One gold button per screen at most, plus overdue chips and the match score. On the
404 page the numeral is the gold moment, so its button is outlined.

**Contrast** (measured in the browser from the resolved colours):

| Pair | Ratio | Needs |
| --- | --- | --- |
| Emerald text on parchment | 11.06 | 4.5 |
| Muted text on parchment | 6.16 | 4.5 |
| Muted text on row hover tint | 5.49 | 4.5 |
| Emerald text on gold | 5.15 | 4.5 |
| Emerald text on gold hover | 5.84 | 4.5 |
| Parchment text on emerald | 11.06 | 4.5 |
| Muted parchment on emerald | 6.53 | 4.5 |
| Gold numeral on emerald | 5.15 | 3 (large) |
| Control edge on parchment | 3.45 | 3 (WCAG 1.4.11) |
| Gold on parchment | 2.15 | never used as text |

## Type

- **Newsreader** (serif, optical sizes on): headlines, company names, the score and 404 numerals.
- **Hanken Grotesk** (sans): the interface, labels, dates, buttons.
- Both come through `next/font/google`, which downloads them at build time and serves them from the app.
  The browser never calls Google.
- Numbers that line up in columns use `.tnum` (tabular figures).

| Use | Font | Size (phone / desktop) |
| --- | --- | --- |
| Overview question | Newsreader 400, -0.02em | 48 / 96 to 112px, two lines at most |
| Detail company name | Newsreader 400 | 52 (38 when a word is longer than 11 letters) / 96px |
| Match score numeral | Newsreader 500, gold on emerald | 120 / 200px |
| 404 numeral | Newsreader 500, gold on emerald | 144 / 232 to 280px |
| Section heading | Newsreader | 28 to 40px |
| Company name in lists | Newsreader | 22 to 24px |
| Body and controls | Hanken Grotesk | 15 to 17px |
| Labels, captions | Hanken Grotesk | 13 to 14px |

## Layout

- Container `max-w-300` (1200px) with 20px side padding on phones and 32px from 768px.
- Header: 72px, logo left, one action slot right, a strong rule below.
- **Overview:** question headline, the full-width emerald "Chase today" band (chase list 8 columns,
  "Coming up" 4 columns), the stage bar, then the register.
- **Register:** grouped by decision order (Interviewing, Offer, Applied, Saved, Closed). From 1024px each
  application is one table row with shared column widths (`REGISTER_COLUMNS`). Below 1024px the company
  and match sit on top, with the other values as labelled pairs: four across on tablets, two on phones.
- **Stage bar:** each stage owns a segment with its label under it. Segments grow by their share of
  applications and wrap as whole units on phones. An empty stage keeps its place as a hairline.
- **Detail:** title block (company, role, facts line, Edit, Write an email, and one gold action), the
  stage control, then 8 + 4 columns: the match block and check form on the left; Facts, Next and Delete
  on the right. The gold action is the next best step, in this order: "Write the follow-up" when a
  follow-up is due, "Prepare for the interview" while interviewing, "Run match check" when there is none.
  The buttons sit beside the company name when both fit on one line; otherwise they move under it, so a
  long name never breaks mid-word.
- **Interview prep:** the headline names the next interview ("Technical interview on Thu 17 Dec at
  11:00."), then 8 + 4 columns: likely questions, brush up and your stories on the left; your
  interviews, questions to ask them and the checklist on the right. "Prepare the questions" is the
  page's only gold button, and only until the first set exists. Practice opens in the drawer.

## Components

| Piece | File | Rules |
| --- | --- | --- |
| Button | `ui/button.tsx` | `gold` (one per screen), `outline`, `text` (underlined, lined up with the column edge), `inverse` (on emerald). 44px tall, press scale 0.97 |
| Chip | `ui/chip.tsx` | `overdue` and `score` (gold fill), `have` (emerald fill), `gap` (emerald outline). Always text, never colour alone |
| Field | `ui/field.tsx` | Label above, "Optional" on the right, hint below, errors in emerald with a top rule (never red) |
| Drawer | `ui/drawer.tsx` | Portalled to `body`. 480px panel from the right on desktop, bottom sheet (92dvh) below 768px. Focus trap, Esc, scroll lock, focus returns |
| Stage control | `detail/stage-control.tsx` | Segmented, optimistic. The emerald fill slides to the chosen stage; a failed save slides back and says why |
| Match block | `detail/match-band.tsx` | Emerald band, gold numeral, the verdict, the arithmetic, then must-have and nice-to-have rows |
| Not found | `not-found-view.tsx` | Shared by unknown addresses and missing applications |
| Kind picker | `interview/kind-picker.tsx` | The interview type as a segmented radio group: 2 across in the side column, 4 across in the wide one |
| Question row | `interview/questions-section.tsx` | Number, category, the question in Newsreader 20px, then "How to answer" (opens the plan in place, numbered steps) and "Practice" (opens the drawer) |
| Practice drawer | `interview/practice-panel.tsx` | Answer, then "What works", "What is missing" and "A stronger answer". Focus moves to the first result. Nothing is stored |
| Job import | `applications/job-import-panel.tsx` | Top of the add drawer only. Link field with an outline "Fill in" (Enter reads the link, it never saves the form); "Paste the job text instead" opens a text box, which also opens by itself after a failed link. A one-line note says where the details came from; fields not found get the hint "Not found in the job post" |
| Stories | `interview/stories.tsx` | Three STAR slots that open in place. Saved in the browser on blur, never sent anywhere |

## Motion

The easing curves follow emilkowalski/skills: `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)`,
`--ease-drawer` `cubic-bezier(0.32, 0.72, 0, 1)` and `--ease-in-out` `cubic-bezier(0.65, 0, 0.35, 1)`.
Only `transform` and `opacity` move.

| What | Duration | Why |
| --- | --- | --- |
| Page enter (`app/template.tsx`) | 220ms, 8px rise | Marks a new page without delay |
| Register rows, first paint | 280ms each, 24ms apart, first 6 rows | Reads as one list arriving |
| Stage fill slide | 260ms | Shows the change happened where you clicked |
| Drawer | 320ms open, 240ms close | Feels physical; closing is quicker |
| Score count-up | 600ms, only after a new check | Rewards a fresh result; never on a normal visit |
| Skill chips after a check | `chip-in`, scale 0.96 to 1 | Settles the new result |
| Button press | 150ms, scale 0.97 | Confirms the tap |

**Reduced motion:** nothing moves. Animations become 120ms fades with no delay, and the score shows its
final value at once.

## Logo

The **Ledger D**: a capital D drawn as a bound ledger, with two binding holes on the spine and a gold
rule underneath, like the line under a register's last entry. Files: `src/components/brand/logo.tsx`
(mark and wordmark), `src/app/icon.svg` (favicon: parchment D on an emerald tile, rings removed so it
stays clear at 16px). Keep clear space of half the mark's height around it. Never recolour the
mark beyond emerald, parchment and gold.

## Writing

- Sentence case. Plain words. Buttons say what happens ("Save application", "Yes, delete it").
- No em dashes, no strings of middle dots, no exclamation marks.
- Dates read like "9 Dec" in lists and "9 Dec 2026" in facts.
- Errors say what happened and what is kept: "Could not save. Your changes are still here."

## Avoid

- Cards, drop shadows, gradients, glass effects, rounded corners.
- Coloured dots, pastel avatar circles, emoji, decorative icons. Words do the work; if an icon is ever
  needed, use one library (Phosphor) and never draw one by hand.
- Small uppercase labels above headings.
- A second gold button on a screen, or the same action offered twice on one page.
- Gold text on parchment.
- Red for errors (the palette has three colours; errors use emerald and a rule).

## Screen check before shipping

Check at 1440, 1100, 768, 390 and 360px wide: overview, detail with and without a match check, the add
and edit drawer (panel and bottom sheet), the empty register, a failed load, the loading skeletons, and
the 404 page. There must be no horizontal scroll, no wrapped buttons and no cut-off labels. Also check:
keyboard (`/` focuses search, `N` opens the add drawer, Esc closes it), visible focus everywhere, and
reduced motion.
