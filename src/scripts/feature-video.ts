/** Plays the inline video while at least a quarter of it is on screen, unless the visitor paused it
 *  or asked their device for less motion. Nothing is downloaded before then.
 *  Clicking it opens the same video with sound in a dialog; the inline one waits meanwhile. */
export function initFeatureVideo(root: HTMLElement) {
  const video = root.querySelector('video')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-toggle]')!;
  const dialog = root.querySelector<HTMLDialogElement>('[data-lightbox]')!;
  const large = dialog.querySelector('video')!;
  let wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false;
  video.muted = true;

  function update() {
    // A browser may refuse to autoplay (for example in low power mode); the button then shows play.
    if (wanted && visible && !dialog.open) video.play().catch(() => {});
    else video.pause();
  }
  function showState() {
    toggle.toggleAttribute('data-paused', video.paused);
    toggle.setAttribute('aria-label', (video.paused ? toggle.dataset.play : toggle.dataset.pause)!);
  }
  video.addEventListener('play', showState);
  video.addEventListener('pause', showState);
  toggle.addEventListener('click', () => {
    wanted = video.paused;
    update();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.25;
    update();
  }, { threshold: [0, 0.25] }).observe(root);

  /* Dialog */
  const page = document.documentElement;
  let scroll = 0;
  root.querySelector('[data-open]')!.addEventListener('click', () => {
    scroll = scrollY;
    // The page behind must not scroll, nor shift when its scroll bar goes (on the right in Arabic too).
    page.style.paddingRight = `${innerWidth - page.clientWidth}px`;
    page.style.overflow = 'hidden';
    dialog.showModal();
    update();
    large.currentTime = 0;
    large.muted = false;
    large.volume = 1;
    large.play().catch(() => {});
  });
  function close() {
    if (!dialog.open) return;
    large.pause();
    dialog.close();
    page.style.overflow = page.style.paddingRight = '';
    scrollTo({ top: scroll, behavior: 'instant' });
    update();
  }
  dialog.querySelector('[data-close]')!.addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  // Both ends of the click must be outside, so dragging the volume slider off the video does not close it.
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => (pressedOutside = e.target === dialog));
  dialog.addEventListener('click', (e) => {
    if (pressedOutside && e.target === dialog) close();
  });
  // The browser can also close a dialog by itself.
  dialog.addEventListener('close', () => {
    large.pause();
    page.style.overflow = page.style.paddingRight = '';
    update();
  });
}
