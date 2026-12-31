const AUTOPLAY_MS = 6000;
const SWIPE = 40; // px

/** Testimonial slides. Autoplay waits while the pointer or keyboard focus is on the carousel,
 *  while it is off screen or the tab is hidden, and after the visitor presses pause. */
export function initCarousel(root: HTMLElement) {
  const slides = [...root.querySelectorAll<HTMLElement>('[data-slide]')];
  const area = root.querySelector<HTMLElement>('[data-slides]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-toggle]')!;
  const forward = getComputedStyle(root).direction === 'rtl' ? -1 : 1;
  let current = 0;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let hovered = false;
  let focused = false;
  let visible = false;
  let timer = 0;

  function schedule() {
    clearTimeout(timer);
    if (playing && !hovered && !focused && visible && !document.hidden) timer = window.setTimeout(() => go(1), AUTOPLAY_MS);
  }

  function go(step: number) {
    const from = slides[current];
    current = (current + step + slides.length) % slides.length;
    const to = slides[current];
    // The new slide enters from the side the visitor is moving towards.
    to.style.setProperty('--from', String(step * forward));
    void to.offsetWidth;
    from.style.setProperty('--from', String(-step * forward));
    from.classList.remove('is-active');
    from.setAttribute('aria-hidden', 'true');
    to.classList.add('is-active');
    to.removeAttribute('aria-hidden');
    schedule();
  }

  function setPlaying(value: boolean) {
    playing = value;
    toggle.textContent = (playing ? toggle.dataset.pause : toggle.dataset.play)!;
    // Slides are announced only when the visitor is the one changing them.
    area.setAttribute('aria-live', playing ? 'off' : 'polite');
    schedule();
  }

  root.querySelectorAll<HTMLElement>('[data-dir]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.dir))));
  toggle.addEventListener('click', () => setPlaying(!playing));
  root.addEventListener('pointerenter', (e) => {
    hovered = e.pointerType === 'mouse';
    schedule();
  });
  root.addEventListener('pointerleave', () => {
    hovered = false;
    schedule();
  });
  root.addEventListener('focusin', (e) => {
    focused = (e.target as Element).matches(':focus-visible');
    schedule();
  });
  root.addEventListener('focusout', () => {
    focused = false;
    schedule();
  });

  let start: { x: number; y: number } | null = null;
  area.addEventListener('pointerdown', (e) => (start = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }));
  area.addEventListener('pointercancel', () => (start = null));
  area.addEventListener('pointerup', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(e.clientY - start.y)) go((dx < 0 ? 1 : -1) * forward);
    start = null;
  });

  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, { threshold: 0.3 }).observe(root);
  setPlaying(playing);
}
