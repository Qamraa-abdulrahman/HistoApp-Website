/** Magnifying lens over the Home hero image.
 *
 *  `focus` is the point being looked at, in hero pixels. The lens centre follows it but is
 *  held inside the hero. Every image point u is drawn at focus + zoom * (u - focus), so the
 *  detail under the pointer is the same detail as in the blurred image behind it. */
const FOLLOW = 0.16; // share of the remaining distance covered per 60 Hz frame
const RETURN = 0.07;
const TOUCH_HOLD = 900; // ms the lens stays after a finger lifts

export function initLens(hero: HTMLElement) {
  const art = hero.querySelector<HTMLElement>('[data-lens-art]')!;
  const lens = hero.querySelector<HTMLElement>('[data-lens]')!;
  const image = hero.querySelector<HTMLElement>('[data-lens-image]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let box = { w: 0, h: 0, artX: 0, artY: 0, lensW: 0, lensH: 0, restX: 0, restY: 0, zoom: 2 };
  let focus = { x: 0, y: 0 };
  let target: { x: number; y: number } | null = null;
  let frame = 0;
  let last = 0;
  let timer = 0;

  const clamp = (v: number, half: number, size: number) => Math.min(Math.max(v, half), Math.max(half, size - half));

  function measure() {
    // offset* values ignore the transform the lens currently has.
    box = {
      w: hero.clientWidth,
      h: hero.clientHeight,
      artX: art.offsetLeft,
      artY: art.offsetTop,
      lensW: lens.offsetWidth,
      lensH: lens.offsetHeight,
      restX: art.offsetLeft + lens.offsetLeft + lens.offsetWidth / 2,
      restY: art.offsetTop + lens.offsetTop + lens.offsetHeight / 2,
      zoom: Number(getComputedStyle(hero).getPropertyValue('--zoom')) || 2,
    };
  }

  function draw() {
    const x = clamp(focus.x, box.lensW / 2, box.w);
    const y = clamp(focus.y, box.lensH / 2, box.h);
    lens.style.transform = `translate3d(${x - box.restX}px, ${y - box.restY}px, 0)`;
    const imageX = focus.x + box.zoom * (box.artX - focus.x) - (x - box.lensW / 2);
    const imageY = focus.y + box.zoom * (box.artY - focus.y) - (y - box.lensH / 2);
    image.style.transform = `translate3d(${imageX}px, ${imageY}px, 0)`;
  }

  /** Back to the stylesheet's resting state. */
  function rest() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = 0;
    target = null;
    delete lens.dataset.moving;
    lens.style.transform = image.style.transform = '';
    measure();
    focus = { x: box.restX, y: box.restY };
  }

  function step(now: number) {
    const goal = target ?? { x: box.restX, y: box.restY };
    const frames = Math.min((now - last) / (1000 / 60), 4);
    last = now;
    const share = 1 - (1 - (target ? FOLLOW : RETURN)) ** frames;
    focus.x += (goal.x - focus.x) * share;
    focus.y += (goal.y - focus.y) * share;
    if (Math.hypot(goal.x - focus.x, goal.y - focus.y) > 0.1) {
      draw();
      frame = requestAnimationFrame(step);
      return;
    }
    frame = 0;
    if (target) {
      focus = { ...goal };
      draw();
    } else rest();
  }

  function run() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  function follow(event: PointerEvent) {
    if (reduced.matches) return;
    lens.dataset.moving = '';
    clearTimeout(timer);
    const bounds = hero.getBoundingClientRect();
    target = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    run();
  }
  function release() {
    clearTimeout(timer);
    if (!target) return;
    target = null;
    run();
  }

  rest();
  hero.addEventListener('pointermove', follow);
  hero.addEventListener('pointerdown', follow);
  hero.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') release();
  });
  hero.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') return;
    clearTimeout(timer);
    timer = window.setTimeout(release, TOUCH_HOLD);
  });
  // The browser took the gesture over to scroll the page.
  hero.addEventListener('pointercancel', release);
  reduced.addEventListener('change', rest);
  new ResizeObserver(rest).observe(hero);
}
