# PULSE: business analytics dashboard

An interactive dashboard for a fictional four-shop coffee chain, Fennimore Coffee. It shows how a pile of sales rows becomes a few clear decisions, and lets visitors do the same with their own spreadsheet.

Everything runs in the browser. There is no backend, and the coffee figures are generated demo data.

**Live demo:** https://georgemahari.github.io/Fennimore-Coffee/

![Overview page](docs/overview-light.webp)

| Landing page | Your own data |
|---|---|
| ![Landing page](docs/landing.webp) | ![Charts from an uploaded file](docs/your-data.webp) |

| Dark theme | Phone |
|---|---|
| ![Overview in the dark theme](docs/overview-dark.webp) | <img src="docs/phone.webp" alt="Overview on a phone" width="260"> |

## Features

- **Overview:** key figures with change on the period before, revenue over time with zoom, sales by shop, top products, busy hours and member retention.
- **Worth knowing:** plain-English findings from rules, each with the figures behind it and a link to the detail.
- **Filters in the address:** period, shops and categories. Copy the link and the other person sees the same view.
- **Drill-down:** click a shop or product, or use the table view with a keyboard.
- **Your own data:** drop in a CSV or XLSX file. PULSE finds the columns, asks when a date is ambiguous, builds charts and lists every row it skipped. The file never leaves the device.
- **Export:** filtered sales or cleaned data as CSV, any chart as PNG.
- **Light and dark themes,** collapsible sidebar, phone layout with bottom navigation.
- **Landing page** with a 3D revenue skyline built from the same data. Phones load it on first touch; weak devices and reduced motion get a still picture.

## Run it

Needs Node 22.

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run build` | Builds the site and writes one HTML file per page to `dist` |
| `npm run preview` | Serves the build |
| `npm test` | Tests for the data, insight rules, filters and file reader |
| `npm run qa:flow` | Uses the built site like a visitor, plus an accessibility scan |
| `npm run qa:shots` | Screenshots at 360, 768, 1280 and 1920 px in both themes |
| `npm run qa:lighthouse` | Lighthouse, mobile |

The QA commands use an installed Google Chrome. For other engines run `npx playwright install firefox webkit`, then set `BROWSER=firefox` or `BROWSER=webkit` before `npm run qa:flow`. Set `SITE` to a published address, ending in `/`, to check that instead of the local build.

## Rebrand it

1. Edit `src/content.ts`: names, colours for both themes, texts, shops, products, prices, promotions, currency and contact link. The demo data is generated from these, so every chart follows.
2. Replace `public/favicon.svg`.
3. Run `npm run render:stills`, `npm run build`, `npm run render:previews` and `npm run build` again to refresh the pictures.

To connect real data, replace `generate()` in `src/data/generate.ts` with a loader that returns the same `Dataset`. Charts, filters and findings stay as they are.

## Deploy

Every push to `main` runs the checks and publishes to GitHub Pages. Set **Settings > Pages > Source** to **GitHub Actions** once.

## Built with

React, TypeScript, Vite, Tailwind CSS, Motion, Apache ECharts, Three.js, Papa Parse, read-excel-file. More in [PLAN.md](PLAN.md), [DESIGN.md](DESIGN.md) and [QA.md](QA.md).
