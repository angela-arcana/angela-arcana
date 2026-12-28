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

Vercel serves only `public/`. Production requires `REVIEW_PATH`, a secret set in Vercel containing 48 lowercase hexadecimal characters. The page and its images live under `/<value>/gold/`. Keep the value and full link out of Git. A build with a missing or invalid path or unexpected root files will stop. Use a clean build directory.

Anyone with the full production link can open the review. This is an unlisted URL, so it does not restrict access to the public GitHub source or images. Keep Vercel Authentication on for branch previews, which serve the site at the root without the production secret.

The Worker expects a private `PREVIEW_PATH` value of 48 lowercase hexadecimal characters and a D1 binding called `DB` with the schema in `drizzle/`. Its Gold route is `/<value>/gold/`. The tests use an in-memory SQLite database. No live credentials or customer records are included. The Worker saves preview inquiries without sending email.

Before a public launch, decide where to store and deliver inquiries, enable the appropriate form endpoint and review the no-index settings.
