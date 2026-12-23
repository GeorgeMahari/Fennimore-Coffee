# QA results

Checked on 23 December 2026 on the production build, served locally under `/Fennimore-Coffee/`, the same path as on GitHub Pages. The published site has not been tested yet.

## Summary

| Check | Result |
|---|---|
| TypeScript (strict) | Pass |
| ESLint, with accessibility rules | Pass |
| Unit tests | 59 of 59 |
| Browser journeys and accessibility scan | 43 of 43 |
| Screenshots: 6 page types, 4 widths, 2 themes | No sideways overflow, no console or page errors |

## Lighthouse, mobile, median of 3 runs

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Landing | 100 | 100 | 100 | 100 |
| Overview | 95 | 100 | 100 | 100 |
| Shop detail | 96 | 100 | 100 | 100 |
| Product detail | 96 | 100 | 100 | 100 |
| Your data | 97 | 100 | 100 | 100 |

Charts load when they come near the screen, and the 3D scene loads on the first touch on phones. These scores therefore describe the first screen, not a page that has been scrolled to the end.

## What the browser journeys cover

- Filters change the figures and the address; a copied link opens the same view; Clear resets it.
- Clicking a bar opens the shop. The table view leads to a product by keyboard. Focus moves to the new title.
- Zooming the revenue chart offers to apply the range to the whole dashboard.
- The exported CSV adds up to the revenue on screen. A chart downloads as PNG.
- Upload: a PDF is refused with a reason, ambiguous dates must be answered, an Excel file is recognised, markup and formulas in a file are made harmless, and no request leaves the page.
- Phone filter sheet and bottom navigation, saved theme and sidebar, one-day view, reduced motion.
- axe on every page type and on the upload steps, in both themes.

## Found and fixed

- Shop and product pages scored 88 and 86 for performance, because their first chart loaded on the first phone screen. Findings now come before the chart there.
- ISO dates such as 2026-01-01 were accepted as numbers when reading a file.
- Incomplete weeks at the edges of uploaded data looked like a drop. Charts now show the average per day.
- The exported "By shop" picture had no legend.
- Two shop colours were too close where lines cross; ochre became plum.

## Known limits

- Tested in Chrome only. Firefox, Safari and real phones have not been checked.
- On phones and tablets the findings are shown above the revenue chart but follow it in keyboard order.
- Only the first sheet of an Excel file is read. Old `.xls` files are refused with an explanation.
