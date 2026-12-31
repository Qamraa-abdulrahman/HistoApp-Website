/** Mobile menu, glass at the top of the page and solid once scrolled, and the language link. */
export function initHeader(header: HTMLElement) {
  const toggle = header.querySelector<HTMLButtonElement>('[data-menu-toggle]')!;
  const menu = header.querySelector<HTMLElement>('[data-menu]')!;
  const language = header.querySelector<HTMLAnchorElement>('[data-language]')!;

  /* Menu */
  const isOpen = () => menu.classList.contains('is-open');
  function setOpen(open: boolean) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
  }
  toggle.addEventListener('click', () => setOpen(!isOpen()));
  menu.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) setOpen(false);
  });
  document.addEventListener('click', (e) => {
    if (!header.contains(e.target as Node)) setOpen(false);
  });
  header.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !header.contains(e.relatedTarget as Node)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });
  matchMedia('(min-width: 1024px)').addEventListener('change', () => setOpen(false));

  /* Glass at the top, solid once scrolled */
  const onScroll = () => header.toggleAttribute('data-scrolled', scrollY > 0);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* On Home, switching language keeps the section in view */
  const sections = document.querySelectorAll('#platform, #workflow');
  const address = language.getAttribute('href')!;
  const inView = new Set<Element>();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
    const [active] = inView;
    language.href = address + (active ? `#${active.id}` : '');
  }, { rootMargin: '-45% 0px -50%' });
  sections.forEach((s) => observer.observe(s));
}
