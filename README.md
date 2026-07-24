# Time Tellers Podcast Website

Eleventy + Netlify. Pulls the Podbean RSS feed (`feed.podbean.com/timetellers/feed.xml`)
at build time to generate the full episode archive automatically — no manual
data entry per episode.

## Stack
- **Eleventy 3.x** — static site generator
- **Nunjucks** — templating
- **rss-parser** — RSS/iTunes-namespace feed parsing
- **Netlify Forms** — contact form (no backend needed)
- **Netlify Functions** — a scheduled function that triggers a rebuild daily

## How episodes get on the site
`src/_data/episodes.js` fetches and parses the RSS feed every time the site
builds. Each `<item>` becomes an episode with its own page at
`/episodes/{slug}/`, where the slug is generated from the title using the
same hard-slugify rules as the PACA site (strips apostrophes, HTML entities,
`#`, `?`, and other punctuation so Netlify never chokes on an output path).

Because this happens at *build* time, episodes only appear after a build
runs. To make that automatic:

## One-time setup on Netlify

1. **Connect the repo.** Push this to GitHub, then "Add new site" in Netlify
   and point it at the repo. Build command `npm run build`, publish
   directory `public` (already set in `netlify.toml`).

2. **Set up auto-rebuilds so new episodes show up on their own:**
   - Site settings → Build & deploy → Build hooks → **Add build hook**
     - Name it "Rebuild episodes", branch = your main branch, Save
     - Copy the generated URL
   - Site settings → Environment variables → add `BUILD_HOOK_URL` with that
     URL as the value
   - That's it. `netlify/functions/rebuild-episodes.mjs` runs once a day
     (9am UTC) and pings that hook, triggering a fresh build that re-fetches
     the feed. Adjust the cron schedule in that file if you want it to run
     more or less often.
   - If you'd rather trigger it manually after publishing an episode instead
     of waiting for the daily run, you can also just click "Trigger deploy"
     in the Netlify dashboard, or hit the build hook URL directly (e.g. from
     a Podbean webhook, if they ever add one — they don't as of writing).

3. **Contact form:** Netlify Forms auto-detects the `<form data-netlify="true">`
   in `src/contact.njk` on first deploy. No extra setup — submissions show
   up under Forms in the Netlify dashboard. Consider adding email
   notifications there (Forms → your form → Settings & notifications).

## Editing content

- **Site-wide info, socials, platform links, support/tip-jar link:**
  `src/_data/site.json`. The Support link in the nav/footer only appears
  once `support.url` is filled in — leave it blank until you set up a tip
  jar and it stays hidden automatically.
- **Host bios:** `src/_data/hosts.json`
- **Brand colors/fonts:** CSS variables at the top of `src/css/style.css`
- **RSS feed URL:** `src/_data/site.json` (`rssFeed`) — this is informational;
  the actual fetch URL used at build time is set via the
  `TIMETELLERS_RSS_URL` env var if you ever need to override it, otherwise
  it falls back to the same URL hardcoded in `src/_data/episodes.js`.

## Local development

```
npm install
npm run start     # local dev server with live reload
npm run build     # production build to ./public
```

If you're developing somewhere without network access to Podbean, you can
point at a local feed file instead:

```
TIMETELLERS_LOCAL_FEED_PATH=./my-test-feed.xml npm run build
```

## Not yet wired up
- Spotify link (`site.platforms.spotify` in `site.json`) — add once you
  have the show's Spotify URL
- TikTok / YouTube / X links (`site.social` in `site.json`)
- Tip jar / merch (`site.support.url` in `site.json`)
- Real logo/favicon — currently using a clock emoji as a placeholder
  favicon and text wordmark in the header
