# PULSE design system: "the beat of the day"
- **Signature:** a strip of 24 thin bars showing one day's sales by hour. It is the logo, the landing motif and the loading state.
- **Look:** a clear, well-set report, with no coffee browns or cream and no glowing dark panels.
- **Light:** ground `#F2F6F3`, white panels, ink `#13261F`, action green `#0A6B4E`. **Dark:** its own deep green-black set, not an inversion.
- **Shops keep one colour everywhere:** `#0A8A63`, `#D9481C`, `#3B6FD1`, `#8E3A8C`; in the dark theme `#2FA57C`, `#E2663C`, `#5F8FE8`, `#B95CB4`. Both sets pass the colour-blindness and contrast checks for every pair, because the lines cross. (Plum replaced ochre, which was too close to the orange.)
- Heatmap and cohort use one green from light to dark. Up and down always have an arrow and a word, never colour alone.
- **Type:** Bricolage Grotesque for headlines and big numbers, Hanken Grotesk for everything else, with equal-width digits in tables. Self-hosted.
- **Spacing:** 4px base (4, 8, 12, 16, 24, 32, 48, 72). Corners 6px on controls, 10px on panels.
- **Motion:** charts move from old to new values in 400ms, KPIs count up once, and filters respond within 100ms. Reduced motion switches instantly.
- **3D, landing only:** 12 months × 4 shops as bars that carry one beat through the year every few seconds and tilt with the cursor, built from the real demo data. A matching still image covers phones at first load, weak devices and reduced motion.

## Charts
- One axis per chart. Lines 2px, bars at most 24px thick with a rounded data end, solid hairline gridlines.
- Text uses text colours, never series colours. A coloured mark next to the text carries identity.
- Every chart has a table view, which is also the keyboard route to the detail pages.
- When filters change, the old chart stays in place and moves to the new values. Skeletons appear only on first load.

## Voice
Plain English for a business owner. Findings start with what to know, then the evidence. Estimates and demo figures are labelled. No exclamation marks.
