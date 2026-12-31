import { ar } from './ar';
import { en } from './en';

export type Lang = 'en' | 'ar';
const dictionaries = { en, ar };
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Adds the configured base path and, for Arabic, the /ar prefix. `path` is always the English path. */
export const localPath = (lang: Lang, path: string) => `${base}${lang === 'ar' ? '/ar' : ''}${path}`;

/** getStaticPaths entries for src/pages/[...lang]: English at the root, Arabic under /ar. */
export const languagePaths = () => [{ params: { lang: undefined } }, { params: { lang: 'ar' } }];

/** Reads the language from the page address, so components need no language prop. */
export function useI18n(astro: { url: URL }) {
  const path = astro.url.pathname.slice(base.length);
  const lang: Lang = path === '/ar' || path.startsWith('/ar/') ? 'ar' : 'en';
  const page = (lang === 'ar' ? path.slice(3) : path) || '/';
  const other: Lang = lang === 'ar' ? 'en' : 'ar';
  return {
    lang,
    dir: lang === 'ar' ? ('rtl' as const) : ('ltr' as const),
    t: dictionaries[lang],
    /** Address of the current page without base and language, for example /ai/. */
    page,
    href: (to: string) => localPath(lang, to),
    other,
    /** The same page in the other language. The English error page is a file, not a folder. */
    alternate: page.startsWith('/404') ? localPath(other, other === 'ar' ? '/404/' : '/404.html') : localPath(other, page),
  };
}

const dates = {
  en: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
  ar: new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
};
export const formatDate = (iso: string, lang: Lang) => dates[lang].format(new Date(iso));
