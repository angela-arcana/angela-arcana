# Angela Arcana

Angela Arcana has two independent layouts for the same tarot and astrology site. Each includes the interactive deck, readings, events and service selector.

| Design | Edit this source | Local preview |
| --- | --- | --- |
| Satin Gold, the original with the eye emblem and decorative stars | `content/index.html` | `public/index.html` |
| Quiet Gold, the simplified layout with fewer labels and ornaments | `content/quiet-gold.html` | `public/quiet-gold/index.html` |

For changes to both layouts, update both HTML files. The wordmark finish in `content/satin.css`, deck images, portrait and client logos are shared. Each layout has its own markup, styles and interactions. The build generates both previews, so edits in `public/` will be overwritten.

## Local review

Use Node.js 22.14 or later. The build has no third-party package dependencies.

1. Run `npm test` to build the site and run the checks.
2. Open either local preview above. Append `#deck` to jump to the deck or `#booking` for the service selector.
3. Edit the relevant source and run `npm run build` to regenerate the previews.

The deck shuffles between visits. Its order can differ between devices.

## Hosting

Vercel serves only `public/`. Both static forms have inquiry delivery and storage disabled. Production requires `REVIEW_PATH`, a secret set in Vercel containing 48 lowercase hexadecimal characters. Satin Gold and Quiet Gold live under `/<value>/gold/` and `/<value>/quiet-gold/` respectively. Keep the value and full links out of Git. A build with a missing or invalid path or unexpected root files will stop. Use a clean build directory.

Anyone with the full production link can open the review. This is an unlisted URL, so it does not restrict access to the public GitHub source or images. Keep Vercel Authentication on for branch previews, which serve the site at the root without the production secret.

The reference Worker in `dist/server/index.js` expects a private `PREVIEW_PATH` value of 48 lowercase hexadecimal characters and a D1 binding called `DB` with the schema in `drizzle/`. The tests use an in-memory SQLite database. No live credentials or customer records are included. The Worker saves preview inquiries without sending email.

Pushing to `main` deploys both static pages on Vercel. Each ChatGPT Site has its own source and publishing workflow. A GitHub push does not update those Sites.

Before a public launch, decide where to store and deliver inquiries, enable the appropriate form endpoint and review the no-index settings.
