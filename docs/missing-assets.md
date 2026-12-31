# Missing assets and open points

## Assets

| Item | Now | Needed |
| --- | --- | --- |
| Logo | Figma holds a 160×64 bitmap, so it looks soft on high-density screens. | `histoapp-logo.svg` |
| Testimonial photos | None are published on histo-app.com. | Optional |
| Featured image of "The Main 7 Types of Chemotherapy" | The official file is not accessible. The first picture inside the article is used. | The featured image |
| Arabic article banners | The official banners have English titles drawn into the picture. Cards crop the title out; article pages show the banner whole. | Arabic versions |

## Integrations

| Item | Now |
| --- | --- |
| Contact form | No backend. Set `PUBLIC_FORM_ENDPOINT`. Until then the form says the request was not sent. |

## Imported content

13 posts from histo-app.com: 9 articles and 4 news items. Two testimonials.

- Left out: three articles that repeat another published post (WordPress ids 419, 420 and 608).
- Kept, but check: two pairs of news items have the same body text under different titles on the official site (ids 398 and 372, 399 and 271).
- Authors: the official site gives none for articles and only an admin account for news, so none are shown.
- The two testimonials have identical wording on the official site.

## Text to confirm

- The official site has no Arabic. All Arabic is a new translation and needs a native medical review.
- Arabic spelling of the two doctors' names: د. محمد جمال and د. محمد عشرة.
- City options are a provisional list; Figma has the field but no options.
- Phone: Figma says +966 9200 02157; histo-app.com says +966 11 494 0636. Figma's number is used.
- Opening hours: the approved contact frame lists Sun - Thu only. The earlier one adds "Fri & Sat: Closed".
- English spelling kept as designed: "Veiw All", "OOOPS !", the lower-case footer title "company".
- Form errors and status messages are new copy.
