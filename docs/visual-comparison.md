# Visual comparison

These pictures and figures were taken before the bilingual update (new header, tags, audience cards, testimonials, real articles and 96px section spacing on the contact pages). They have not been taken again, because those changes depart from Figma on request.

Captured in Chrome at 1440px against fresh Figma exports. Figma is on the left in the images in `comparison/`.

## Pages with an approved, current frame

| Page | Different pixels | Height, Figma → site | Image |
| --- | --- | --- | --- |
| Home (481:2842) | 2.25% | 9341 → 9342 | `home.webp` |
| Contact Us (495:2902) | 1.07% | 1943 → 1951 | `contact2.webp` |

Who We Are (481:3636) follows the colours and spacing of its current frame. Its section tops match within 2px at 1440px. Differences on purpose: the hero reaches 80px higher, behind the glass header; the four columns under Our Approach have 16px between heading and description (24px in the frame); the final CTA uses Background/Brand Soft, as on every page, and eyebrows keep the site's 12px caption size (16px in the frame).

Most of the Home difference is the hero, where the lens magnifies two times and Figma shows it at one time.

## Pages restyled to the updated Home

Their Figma frames still hold the older colours, sizes and spacing, so pixel difference is not a target. Content, order and layout were checked by eye.

| Page | Height, Figma → site | Image |
| --- | --- | --- |
| AI | 4157 → 3906 | `ai.webp` |
| Articles & News | 2751 → 2805 | `articles.webp` |
| Article | 1891 → 1916 | `article.webp` |
| Contact, earlier version | 2227 → 2235 | `contact1.webp` |
| Error | 1264 → 1311 | `error.webp` |


## Intended differences from Figma

- The AI page has 144px between sections (96px tablet, 64px phone).
- The menu has no Platform or Workflow link and has Contact Us.
- Text over images has a light veil (AI) for contrast. Who We Are uses Figma's overlay, and a darker one on phones only.
- NEWS tags use the darker accent, ARTICLES tags the brand purple. White on Background/Accent is 3.3:1; the darker accent passes AA.
- Testimonial arrows are white. In Figma they are purple on purple.
- The gradient on news cards is a little stronger, so the date stays readable.
- Form field borders use Input/Border, not the lighter Border/Default in the contact frame.
- The lens has a soft rim while it moves, so it can be seen over the plain background.

## Values without a Figma variable

- 16px radius on large media, news cards and the CTA band, as drawn on Home.
- 60px form fields, from the contact frame. The Input Height variable is 48px.
- The hero background and badge roles at the end of `semantic.css`.
