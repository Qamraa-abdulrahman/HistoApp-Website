# HistoApp website

Static multi-page site built with [Astro](https://astro.build) from the approved Figma frame `580:1485`. It ships plain HTML, CSS and a small amount of JavaScript.

## Run it

Needs Node 22.23.4 or later.

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # writes dist/
npm run preview    # serves dist/
npm run check      # type check
npm run test:e2e   # checks dist/ in Chrome (build first)
```

`test:e2e` uses the installed Chrome. Set `QA_BROWSER=msedge` to use Edge. Screenshots go to `qa-output/`.

## Pages

Each page exists in English and, under `/ar/`, in Arabic (right to left).

| English | Arabic | Figma node |
| --- | --- | --- |
| `/` | `/ar/` | 481:2842 |
| `/ai/` | `/ar/ai/` | 481:3390 |
| `/who-we-are/` | `/ar/who-we-are/` | 481:3636 |
| `/articles/` | `/ar/articles/` | 481:3777 |
| `/articles/<slug>/` (13 posts) | `/ar/articles/<slug>/` | 481:3885 |
| `/contact/` | `/ar/contact/` | 495:2902 |
| `/contact-alternative/` (earlier version, `noindex`, not linked) | `/ar/contact-alternative/` | 481:3954 |
| `404.html` | `/ar/404/` | 489:1302 |

The updated Home frame (481:2842) is the visual reference for every page.

## Where things are

- `src/i18n/en.ts` and `ar.ts`: all page text. The type check fails if a text is missing in Arabic.
- `src/content/posts/`: one JSON file per article or news item, with both languages. Home, the listing, the filters, the tags and the article pages all read these files. To add a post, add a file.
- `src/styles/`: design tokens. `primitives.css` → `semantic.css` → components. Also `typography.css`, `spacing.css`, `components.css`, `responsive.css`.
- `src/components/`: shared components; `home/`, `ai/` and `about/` hold page sections. `Tag.astro` is the only place that sets category colours.
- `src/scripts/`: header, testimonials, timeline, contact form and the Home hero lens.
- `src/config/site.ts`: routes, menu, social links, map link.
- `public/assets/`: the Key Features video. `histoapp-journey.mp4` is the original (116 MB, with sound). The page plays `histoapp-journey-web.mp4` (42 MB, same resolution, without the fade from black). After replacing the original, make a new web copy with `ffmpeg -i histoapp-journey.mp4 -ss 0.3667 -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart histoapp-journey-web.mp4`. Both files are copied into `dist/`; leave the original out of a public release, since GitHub rejects files over 100 MB.
- `docs/`: missing assets, visual comparison, responsive test report.

## Settings

Copy `.env.example` to `.env`.

- `PUBLIC_FORM_ENDPOINT`: receives the contact form as a JSON `POST`. Any 2xx answer counts as success. It must allow cross-origin requests from the site. While it is empty, the form validates and then says the request was not sent.
- `SITE_URL` and `BASE_PATH`: for deployment. For a GitHub Pages project site use `SITE_URL=https://<user>.github.io BASE_PATH=/<repo>`.

Nothing in this repository deploys the site.
