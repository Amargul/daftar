# Job Tracker web: design rules

These rules come from the UI research for this project (taste-skill, minimalist-ui, ui-ux-pro-max, impeccable, emilkowalski/skills and Refero DESIGN.md examples). Follow them for every screen.

## Direction

Job Tracker is a calm, editorial, data-dense working tool in the vein of Linear or Attio: warm paper-white page, one ink-blue accent, 1px hairlines instead of boxes, and tabular mono numbers so columns scan fast. Dials: DESIGN_VARIANCE 3 (strict grid, left-aligned, no hero), MOTION 2 (color and transform transitions only, 120-150ms), VISUAL_DENSITY 6 (40px table rows, no card around rows). Light theme only for v1 (color-scheme: light, no dark block) so there is one strategy to maintain. Research note: the taste skills target landing pages, so only their craft rules (type, color, borders, states, copy, a11y) are applied here. Deviation from the brief: muted text is #6B6A67, not #787774, because #787774 on #FBFBFA is about 4.3:1 and fails AA for 13-14px text; #6B6A67 gives about 5.2:1. Withdrawn badge text uses the same #6B6A67 on #F1F1EF (about 4.8:1). Inputs use a stronger border (#8C8C88, about 3.4:1 on white) because WCAG 1.4.11 needs 3:1 for a field boundary; #EAEAEA stays for decorative dividers only.

## Tokens

```css
:root {
  color-scheme: light;

  /* surfaces */
  --color-bg: #FBFBFA;
  --color-surface: #FFFFFF;
  --color-surface-hover: #F7F7F5;
  --color-skeleton: #F1F1EF;
  --color-scrim: rgba(47, 52, 55, 0.16);

  /* text */
  --color-text: #2F3437;
  --color-text-muted: #6B6A67;

  /* lines */
  --color-border: #EAEAEA;
  --color-border-strong: #8C8C88;

  /* one accent: focus ring, links, selected tab, high match score */
  --color-accent: #2F5D8A;
  --color-focus-ring: #2F5D8A;

  /* primary button */
  --color-primary: #2F3437;
  --color-primary-hover: #1F2326;
  --color-on-primary: #FFFFFF;

  /* danger (error text, delete confirm) */
  --color-danger: #9F2F2D;
  --color-danger-bg: #FDEBEC;

  /* status badges: background / text, all pass AA at 12px */
  --status-saved-bg: #F1F1EF;
  --status-saved-fg: #5F5E5B;
  --status-applied-bg: #E1F3FE;
  --status-applied-fg: #1F6C9F;
  --status-interviewing-bg: #FBF3DB;
  --status-interviewing-fg: #956400;
  --status-offer-bg: #EDF3EC;
  --status-offer-fg: #346538;
  --status-rejected-bg: #FDEBEC;
  --status-rejected-fg: #9F2F2D;
  --status-withdrawn-bg: #F1F1EF;
  --status-withdrawn-fg: #6B6A67;

  /* match score thresholds (number carries meaning, colour supports it) */
  --score-high: #2F5D8A;
  --score-mid: #2F3437;
  --score-low: #6B6A67;

  /* radius: one scale */
  --radius-badge: 4px;
  --radius-control: 6px;
  --radius-surface: 8px;

  /* elevation: only for drawer and popovers */
  --shadow-float: 0 8px 24px rgba(47, 52, 55, 0.08);

  /* motion */
  --duration-fast: 120ms;
  --duration-base: 150ms;
  --duration-drawer: 180ms;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);

  /* layout */
  --container-max: 1200px;
  --gutter: 24px;
  --row-height: 40px;
  --header-height: 32px;
  --drawer-width: 440px;
}

/* Tailwind v4 mapping (app/globals.css) */
@theme inline {
  --color-bg: var(--color-bg);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

/* Numbers, dates, scores */
.num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
```

## Fonts

next/font/google, both loaded in app/layout.tsx and exposed as CSS variables:
- import { Geist, Geist_Mono } from "next/font/google"
- const geistSans = Geist({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-geist-sans", display: "swap" })
- const geistMono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-geist-mono", display: "swap" })
- Apply both variable classes on <html>, body font-family var(--font-sans).
Usage: Geist 400 for body and table text, 500 for labels, tabs and badges, 600 for headings, company names and the selected tab. Geist Mono 400 for dates and counts in tables, 500 for the match score number. No Inter, no serif. Phosphor icons come from @phosphor-icons/react (regular weight only, imported per icon, not an icon font).

## Type scale

- page-title: Geist 600, 22px / 1.3, letter-spacing -0.01em (top bar "Applications", detail company name)
- drawer-title: Geist 600, 20px / 1.3, -0.01em
- section-heading: Geist 600, 14px / 1.4 (detail "Must-have skills", "Nice-to-have skills", "Results")
- body: Geist 400, 14px / 1.5, max-width 65ch for paragraphs (match summary, job post helper)
- table-cell: Geist 400, 13px / 1.4 (company, role, location)
- table-cell-strong: Geist 600, 13px / 1.4 (company name only)
- table-header: Geist 500, 12px / 1.4, color text-muted, no uppercase, no tracking
- mono-meta: Geist Mono 400, 13px / 1.4, tabular-nums (dates, counts, applied on, follow-up)
- tab-label: Geist 500, 13px / 1.4 (counts in Geist Mono 12px muted beside the label)
- label: Geist 500, 12px / 1.4, color text (above each input)
- helper and error: Geist 400, 12px / 1.4, helper text-muted, error var(--color-danger)
- badge: Geist 500, 12px / 1.4, padding 2px 8px, no uppercase, no letter-spacing
- button: Geist 500, 13px / 1 (height 32px)
- score-number: Geist Mono 500, 56px / 1, letter-spacing -0.02em, tabular-nums; "/100" beside it Geist Mono 400, 16px, muted
- skill-row: Geist 400, 14px / 1.4

## Components

PAGE SHELL: body bg var(--color-bg). One container max-width 1200px, margin 0 auto, padding 0 24px (16px below 768px). Left-aligned, no centered hero, no sidebar. Vertical rhythm: top bar, 24px gap, content.

TOP BAR (applications list): height 56px, flex, justify space-between, align center, border-bottom 1px var(--color-border) on the page. Left: "Applications" page-title. Right: filter tabs row then the Add button, gap 24px between them. Must fit on one line at 1024px: tabs gap 16px, label + count. At widths below 1100px the tabs drop to a full-width second row under the title, overflow-x auto, no wrap, height 40px.

FILTER TABS: segmented row, no pills, no chips. Each tab: height 36px, text color text-muted, count in Geist Mono beside label. Hover: color text. Selected: color text, font-weight 600, 2px solid underline in var(--color-accent) at the bottom edge (box-shadow inset 0 -2px 0 or border-bottom 2px). Order: All, Saved, Applied, Interviewing, Offer, Rejected, Withdrawn. Counts show for every tab. Focus: 2px outline var(--color-focus-ring) offset 2px. Color transition 120ms.

ADD BUTTON (primary): see BUTTONS. Label "Add application".

TABLE (desktop, 768px and up): table width 100%, no shadow, no radius, border-top and border-bottom 1px var(--color-border), background var(--color-surface). Header row height 32px, position sticky top 0, background var(--color-bg), border-bottom 1px var(--color-border), font table-header. Body rows height 40px, border-bottom 1px var(--color-border), last row keeps its border. No row boxes, no inner cards. Row hover background var(--color-surface-hover) with 120ms background transition. Padding per cell 0 12px, first cell padding-left 0. Row click opens the drawer; the whole row is a button-like target with focus ring on the company cell.
Column widths (fixed, table-layout fixed): Company 26% (min 180px), Role 24%, Status 128px, Location 15%, Applied on 112px right-aligned, Follow-up 112px right-aligned, Match score 80px right-aligned.
Text cells truncate with ellipsis at one line. Numeric and date columns: right-aligned, class num. Empty value: "-" in text-muted, no em dash.

STATUS BADGE: inline-flex, height 20px, padding 2px 8px, radius 4px, font badge, background and color from --status-{name}-bg / -fg. Text is the status name in sentence case ("Interviewing"). No dot, no icon, no border.

MATCH SCORE (table and detail): mono number only, 0-100, class num, 13px in table. Color: 70 and above var(--score-high), 40 to 69 var(--score-mid), under 40 var(--score-low). No bar, no filled track. Empty (no analysis yet): "-" muted.

MOBILE LIST (below 768px): the table is hidden and each application renders as a stacked block from the same ApplicationRow component (two markup branches toggled with Tailwind hidden/md:table-row and md:hidden, no JS media query). Block: padding 12px 0, border-bottom 1px var(--color-border), min-height 40px. Line 1: company (table-cell-strong) left, status badge right, space-between. Line 2: role (text-muted, 13px) left, then mono "Applied 12 Dec 2026" right. Line 3 only if a score exists: "Match 72" in mono, colored by the score rule.

LOADING: 6 skeleton rows at row-height 40px, one per column, each bar height 12px, radius 4px, background var(--color-skeleton), widths 60-80% of the column with one fixed value per column so the layout does not shift. Static, no shimmer. No spinner anywhere.

EMPTY STATE: one line text-muted 14px: "No applications with this status." or "No applications yet." followed by a primary Add application button with 12px gap. No illustration, no icon. Left-aligned, top padding 48px.

ERROR: inline text in var(--color-danger), 13px, placed above the table (page-level) or under the field. Copy: "Could not load applications. Try again." with a secondary Retry button.

DRAWER (add and edit): fixed right, top 0, bottom 0, width var(--drawer-width) = 440px (100vw below 768px), background var(--color-surface), border-left 1px var(--color-border), border-radius 8px 0 0 8px, box-shadow var(--shadow-float). Scrim full screen var(--color-scrim), click closes. Header: padding 20px 24px, drawer-title "Add application" or "Edit application", close button ghost with Phosphor X 16px, height 32px. Body: padding 0 24px, overflow-y auto, fields stacked with gap 8px inside a field, 20px between fields. Footer: border-top 1px var(--color-border), padding 16px 24px, flex space-between: left Delete (edit mode only), right Cancel (secondary) then Save (primary), gap 8px. Esc closes. Enter-from-keyboard submit allowed.

FIELDS: order Company, Role, Location, Status (native select styled identically to input), Applied on (date input, mono), Follow-up (date input, mono), Job post URL, Notes (textarea, 3 rows). Label above the input (label style), helper text below in markup (helper style), error text below the field in var(--color-danger) with 12px text. Never use placeholder as the label. Placeholder color text-muted, only for example values like "e.g. Senior React developer".
INPUT: height 32px, padding 0 10px, border 1px var(--color-border-strong), radius 6px, background surface, font 14px. Textarea padding 8px 10px, line-height 1.5. Focus: outline 2px solid var(--color-focus-ring), outline-offset 2px, border-color var(--color-focus-ring). Invalid: border-color var(--color-danger). Transition border-color 120ms.

DELETE (two-step inline): footer shows ghost button "Delete" in var(--color-danger) text. First click swaps it to a danger-bg button "Confirm delete" plus a ghost "Cancel" to its left. Nothing is removed until confirm. No window.alert, no window.confirm. On failure show inline error "Could not delete. Try again."

BUTTONS: height 32px, padding 0 12px, radius 6px, font 13px weight 500, no uppercase, gap 6px with 16px icon when present.
- Primary: bg var(--color-primary), text var(--color-on-primary) (contrast about 12.6:1), hover bg var(--color-primary-hover), :active transform scale(0.97), transition background-color 120ms, transform 120ms.
- Secondary: bg var(--color-surface), 1px solid var(--color-border-strong) border, text var(--color-text), hover bg var(--color-surface-hover).
- Ghost: no border, text var(--color-text-muted), hover text var(--color-text).
- Danger confirm: bg var(--color-danger-bg), text var(--color-danger), 1px solid transparent, hover slightly darker bg #FBDDE0 (only hover exception).
Labels 1-2 words on one line: "Add application", "Save", "Cancel", "Delete", "Confirm delete", "Analyze".
Focus for all: outline 2px solid var(--color-focus-ring), outline-offset 2px.

DETAIL PAGE (/applications/[id]): top bar: left ghost back link "Applications" with Phosphor ArrowLeft 16px; right Edit (secondary). Below: company as page-title, role in text-muted 14px, status badge, Applied on and Follow-up as mono-meta with labels above. Then a two-column grid at 768px and up: grid-template-columns 5fr 7fr, gap 32px, align start. Below 768px: single column, input first, results second.
LEFT (input): "Job post" label, textarea min-height 280px, helper "Paste the full posting." Then "Your skills" label, textarea min-height 96px, helper "One skill per line or comma-separated." Then primary button "Analyze" full width of the column at 32px height, disabled state bg var(--color-skeleton), text text-muted, cursor not-allowed.
RIGHT (results): empty state text-muted 14px "Paste a job post to see your match." Loaded order: (1) "Match score" label 12px muted, then score-number (56px Geist Mono 500) with "/100" beside it, baseline aligned, colored by threshold; (2) one summary paragraph body, max-width 65ch, 3 sentences max, margin-top 16px; (3) section "Must-have skills" heading, then rows; (4) section "Nice-to-have skills" heading, then rows.
SKILL ROW: height 32px, flex, align center, gap 8px, border-bottom 1px var(--color-border). Left icon Phosphor Check (16px, color var(--status-offer-fg)) for matched or X (16px, color var(--color-danger)) for missing. Skill name skill-row text var(--color-text). Right: badge with text "Matched" (offer colors) or "Missing" (rejected colors). Meaning never depends on color alone: icon, word and tag all say it.
Error inline under Analyze: "Could not analyze. Try again." in var(--color-danger).

FORMS GENERAL: gap 8px between label, input and helper; 20px between field groups. Max form width inside the drawer is the drawer body itself, no inner card.

## Motion

Transitions only on background-color, border-color, color, box-shadow, transform (transform only for :active press and the drawer). Durations: 120ms for hover, focus and color; 150ms for tab underline and row hover; 180ms for drawer slide. Easing: var(--ease-out), cubic-bezier(0.16, 1, 0.3, 1), for every transition. No ease-in on enter or exit.
- Button press: transform scale(0.97) on :active, 120ms.
- Drawer enter and exit: translateX(100%) to 0 (exit reverses), 180ms ease-out; scrim fades opacity 0 to 1 over 150ms. No scale on the drawer.
- Tab underline: transition of border or box-shadow color 150ms; no sliding indicator.
- Skeleton rows: static, no pulse, no shimmer.
- No staggered entry, no scroll listeners, no parallax, no animation library. Never animate layout properties (height, width, top).
- prefers-reduced-motion: reduce: set transition-duration to 0ms and remove the drawer transform (the drawer appears instantly, scrim still changes color).
- Hover on table rows is a background change only (120ms).

## Avoid (AI tells)

- Centered hero, marketing header block or eyebrow labels on any app screen
- Uppercase wide-tracked labels above table headers or sections
- Card wrapped around each table row, stat tile or section (cards inside cards)
- Inter, Roboto, Open Sans or any serif as the UI font
- Lucide, Heroicons, emoji, or a hand-drawn SVG icon set; no emoji in status, empty states or headings
- Filled pill or chip filters for status tabs; use the underline tabs
- Colored status dots on rows, tabs or nav
- Status pills in saturated colors or any color beyond the six listed pairs
- Pure #000000 text or pure #FFFFFF page background
- Multiple accent colors, purple or blue gradients, gradient buttons or glow shadows
- Tailwind shadow-md, shadow-lg or shadow-xl; table or row shadows
- Filled progress tracks or bars behind match scores
- Centered modal for add or edit (use the 440px right drawer)
- window.alert or window.confirm for delete
- Placeholder text used as the field label
- Em dashes or en dashes in any UI string, placeholder or comment shown to users (use commas, periods or colons; use a plain hyphen for empty values)
- Copy such as Elevate, Seamless, Unleash, Streamline, Powerful, or fake-precise demo numbers like 99.9%
- Spinner-only loading state (use skeleton rows)
- Left sidebar navigation (use the top bar)
- Staggered entry animations, parallax or scroll listeners on this daily-use tool
- Rounded-full buttons, rounded-full containers or radii above 8px on any container
- Score shown as a colored badge or chart before the number; the number must come first
- Color-only meaning for matched or missing skills

## Screenshot checklist

- Applications list at 1440px: top bar on one line, title left, tabs with counts and Add application right, selected tab has a 2px accent underline and no fill.
- Same list at 1024px: top bar still fits on one line, no wrapping label on Add application.
- Table: 32px sticky header, 40px rows, 1px dividers only, no shadow, no card border around rows, dates right-aligned in Geist Mono as 12 Dec 2026, empty cell shows a muted hyphen.
- All six status badges side by side: saved, applied, interviewing, offer, rejected, withdrawn; check each withdrawn and saved text is readable.
- Row hover shows only a background shift; focus ring visible on the row and on each tab via keyboard.
- Add application drawer at 440px: labels above fields, helper text below, Save and Cancel bottom right, no centered modal, no placeholder used as label.
- Edit drawer footer: Delete in danger text; after one click it becomes Confirm delete plus Cancel; nothing removed before confirm.
- Error states: invalid field shows danger text under the input; page-level error reads Could not save. Try again. with no emoji.
- Loading: six skeleton rows whose column widths match the header; no spinner anywhere.
- Empty state: one muted line plus the Add application button, no illustration.
- Mobile 375px: each application is a stacked block with company and status on line one, role and applied date on line two; tabs scroll horizontally without wrapping.
- Detail page at 1440px: back link, company title, status badge, two columns 5/12 and 7/12; left textarea and skills field, Analyze button.
- Detail results: score number 56px in Geist Mono first, colored by threshold, /100 beside it; summary at most 3 sentences; skill rows show check or x icon plus Matched or Missing tag.
- Detail at 768px and 375px: single column with inputs first, results second.
- Contrast spot-check: muted text on the page background at least 4.5:1; withdrawn badge text at least 4.5:1; input border visible at 3:1.
- Reduced motion on: drawer appears without slide; no transforms other than press state.
- Search the rendered UI for em or en dashes and emoji: none present.

## Sources

- Research 1: design-taste-frontend, minimalist-ui, redesign-existing-projects skill rules (craft rules only; landing-page rules excluded)
- Research 2: ui-ux-pro-max Data-Dense and Minimalism rows (partial; numeric values from README summaries; anti-patterns from impeccable README summary)
- Research 3: emilkowalski/skills motion tips (press scale, ease-out, under 300ms, tabular-nums), Refero Linear and Notion reference tokens (dark-mode values not used; light theme chosen)
- Contrast figures computed by hand from sRGB relative luminance for every status pair, muted text, accent on white, primary button, and danger text; all listed pairs at or above 4.5:1 after the muted-text change to #6B6A67
- next/font/google: Geist and Geist Mono (weights 400, 500, 600 and 400, 500)
- Phosphor icons: @phosphor-icons/react, regular weight, imported per icon (not an icon font)
- Tailwind v4 @theme inline mapping of CSS variables for fonts and colors
