# Articles — the editorial guide (for people and for the daily publishing job)

The `/articles` section publishes **one genuinely useful article a day** about Tambola (Housie) for Indian families,
kitty groups and festival hosts. A scheduled job writes the article at about **9:00 AM India time (IST)**, checks it
and pushes it to `main`, which deploys the site. The job runs unattended, so this guide is strict: if a rule here
cannot be met on a given day, **publish nothing that day** — a skipped day costs nothing, a bad article costs trust
(and Google's trust: the site was once refused by AdSense for "low-value content").

How the section works technically: `README.md` → "Articles". The rules below are enforced where possible by
`src/features/articles/__tests__/content.test.ts` (rules in `src/features/articles/validate.ts`).

---

## 1. Purpose and audience

- **Who reads:** mainly women aged 30–70 in India — kitty party members and hosts, mothers and grandmothers planning a
  family game, people organising society, office or festival events. Many read on a phone, some with reading glasses.
- **What they want:** a concrete plan they can use this week — what to do, in what order, with what prizes and
  patterns, and how to play it (on Letsplaytambola, or on paper with our tools).
- **What an article is for:** to help someone run a better, happier game. Not to fill a calendar, not to rank for a
  keyword, not to sell anything.

## 2. Voice

- Warm, practical **Indian English**: "kitty", "Nani", "society function", "chai", "UPI", rupees written as ₹.
  British spelling (colour, favourite, organise).
- **Second person** ("you", "your group"), short sentences, plain words. Explain any pattern name the first time.
- **No hype, no clickbait**: no "ultimate", "amazing", "you won't believe", "game-changer", "unlock", "delve",
  "in today's fast-paced world", "whether you're a … or a …", no emoji in the body, no exclamation marks except in
  quoted calls ("Two fat ladies, 88!").
- Respectful of every family and faith. Festivals are described with warmth and accuracy, never mocked or argued.
- Never say "account", "log in" or "sign up" except to say that nobody needs one.

## 3. Originality and Google's guidance

- **Write from scratch.** Never copy, translate or closely paraphrase another page. Sources are for checking facts,
  not for wording or structure. If you notice yourself following a source's outline, close it and write from notes.
- Follow Google's guidance on **helpful, reliable, people-first content**: written for people first; shows real,
  first-hand understanding of the game; leaves the reader satisfied without needing to search again. Avoid what
  Google's spam policies call **scaled content abuse** (many pages made mainly to rank) and **thin content**.
  One good article a day is the goal — never more than one, never a near-copy of an earlier one with the festival
  name changed.
- **Add something only we can add.** Each article must contain at least one concrete, specific element that a reader
  could not get from a generic list: a timed plan for the evening, a prize plan by round, a tested house rule, a
  pattern menu with reasons, the numbers from our own simulation (see §8), a printable/offline plan using our tools.
- **No AI boilerplate.** No "In conclusion", "In this article we will", "Let's dive in", summaries that repeat the
  intro, or paragraphs that say nothing. Every paragraph must give the reader something to do or know.

## 4. Topic selection

Choose today's topic in this order:

1. **An occasion 3–14 days away** (see the calendar below) that has no article yet this year.
2. If none, an **evergreen topic** (list below) not yet covered, or covered from a clearly different angle.
3. If neither works, **skip the day**.

### Occasions calendar (verify every date — see §5)

| When (approx.) | Occasion | Angle ideas |
|---|---|---|
| 31 Dec / 1 Jan | New Year's Eve / New Year | midnight Full House timing, family vs kitty versions |
| ~13 Jan | Lohri | bonfire-night game, Punjabi family get-togethers |
| ~14–15 Jan | Makar Sankranti / Pongal / Uttarayan / Bihu (Jan) | kite-day breaks, harvest-themed prizes |
| 26 Jan | Republic Day | tricolour theme, Indian calls (42, 47 …), society functions |
| Feb | Valentine's / kitty "love" themes, Basant Panchami | couples' round, yellow theme |
| Feb/Mar | Maha Shivratri, school exam season | quiet family evenings, short games for exam breaks |
| Mar | Holi; 8 Mar International Women's Day | colour theme, all-women kitty event |
| Mar/Apr | Gudi Padwa / Ugadi, Navratri (Chaitra), Eid al-Fitr | family get-togethers, new-year themes |
| Apr–Jun | Summer holidays, cricket season (IPL) | games for kids, cricket-themed calls/patterns |
| Jun–Sep | Monsoon | indoor games for rainy afternoons |
| Jul/Aug | Teej (Hariyali Teej) | green theme, kitty "Teej Special" |
| Aug | Raksha Bandhan, 15 Aug Independence Day, Janmashtami | siblings' round, tricolour, Krishna-themed names |
| Aug/Sep | Ganesh Chaturthi, Onam | society pandal events, family meals |
| Sep/Oct | Navratri / Durga Puja / Dussehra | garba-night breaks, pandal events |
| Oct/Nov | Karva Chauth, Diwali, Bhai Dooj, Chhath | kitty Diwali party, cross-city family game |
| Nov–Feb | Wedding season, sangeet, mehndi | Tambola at a sangeet, bride/groom-themed patterns |
| Dec | Christmas, office year-end parties | office party Tambola, Secret-Santa prizes |
| Any | Birthdays, anniversaries, retirement, senior groups | age-themed calls, retirement party plan |

### Evergreen topics

Rules for beginners; every pattern explained (one family of patterns per article); variations and house rules;
hosting tips; printable/offline play with paper tickets; history of Housie (sourced); prize ideas without money;
accessibility for elders; games for children; playing across cities on WhatsApp; how to call numbers well; number
calls and their stories; Tambola at office parties / society functions / school events; troubleshooting
(no sound on iPhone, late arrivals, ties).

### No duplication

Before choosing, list `content/articles/` and read every existing **title, slug and description**:

- At most **one article per festival per year** (e.g. one Diwali article for 2027), unless the second is clearly
  different (e.g. "Diwali kitty party" vs "Diwali Tambola for a cross-city family" — different reader, different plan).
- Never reuse a title, and never publish an article whose main advice repeats an existing one. Link to it instead.
- An earlier article can be **updated** instead (add `updated: YYYY-MM-DD`, change the year-specific facts), when
  that is more useful than a new one. That counts as the day's publication.

## 5. Timeliness and dates

- Publish festival articles **3–14 days before** the occasion.
- **Verify the real date of this year's occasion** with web search from a reliable source (e.g. the Government of
  India holiday list, drikpanchang.com, a national newspaper). Many Indian festivals follow the lunar calendar and
  move every year, and some differ by region — say so in the article when they do ("in most of North India…").
- If two reliable sources disagree on the date and you cannot settle it, write the article without stating the date.
- The file's `date` is **today's date in India** (`TZ=Asia/Kolkata date +%F`). Never back-date, never future-date.
  (The site also hides any file dated after the build date, but the job must not rely on that.)

## 6. Research and fact-checking

- Use **web search** for every factual claim that does not come from the site itself: festival dates and customs,
  history, any number. Prefer official bodies, museums, encyclopaedias, established newspapers and broadcasters.
  Avoid casino, betting and "party supplies" sites as sources.
- Cite **1–4 reputable sources** in `sources` (at most 6) for the factual claims you make. Sources must be `https://`.
  Open each page you cite and check it says what you say. If pages cannot be opened from your environment (fetching
  blocked), a claim may stand only if at least two independent reputable search results state it in their excerpts;
  cite those pages, word the claim no more strongly than the excerpts do, and leave out anything you could not confirm.
- **Never invent** statistics, quotes, studies, surveys, people, testimonials, events, prices or "experts". No
  "a survey found", no "according to experts" without a real, cited source. No fictional reader stories presented as
  real ("Meena from Pune told us…"). Clearly hypothetical examples are fine ("say your group has 12 members").
- If a fact cannot be verified, **leave it out**.
- The content test **requires `sources`** whenever the body or FAQ contains a % figure, "per cent", "according to",
  "study", "survey" or "research shows/found".

## 7. Site facts must match the code

Anything said about Letsplaytambola must be true today. Check it in the code, not from memory:

| Fact | Where to check |
|---|---|
| Ways to win (26 patterns, names, rules, presets Classic / Lines + House / Just Full House) | `src/core/data.ts` (`RULES`, `PRESETS`) |
| Number calls and how they are spoken ("Single number, 7", "4 and 2, 42") | `src/core/data.ts` (`CALLOUTS`, `spokenNumber`, `speechFor`) |
| Ticket rules (3×9, 15 numbers, 5 per row, column ranges) | `src/core/ticket.ts` |
| Auto call speeds (4/6/8/10 s, default 6), max players (100), name lengths, 24-hour game expiry | `src/core/data.ts` |
| Button labels ("Create game & get link", "Start the game", "Play again with same people", "Claim!") | `src/features/host`, `src/features/game` |
| What the host and players see and can do | `/how-to-play` (`src/features/website/guide/HowToPlay.tsx`) |
| The tools: up to 120 tickets, 3/6/12 per A4 page, set codes, calling sheet; caller features | `src/features/tools/*` |

Never promise features that do not exist (no app download, no chat, no payments, no accounts).

## 8. Our own numbers (allowed without an outside source)

You may use results that we computed ourselves with the site's own code, described honestly as such ("we dealt
thousands of practice games with our ticket generator…"). Example, reproducible with `genTicket` and a seeded shuffle:
with 10–20 players, Full House usually falls between the 65th and 85th number (median ≈ 75); Early Five after ≈ 13–15
numbers; the first full line after ≈ 40–45. Do not present these as a "study" or with % figures.

## 9. Structure

- **Title** (≤ 70 characters, aim for ≤ 60–65) with the main phrase near the start. It is the page's H1 — the body
  must not contain an H1 (`# `).
- **Intro**: 2–3 sentences that say who it is for and what they will get. No throat-clearing.
- **4–7 `##` sections** (the test requires at least 3), each with a clear, specific heading. `###` and `####` only
  inside a section, never skipping a level.
- Practical **lists** (steps, prize plans, checklists), and a **table** where it really helps (timings, comparisons).
- A section **"How to play it on Letsplaytambola"** with internal links where natural: `/host`,
  `/tambola-ticket-generator`, `/tambola-number-caller`, `/how-to-play`, `/ways-to-win` (anchors like
  `/ways-to-win#laddoo`), `/tambola-number-calls`, or other articles (`/articles/<slug>`). **2–4 internal links**
  per article (the test requires at least 2), all to pages that exist.
- Optional **FAQ**: 3–5 real questions with short, complete answers (2–6 allowed), in the front matter — it is shown
  on the page and as FAQPage structured data. Do not repeat the body word for word.
- Length: **900–1,600 words** typical (the test allows 700–2,500).

## 10. SEO basics (people first)

- Title ≤ 60–70 characters, **description 120–160 characters** (enforced), both natural sentences.
- Use the words people search naturally ("Tambola", "Housie", "kitty party", the festival name and year) — no
  keyword stuffing, no lists of keywords.
- 2–4 internal links with descriptive link text (never "click here").
- External links only in `sources` or where they truly help; always `https://`.

## 11. Safety

- **No gambling or real-money advice.** Never "bet", "gamble", "jackpot", "casino", "wager" (the test refuses
  them). Prizes are sweets, gifts, privileges. If a group plays with a ticket price, say only that money is settled
  between members, outside the app, and keep it small.
- **No medical, legal or financial advice.** For elders, stick to comfort and accessibility (big print, pace, sound),
  never health claims.
- Nothing political, nothing religious beyond respectful festival context, nothing about castes or communities.
- Family-friendly always: no alcohol-centred themes, no adult jokes, no body-shaming calls.
- No personal data, real names of private people, or photos of people.

## 12. File naming and front matter

File: `content/articles/YYYY-MM-DD-slug.md` — the date is today in IST, the slug repeats the `slug` field exactly.

```markdown
---
title: "Diwali Tambola for families in different cities"
description: "One link, one game, three cities: a step-by-step Diwali Tambola plan for families who live apart, with prize ideas and timing for the evening."
date: 2027-10-25
slug: diwali-tambola-for-families-in-different-cities
tags: [festivals, family]
author: Letsplaytambola team
sources:
  - title: "Holidays to be observed in Central Government offices during the year 2027"
    url: https://example.gov.in/holidays-2027.pdf
faq:
  - q: "Can relatives abroad join?"
    a: "Yes. Anyone with the link can join from any country, in their phone's browser."
  - q: "How long does a round take?"
    a: "With 10 to 20 players, about 10 minutes at 8 seconds a number."
---

Body in Markdown…
```

(The source above is a made-up example: always cite the real page you opened.)

- No comments after a value (`key: value # note` is refused). Values: write strings in `"double quotes"`; a `"` inside must be written `\"` (prefer curly quotes ’ “ ” in text).
  Lists of tags in `[a, b]`. Keys of a list item line up under the first key (two spaces, `- `, then 4 spaces).
- `title` (≤ 70), `description` (120–160), `date` (YYYY-MM-DD), optional `updated` (YYYY-MM-DD, ≥ date),
  `slug` (kebab-case, unique, ≤ 80, not `page`/`tag`/`rss`/`feed`), `tags` (1–4), `author: Letsplaytambola team`
  (exactly), optional `sources` (list of `title` + `url`), optional `faq` (list of `q` + `a`). No other keys.
- **Allowed tags** (`TAGS` in `src/features/articles/article.ts`): `festivals`, `kitty-party`, `hosting`, `rules`,
  `family`, `seniors`, `kids`, `history`, `tips`, `printable`, `game-ideas`. Do not invent tags; to add one, change
  `TAGS` in code (a person's decision, not the job's).

### Markdown that works

`## h2`, `### h3`, `#### h4`; paragraphs; `- ` lists; `1. ` numbered lists; `> ` quotes; `**bold**`, `*italic*`;
`[text](/internal-page)` and `[text](https://…)`; simple tables (`| a | b |` then `|---|---|`); `---` rule.
**No HTML** of any kind (`<br>`, `<b>`, `&nbsp;`, comments) — the test refuses it and the site would show it as text.
No images (none are supported yet). No nested lists.

## 13. Pre-publish checklist (all must be true)

1. Topic chosen by §4; not a duplicate; festival date verified for this year (§5).
2. Every factual claim checked against an opened, reputable `https://` source (or, if fetching is blocked, two
   independent search excerpts — see §6), listed in `sources`; nothing invented.
3. Every statement about the site checked in the code (§7).
4. Title ≤ 70, description 120–160, date = today in IST, slug = file name, tags from the list, author exact.
5. Intro 2–3 sentences; 4–7 H2 sections; "How to play it on Letsplaytambola"; 2–4 internal links; 900–1,600 words.
6. Voice and safety rules (§2, §11) — read it once aloud in your head as a 60-year-old reader would.
7. No HTML, no placeholders (`TODO`, `TBD`, `lorem`, `[insert …]`), no AI boilerplate.
8. All commands in §14 pass.

## 14. Commands (run from the repository root, in this order)

```bash
TZ=Asia/Kolkata date +%F            # today's date for the file name and `date`
npm ci                              # only if node_modules is missing or package-lock changed
npm test                            # includes the content test for every article
npx tsc --noEmit
npm run lint
npm run build                       # must finish; the new article must appear in the route list as /articles/<slug>
```

Then commit **only** the new (or updated) file under `content/articles/` with a message such as
`Article: <title>` and push to `main`. If any command fails, fix the article (never the tests or the rules) and run
them all again; if it still fails, do not push — publish nothing that day and report why.
