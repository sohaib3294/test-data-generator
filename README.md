# Test Data Generator

Generate **reproducible** fake user data for manual and automated QA testing — plus a ready-made edge-case checklist for form testing. Built by [Sohaib bin Naseer](https://github.com/sohaib3294), SQA trainee & MERN developer.

## Why seeded data?

Random test data has a hidden cost: when a bug appears, you cannot recreate the exact data that triggered it. This tool uses a **seeded PRNG (mulberry32)**, so the same seed always produces the exact same dataset — on any machine, in any browser. Note the seed in your bug report and anyone can regenerate your data.

## Features

- **1–500 rows** of realistic Pakistani test users: full name, username, email, PK mobile number (`03xx-xxxxxxx`), city, age, date of birth, company, job title, monthly salary (PKR)
- **Pick your fields** — generate only the columns your test needs
- **Guaranteed-unique emails and usernames** within a dataset (duplicate emails are the first thing that breaks signup-flow testing)
- **Seed control** — fixed seed for reproducibility, or one-click random seed
- **Export** — copy or download as CSV (RFC 4180 escaping) or JSON, ready for Postman, Playwright fixtures, or a database seed script
- **Edge-case checklist** — 18 classic bug-hunting inputs (empty/whitespace, 300-char text, SQL injection and XSS attempts, emoji, Urdu text, negative/zero/huge numbers, invalid emails, out-of-range dates…), each labelled with the bug it hunts and a one-click copy button
- **Safe rendering** — all values render via `textContent`, so payloads like `<script>alert(1)</script>` display as text, never execute
- Clear validation errors (row count, seed, at-least-one-field) instead of silent failure

## Tech stack

- Vanilla **HTML5, CSS3, JavaScript** — no frameworks, no build step, no dependencies
- Pure logic separated into `logic.js` (UMD pattern) so it runs in both the browser and Node
- Unit tests with Node's built-in test runner

## How to run

```bash
git clone https://github.com/sohaib3294/test-data-generator.git
cd test-data-generator
# open index.html in any browser — that's it
```

Run the tests (Node 18+):

```bash
node --test logic.test.js
```

## Project structure

| File | Purpose |
|---|---|
| `index.html` | Page structure and accessible landmarks |
| `style.css` | Editorial monochrome styling, responsive tables |
| `logic.js` | Pure logic: seeded RNG, record generation, edge cases, CSV/JSON export |
| `script.js` | DOM wiring only — reads inputs, renders with `textContent` |
| `logic.test.js` | 10 Node unit tests |

## Concepts learned / QA thinking applied

- **Seeded randomness (mulberry32 PRNG)** — determinism makes bugs reproducible, the same principle behind fixed seeds in Playwright/Jest test data
- **Uniqueness guarantees** — collision handling with suffixes, verified at the 500-row maximum in tests
- **Boundary value thinking** — the edge-case list is boundary/negative testing applied to everyday form fields
- **CSV escaping (RFC 4180)** — commas, quotes and newlines inside cells must not corrupt the file
- **Separation of logic and UI** — testable pure functions, thin DOM layer
- **XSS-safe rendering** — never interpolate untrusted strings into `innerHTML`

## Possible next steps

- Address / CNIC-format fields with checksum-safe dummy values
- SQL `INSERT` statement export for direct database seeding
- Saved presets (e.g. "signup flow", "checkout flow")
