/** Single source for articles and news: one JSON file per post in src/content/posts.
 *  Home, the listing, its filters, the tags and the detail pages all read from here. */
import type { ImageMetadata } from 'astro';
import { formatDate, useI18n, type Lang } from '../i18n';

export type PostType = 'article' | 'news';
type Localized = Record<Lang, string>;

export type Block =
  | ({ t: 'p' | 'h2' | 'h3' } & Localized)
  /** `\n` inside an item starts a sub-item. Links are written [text](address). */
  | { t: 'ul' | 'ol' | 'more'; items: Localized[] }
  | { t: 'img'; src: string };

interface PostFile {
  title: Localized;
  type: PostType;
  date: string;
  /** Null when the official site names no author. */
  author: string | null;
  sourceUrl: string;
  image: string;
  imageAlt: Localized;
  /** The official banners have a title printed on their left side. This is the share of the
   *  width it takes up, so cards can show the picture without cutting through the words. */
  artStart?: number;
  blocks: Block[];
}

const files = import.meta.glob<PostFile>('../content/posts/*.json', { eager: true, import: 'default' });
const images = import.meta.glob<ImageMetadata>(['../assets/articles/*', '../assets/images/blog-*'], { eager: true, import: 'default' });
export const image = (name: string) => {
  const found = images[`../assets/articles/${name}`] ?? images[`../assets/images/${name}`];
  if (!found) throw new Error(`Missing article image "${name}"`);
  return found;
};

const all = Object.entries(files)
  .map(([path, post]) => ({ ...post, slug: path.match(/([^/]+)\.json$/)![1] }))
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

const text = (blocks: Block[], lang: Lang) =>
  blocks.flatMap((b) => ('items' in b ? b.items.map((i) => i[lang]) : b.t === 'img' ? [] : [b[lang]])).join(' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replaceAll('**', '');

/** Posts in one language, latest first. */
export function getPosts(astro: { url: URL }) {
  const { lang, t, href } = useI18n(astro);
  return all.map((post) => ({
    ...post,
    title: post.title[lang],
    image: image(post.image),
    imageAlt: post.imageAlt[lang],
    displayDate: formatDate(post.date, lang),
    readTime: t.articles.readTime(Math.max(1, Math.ceil(text(post.blocks, lang).split(/\s+/).length / 200))),
    excerpt: text(post.blocks.slice(0, 1), lang),
    link: href(`/articles/${post.slug}/`),
  }));
}
export type Post = ReturnType<typeof getPosts>[number];

/** Home shows the two latest articles and the latest news item, in date order. */
export const homePosts = (posts: Post[]) => {
  const pick = [...posts.filter((p) => p.type === 'article').slice(0, 2), ...posts.filter((p) => p.type === 'news').slice(0, 1)];
  return posts.filter((p) => pick.includes(p));
};
export const slugs = all.map((p) => p.slug);
