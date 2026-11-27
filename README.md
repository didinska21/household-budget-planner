# Household Budget Planner

**RUMAH TANGGA — Household Budget Planner** is an original, entirely local household money planner. Its evergreen, warm paper, and amber design brings the everyday details and the bigger picture into the same space.

[![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Live ranking](https://make.fun/badge/best-household-budget-site-20261126-1457/didinska21/household-budget-planner/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Live reward](https://make.fun/badge/best-household-budget-site-20261126-1457/didinska21/household-budget-planner/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

## Run locally

Use Node.js 22.18 or newer. There are no packages to install and no build step.

```sh
node serve.ts
```

Open **http://localhost:8080**. To choose another port, run `node serve.ts --port 8081`. The site can also be opened directly from `app/index.html`; its scripts are ordinary local deferred scripts.

## Explore the household

The clearly labelled **Example household — the Alvarez family** has separate, fixed USD records for September, October, and November 2026. All five routes are available in the header:

| Route | What you can do |
| --- | --- |
| `#/` | Read income, spending, savings, and available money; explore the SVG donut, three-month chart, budget pulse, and goal previews. Select a month using the chart or month controls. |
| `#/budget` | Edit both take-home incomes, the eight category budgets, and the planned savings allocation. Try a live 50/30/20 calculator with adjustable percentages. |
| `#/expenses` | Filter by category or needs/wants, search, sort, add, edit, and delete real example records. Export the current filtered view as a CSV. |
| `#/goals` | Track accumulated savings, edit goals, create a goal, and add monthly contributions from the money still available. |
| `#/guides` | Read five original practical guides, filter by topic, and experiment with the rule calculator. |

Changes stay in memory across routes and reset on refresh. This deliberately keeps the starting example and screenshots reproducible. Income minus expenses minus actual goal contributions equals available money. Budgeted savings are a plan, separate from recorded contributions. Goal balances include their starting amount before September plus contributions up to the selected month. Daily averages use the full calendar month.

The static app makes no API, font, image, analytics, or other remote requests. All icons and charts are inline SVG; typography uses installed system fonts. The live badges above belong only to this README.

## Files and responsibilities

- `app/index.html` — document, header navigation, and application shell.
- `app/style.css` — responsive design and accessible control styling.
- `app/data.js` — fixed household data, financial calculations, and in-memory mutations.
- `app/charts.js` — original SVG charts, progress visuals, and icons.
- `app/views.js` — five view templates and editor markup.
- `app/app.js` — routing, lifecycle, and interaction handling.
- `app/guides.js` — original guide text and catalogue.
- `serve.ts` — Node standard-library static server with path containment checks.
- `shots.mjs` — dependency-free Chrome DevTools Protocol screenshots and interaction verification.
- `main.ts` — hand-in entry point that copies `app/` and `screenshots/` beside itself into `MAKEFUN_OUTPUT_DIR` (default `/output`) and generates a dossier using the provided vendor helper.

## Reproduce the screenshots

```sh
node shots.mjs
```

The script starts `serve.ts` on port 8123, launches the supplied Chrome binary (with the specified fallback), and uses Node’s built-in WebSocket to drive CDP. It checks the working features before taking the captures, using a fresh temporary Chrome profile. Each image comes directly from `Page.captureScreenshot` as JPEG quality 80; there is no image processing. It reports byte sizes and SHA-256 hashes, enforces the 256 KiB limit, and shuts down its server and browser.

After a first capture, `node shots.mjs --assert-stable` repeats the checks and requires all four images to match the existing captures byte for byte. The browser checks also cover layouts from 320 to 1024 pixels and opening the app directly from its HTML file.

| Screenshot | Viewport | Route |
| --- | --- | --- |
| `1-cover-dashboard.jpg` | 1280 × 800 | `#/` |
| `2-expenses.jpg` | 1280 × 800 | `#/expenses` |
| `3-goals.jpg` | 1280 × 800 | `#/goals` |
| `4-phone.jpg` | 390 × 844, mobile | `#/` |

The hand-in entry point is provided for the standard static-site workflow. Development verification consists of the local server, browser interaction checks, and screenshots.

## What the judge sees

- `1-cover-dashboard.jpg` — dashboard, 1280x800: household income, expenses, savings, available money, the spending donut, the monthly trend chart, and the budget summary together.
- `2-expenses.jpg` — expenses, 1280x800: the category breakdown and spending ledger with filters, search, sorting, and expense edit and delete controls.
- `3-goals.jpg` — goals, 1280x800: the combined savings balance and three goal cards with progress rings, saved amounts, targets, and contribution buttons.
- `4-phone.jpg` — phone dashboard, 390x844: compact header navigation, month controls, stacked KPI cards, the spending donut, and the start of the trend chart.

## License

MIT. See [LICENSE](LICENSE).
