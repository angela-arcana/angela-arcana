# Angela Arcana

Satin Gold is the review version of the Angela Arcana tarot and astrology site. It includes the interactive deck, readings, event information and service selector.

The published source lives in `content/`, `worker.js`, `drizzle/` and `validate.js`. The build creates two outputs. The full Worker in `dist/server/index.js` retains the Gold page, alternate designs, divider and orbit studies, and inquiry handling. The standalone Gold preview in `public/` cannot send or store inquiries.

## Local review

Use Node.js 22.14 or later. The build has no third-party package dependencies.

1. Run `npm test` to build the site and run the checks.
2. Open `public/index.html` to review the page. Append `#deck` to jump to the deck.
3. Edit `content/index.html` for copy, layout and interactions, or `content/satin.css` for the wordmark. Run `npm run build` to regenerate the preview.

The deck shuffles between visits. Its order can differ between devices.

## Hosting

The Vercel configuration serves only `public/`. Use a clean build directory. An optional `REVIEW_PATH` environment value of 48 lowercase hexadecimal characters places the demo under `/<value>/gold/`. Keep that value outside Git. Use Vercel deployment protection to control who can open a review.

The Worker expects a private `PREVIEW_PATH` value of 48 lowercase hexadecimal characters and a D1 binding called `DB` with the schema in `drizzle/`. Its Gold route is `/<value>/gold/`. The tests use an in-memory SQLite database. No live credentials or customer records are included. The Worker saves preview inquiries without sending email.

Before a public launch, decide where to store and deliver inquiries, enable the appropriate form endpoint and review the no-index settings.
