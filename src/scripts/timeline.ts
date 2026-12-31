const AUTOPLAY_MS = 4000;

/** Drives the workflow timeline. Autoplay advances every 4s and pauses while the
 *  section is off screen, the tab is hidden, or the visitor has pressed pause. */
export function initTimeline(root: HTMLElement) {
  const stages = [...root.querySelectorAll<HTMLButtonElement>('[data-stage]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const details = root.querySelector<HTMLElement>('[data-details]')!;
  const count = root.querySelector<HTMLElement>('[data-count]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-toggle]')!;
  const total = stages.length;
  const pad = (n: number) => String(n).padStart(2, '0');

  let current = 0;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false;
  let timer = 0;

  function schedule() {
    clearTimeout(timer);
    if (playing && visible && !document.hidden) {
      timer = window.setTimeout(() => show(current + 1), AUTOPLAY_MS);
    }
  }

  function show(next: number) {
    current = (next + total) % total;
    root.style.setProperty('--step', String(current));
    stages.forEach((stage, i) => {
      stage.dataset.state = i < current ? 'completed' : i === current ? 'active' : 'upcoming';
      if (i === current) stage.setAttribute('aria-current', 'step');
      else stage.removeAttribute('aria-current');
    });
    panels.forEach((panel, i) => {
      panel.classList.toggle('is-active', i === current);
      if (i === current) panel.removeAttribute('aria-hidden');
      else panel.setAttribute('aria-hidden', 'true');
    });
    count.textContent = `${pad(current + 1)} / ${pad(total)}`;
    schedule();
  }

  function setPlaying(value: boolean) {
    playing = value;
    toggle.toggleAttribute('data-paused', !playing);
    toggle.setAttribute('aria-label', (playing ? toggle.dataset.pause : toggle.dataset.play)!);
    // Announce step changes only when the visitor is the one making them.
    details.setAttribute('aria-live', playing ? 'off' : 'polite');
    schedule();
  }

  stages.forEach((stage, i) => stage.addEventListener('click', () => show(i)));
  root.querySelector('[data-prev]')!.addEventListener('click', () => show(current - 1));
  root.querySelector('[data-next]')!.addEventListener('click', () => show(current + 1));
  toggle.addEventListener('click', () => setPlaying(!playing));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    },
    { threshold: 0.3 },
  ).observe(root);

  setPlaying(playing);
}
