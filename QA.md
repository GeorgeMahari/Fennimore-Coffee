# QA results

Checked on 23 December 2026 on the production build, served locally under `/Fennimore-Coffee/`, the same path as on GitHub Pages. The published site was then checked at https://georgemahari.github.io/Fennimore-Coffee/.

## Summary

| Check | Result |
|---|---|
| TypeScript (strict) | Pass |
| ESLint, with accessibility rules | Pass |
| Unit tests | 59 of 59 |
| Chrome on Windows: journeys, accessibility, all 27 pages, 4 simulated Android devices | 75 of 75 |
| WebKit, Safari's engine: the same with 4 simulated iPhones and iPads | 75 of 75, three runs in a row |
| Firefox on Linux: the same without device simulation | 59 of 59 |
| Clean install and build on Linux with Node 22, as on GitHub, and Node 26 | Pass |
| Published site: Chrome and WebKit | 75 of 75 in each |
| Published site: Lighthouse mobile, landing, overview and your data | 100 in all four categories, median of 3 runs |
| Development server | No errors on the 5 pages opened |
| Screenshots: 6 page types, 320 to 1920 px, 2 themes | No sideways overflow, no console or page errors |

## Lighthouse, mobile, median of 3 runs

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Landing | 100 | 100 | 100 | 100 |
| Overview | 100 | 100 | 100 | 100 |
| Shop detail | 100 | 100 | 100 | 100 |
| Product detail | 100 | 100 | 100 | 100 |
| Your data | 100 | 100 | 100 | 100 |

A single extra run after the last small fixes gave 97 for the overview and 100 for the others.

Charts load when they come near the screen, and the 3D scene loads on the first touch on phones. These scores therefore describe the first screen, not a page that has been scrolled to the end.

## What the browser journeys cover

- Filters change the figures and the address; a copied link opens the same view; Clear resets it.
- Clicking a bar opens the shop. The table view leads to a product by keyboard. Focus moves to the new title.
- Zooming the revenue chart offers to apply the range to the whole dashboard.
- The exported CSV adds up to the revenue on screen. A chart downloads as PNG.
- Upload: a PDF is refused with a reason, ambiguous dates must be answered, an Excel file is recognised, markup and formulas in a file are made harmless, and no request leaves the page.
- Phone filter sheet and bottom navigation, saved theme and sidebar, one-day view, reduced motion.
- Blocked features: no web workers, no local storage, no WebGL, no JavaScript, and script files that fail to load.
- Slow connection: the prerendered page stays on screen while scripts load.
- axe on every page type and on the upload steps, in both themes.

## Found and fixed

- On slow connections the finished page briefly disappeared while its script loaded. The script is now loaded before React takes over.
- Without web workers the figures never updated. They are now computed on the page itself.
- After the file reader stopped once, a second upload waited forever. It now restarts.
- A script file that failed to load left an empty page. There is now a message with a reload button.
- The upload page was 21 px too wide on a 320 px phone.
- After opening the dashboard from the landing page, keyboard focus did not reach the new title.
- On computers without a graphics card the 3D scene slowed the page down. It now goes back to the still picture.
- A busy phone could miss the signal to load a chart.
- Shop and product pages scored 88 and 86 for performance, because their first chart loaded on the first phone screen. Findings now come before the chart there.
- ISO dates such as 2026-01-01 were accepted as numbers when reading a file.
- Incomplete weeks at the edges of uploaded data looked like a drop. Charts now show the average per day.
- The exported "By shop" picture had no legend.
- Two shop colours were too close where lines cross; ochre became plum.

## Known limits

- Phones and tablets were simulated. Real devices and Safari itself have not been checked.
- The Firefox build used for testing crashes on the Windows computer used here, before opening any page, so Firefox was tested on Linux.
- On phones and tablets the findings are shown above the revenue chart but follow it in keyboard order, except in browsers that support `reading-flow`.
- Only the first sheet of an Excel file is read. Old `.xls` files are refused with an explanation.
