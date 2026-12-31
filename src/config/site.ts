export const site = {
  name: 'HistoApp',
  formEndpoint: import.meta.env.PUBLIC_FORM_ENDPOINT || '',
  mapUrl: 'https://maps.app.goo.gl/HeuuqL8EE8JfwUhu8',
};

/** English paths. Pass them through `href()` from useI18n to get the current language. */
export const routes = {
  home: '/',
  platform: '/#platform',
  workflow: '/#workflow',
  ai: '/ai/',
  articles: '/articles/',
  about: '/who-we-are/',
  contact: '/contact/',
};

export const mainNav = ['home', 'ai', 'articles', 'about', 'contact'] as const;

/** From https://histo-app.com/. */
export const socials = [
  { label: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/company/histoapp/' },
  { label: 'Facebook', icon: 'facebook', url: 'https://www.facebook.com/people/Histo/100079851637315/' },
  { label: 'X', icon: 'x', url: 'https://twitter.com/histoapp' },
];
