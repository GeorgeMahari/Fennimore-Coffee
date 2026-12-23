# PULSE: plan


## Goal
- **Audience:** Upwork clients, mostly business owners, who judge it in 10 seconds.
- **They should think:** "this person can turn my messy spreadsheet into decisions."
- **Main action:** open the dashboard. **Selling point:** drop in your own file and get charts.
- **Out of scope:** backend, accounts, real AI, saved dashboards, invented testimonials.

## Screens
- **Landing (`/`):** one promise, the 3D bars, three short proofs (see, ask, bring your own file), then "Open dashboard".
- **Overview (`/app/`):** filters, 4 KPI cards, insights, revenue over time with zoom, sales by location, top products, busy-hours heatmap, retention cohort.
- **Location detail** and **product detail:** opened by clicking a bar or row; breadcrumb back, filters kept.
- **Your data (`/app/your-data/`):** drop file → check the detected columns → charts.
- **Phone:** the sidebar becomes a bottom bar, filters open in a sheet, and the heatmap turns to show hours downwards.

## Data
- A seeded generator in `src/data` creates orders for 4 shops, about 18 products in 5 categories, and loyalty customers. It covers a fixed 12 months (Dec 2025 to Nov 2026), so shared links always show the same numbers.
- It includes seasons, weekends, commuter and student patterns, 3 promotions and one shop in slow decline, so there is something to find.
- It runs in a Web Worker. KPIs, charts and insights all use the same query functions, so totals always agree.
- **Comparison:** the default view is the last 90 days against the 90 before. If a range has no earlier data, the card says so instead of showing a made-up %.
- **Cohorts:** location and category filters apply; visits after the end of the date range are not counted. (Changed from the first draft: showing only the joining months inside a 90-day range left three rows, too few to read a trend.)
- **Insights:** 6 to 8 rules, with the 3 or 4 strongest shown, each with its evidence and a link to the filtered view. Your staffing example needs staff data, so I will generate staff hours and say "orders per barista-hour". We have no wait times, so I won't claim any.

## Upload
- Reads CSV and XLSX in the browser. The page says "Your file stays on this device. Nothing is uploaded."
- Detects delimiters, date formats, currency symbols and decimal commas. If 03/04 is ambiguous, it asks.
- Shows a cleaning report: rows read, rows skipped and why.
- **"Try a messy sample file" button,** so a client without a file at hand still sees the best feature.
- Uploaded data is lost on refresh and can't be shared by link; the page says so. Old `.xls` files get a clear message. Size limit: 10 MB.

## Technical choices
- **ECharts, not Recharts:** zoom, heatmap and PNG export are built in, and it handles more points. It is heavier, so I import only the parts used and load it after the page shell.
- **Real URLs, prerendered:** every location and product page is its own HTML file, so shared links work on GitHub Pages. Filters live in the query string.
- **3D:** plain Three.js without React Three Fiber. The live scene and the script that renders the still share one model, and the download is smaller.
- **XLSX:** a small read-only parser, loaded only when a file is dropped. I avoid the `xlsx` npm package because it is outdated and has known security issues.
- `src/content.ts` holds brand, colours, texts, shop and product names, currency and contact.

## Build order, one or more commits each
1. Project setup, design tokens, `content.ts`, deploy workflow
2. Generator, queries and insight rules, with tests
3. App shell: sidebar, themes, filters in the URL
4. KPIs, then each chart, with skeleton and empty states
5. Insights, then location and product pages
6. Upload, with tests on deliberately messy files
7. CSV and PNG export, toasts
8. Landing page and 3D
9. SEO files, README with screenshots, and QA: typecheck, lint, tests, build, screenshots at 360, 768, 1280 and 1920 in both themes, accessibility scan, Lighthouse on landing and overview, results in `QA.md`

## Risks
- **Lighthouse on the overview:** charts are heavy on a mobile test. Plan: prerendered KPIs, and charts below the fold load as you scroll. If it still misses 90, `QA.md` will say so.
- **Generator speed on phones:** I measure it in step 2; if it is slow, I ship a precomputed data file.
- **Messy files in the wild:** auto-detection will sometimes guess wrong, so the column mapping can always be edited.
