# Responsive test report

`npm run test:e2e` opens all 40 pages (20 English, 20 Arabic) at each width in Chrome. Last result: 186 of 186 checks passed.

| Width | Horizontal scroll | Clipped or off-screen text | Header overlap | Small touch targets |
| --- | --- | --- | --- | --- |
| 1920, 1440, 1280, 1024 | none | none | none | not applicable |
| 768, 430, 390, 375, 320 | none | none | not applicable | none under 38px |

## How the layout adapts

- Below 1200px: columns become fluid; four-column rows become two.
- Below 1024px: a menu button replaces the navigation; two-column sections stack; the Home hero image moves under the text; news cards become a swipeable row; audience cards go two per row.
- Below 768px: Figma mobile text styles apply; audience cards stack; the timeline keeps six numbered stages in one line, and the card below shows the current name and text.
- Below 1024px the Home lens keeps its Figma position on the image. A sideways drag moves it; a vertical swipe scrolls the page.
- Arabic mirrors all of this. Logos, photos, phone numbers and email addresses are not mirrored.

## Interactions tested in both languages

Header (glass at the top, solid once scrolled, always visible, layout shift, mobile menu, active item), language switch on every page, timeline, contact forms (empty, invalid, no endpoint, server error, success), tags, filters, View More, every post page, testimonials (6s change, hover, focus, keyboard-only pause control, previous, next, swipe), Home section order, final CTA colour, news card alignment with short and long titles, AI section gaps, Who We Are colours, spacing and column alignment, audience card and AI section alignment, untranslated text, type scale, fonts, AA contrast on plain backgrounds, button height, contact links, broken links, missing images, console errors.

Hero lens: full set in English, position and tracking in Arabic. Key Features video dialog: size, centring, sound, controls, X, outside click, Escape, scroll position, focus, no page shift. Key Features video: autoplay on entry, muted, loop, pause on exit, button, inline, crop without distortion, reduced motion.

Not tested: Safari, Firefox, physical phones, and screen readers.

## Contrast of text over images

Glass header at the top of a page: links are at least 4.6:1 on every page, language link included. The lowest values are on Who We Are, over the dark photo. The menu icon is at least 3.9:1. The purple half of the logo is faint there.

Lowest 5% of pixels behind the letters (AA asks 3:1 for large text and 4.5:1 for the description).

- Home hero, after the glow around the text was removed on request. Phone: at least 7.2:1. Desktop, 1024-1440px: heading 4.2:1; the end of the first description line, over the pink edge, 2.2:1 in English and 2.5:1 in Arabic, which is below AA. With the lens under the text it drops to about 1.2:1.
- Measured before the bilingual update, English only: AI hero 5.8:1, news cards 5.2:1.
- Who We Are hero, with the 20% overlay from Figma frame 481:3636: 2.7:1 for the heading and 2.8:1 for the description at 1024-1440px, both below AA. Phones keep the darker overlay and reach 7.4:1.
- Who We Are eyebrows use the exact Figma purple (#9b59b6), about 4.2:1 on white, just below AA. The automated contrast check skips them.
