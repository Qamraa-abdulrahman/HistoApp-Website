// Checks the production build in Chrome. Run `npm run build` first.
//   npm run test:e2e                    root build
//   BASE_PATH=/repo npm run test:e2e    build made with the same BASE_PATH
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
const dist = path.resolve('dist');
const shots = path.resolve('qa-output');
const WIDTHS = [1920, 1440, 1280, 1024, 768, 430, 390, 375, 320];
const POSTS = fs.readdirSync('src/content/posts').map((f) => ({ slug: f.replace('.json', ''), ...JSON.parse(fs.readFileSync(`src/content/posts/${f}`, 'utf8')) }));
const MAIN = ['/', '/ai/', '/who-we-are/', '/articles/', '/articles/future-trends-in-digital-pathology/', '/contact/', '/contact-alternative/'];
const EN = [...MAIN.filter((p) => !p.startsWith('/articles/f')), ...POSTS.map((p) => `/articles/${p.slug}/`), '/missing-page/'];
const PAGES = [...EN, ...EN.map((p) => '/ar' + (p === '/missing-page/' ? '/404/' : p))];
const isArabic = (p) => p.startsWith('/ar/');
const SHOTS = [1440, 768, 390]; // widths saved as full-page pictures in qa-output/
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4' };

// Static server with GitHub Pages behaviour: serves under the base path and falls back to 404.html.
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = url.startsWith(base + '/') ? path.join(dist, url.slice(base.length)) : '';
  if (file && url.endsWith('/')) file = path.join(file, 'index.html');
  const found = file.startsWith(dist) && fs.existsSync(file) && fs.statSync(file).isFile();
  if (!found) file = path.join(dist, '404.html');
  const range = found && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    const size = fs.statSync(file).size;
    const [start, end] = [Number(range[1]), range[2] ? Number(range[2]) : size - 1];
    res.writeHead(206, { 'Content-Type': TYPES[path.extname(file)], 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(found ? 200 : 404, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const at = (p) => origin + base + p;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `\n      ${detail}`}`);
};

const browser = await chromium.launch({ channel: process.env.QA_BROWSER || 'chrome' });
fs.mkdirSync(shots, { recursive: true });

// 1. Links, assets and console, page by page --------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const problems = [];
  const links = new Set();
  let current = '';
  page.on('console', (m) => m.type() === 'error' && !(current === '/missing-page/' && m.text().includes('404')) && problems.push(`${current} console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`${current} error: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('/missing-page/') && problems.push(`${current} ${r.status()} ${r.url()}`));
  page.on('request', (r) => !r.url().startsWith(origin) && !r.url().startsWith('data:') && problems.push(`${current} external request ${r.url()}`));
  for (const p of PAGES) {
    current = p;
    await page.goto(at(p), { waitUntil: 'networkidle' });
    const info = await page.evaluate(async () => {
      document.querySelectorAll('img').forEach((i) => (i.loading = 'eager'));
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
      return {
        broken: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.currentSrc || i.src),
        noAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
        hrefs: [...document.querySelectorAll('a[href]')].map((a) => a.href),
        h1: document.querySelectorAll('h1').length,
        title: document.title,
        description: document.querySelector('meta[name=description]')?.content,
        ids: [...document.querySelectorAll('[id]')].map((e) => e.id),
      };
    });
    if (info.broken.length) problems.push(`${p} broken images ${info.broken}`);
    if (info.noAlt) problems.push(`${p} ${info.noAlt} images without alt`);
    if (info.h1 !== 1) problems.push(`${p} has ${info.h1} h1 elements`);
    if (!info.title || !info.description) problems.push(`${p} is missing title or description`);
    if (new Set(info.ids).size !== info.ids.length) problems.push(`${p} has duplicate ids`);
    info.hrefs.forEach((h) => links.add(h));
  }
  check('No console errors, failed requests, external requests or missing assets; one h1, title and description per page', !problems.length, problems.join('\n      '));

  const bad = [];
  const internal = [...links].filter((l) => l.startsWith(origin) && !l.includes('/missing-page/'));
  for (const link of internal) {
    const response = await page.request.get(link.split('#')[0]);
    if (response.status() !== 200) bad.push(`${response.status()} ${link}`);
    const hash = new URL(link).hash.slice(1);
    if (hash && !(await response.text()).includes(`id="${hash}"`)) bad.push(`no #${hash} in ${link}`);
  }
  check(`${internal.length} internal links resolve`, !bad.length, bad.join('\n      '));
  await page.close();
}

// 2. Layout at every width ---------------------------------------------------
{
  const problems = Object.fromEntries(WIDTHS.map((w) => [w, []]));
  const queue = [...PAGES];
  const measure = async () => {
    const out = [];
    const W = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > W) out.push(`horizontal scroll ${document.documentElement.scrollWidth}`);
    const clippedByParent = (e) => {
      for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).overflowX !== 'visible') return true;
      return false;
    };
    for (const e of document.querySelectorAll('body *')) {
      const hasText = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      if (!hasText || e.closest('.visually-hidden, script, style, option') || (e.closest('[data-panel]') && !e.closest('.is-active'))) continue;
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      if (s.visibility === 'hidden' || s.clipPath !== 'none' || !r.width) continue;
      if ((r.right > W + 1 || r.left < -1) && !clippedByParent(e)) out.push(`outside viewport: ${e.textContent.trim().slice(0, 30)}`);
      if (s.display !== 'inline' && e.scrollWidth > e.clientWidth + 1) out.push(`clipped: ${e.textContent.trim().slice(0, 30)}`);
      if (s.overflowY === 'hidden' && e.scrollHeight > e.clientHeight + 3) out.push(`clipped vertically: ${e.textContent.trim().slice(0, 30)}`);
    }
    // The header must stay on one line without its parts touching.
    const bar = [...document.querySelectorAll('.site-header__logo, .site-header__nav li, .site-header__language, .site-header__cta .button')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    if (W >= 1024) {
      const boxes = bar.map((e) => e.getBoundingClientRect()).sort((a, b) => a.left - b.left);
      if (boxes.some((b, i) => i && b.left < boxes[i - 1].right + 6)) out.push('header items touch');
      if ([...document.querySelectorAll('.site-header__nav a')].some((a) => a.offsetHeight > 48)) out.push('header link wraps');
    } else {
      for (const e of document.querySelectorAll('a, button, select, input, textarea')) {
        const r = e.getBoundingClientRect();
        // A control clipped away until keyboard focus is not a touch target.
        if (!r.width || getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).clipPath !== 'none' || e.matches('.skip-link, .network__pause') || e.closest('article')) continue;
        if (r.height < 38 || r.width < 38) out.push(`small target ${Math.round(r.width)}x${Math.round(r.height)}: ${e.textContent.trim().slice(0, 20)}`);
      }
    }
    document.querySelectorAll('img').forEach((i) => (i.loading = 'eager'));
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    return out;
  };
  await Promise.all([1, 2, 3, 4].map(async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    for (let p; (p = queue.shift()); ) {
      await page.goto(at(p), { waitUntil: 'networkidle' });
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(120);
        (await page.evaluate(measure)).forEach((f) => problems[width].push(`${p} ${f}`));
        if (SHOTS.includes(width) && !(p.includes('/articles/') && p.split('/').length > (isArabic(p) ? 5 : 4) - 0 && !p.includes('future-trends')))
          await page.screenshot({ path: path.join(shots, `${p.replaceAll('/', '_')}${width}.png`), fullPage: true, timeout: 90000 }).catch((e) => console.log(`      no screenshot of ${p} at ${width}px: ${e.message.split('\n')[0]}`));
      }
    }
    await page.close();
  }));
  for (const width of WIDTHS) check(`Layout at ${width}px, ${PAGES.length} pages: no horizontal scroll, clipped text, header overlap or small targets`, !problems[width].length, problems[width].join('\n      '));
}

// 3. Mobile menu -------------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(at('/'));
  const toggle = page.locator('[data-menu-toggle]');
  const link = page.locator('#site-menu a', { hasText: 'Who We Are' });
  const closed = !(await link.isVisible());
  await toggle.click();
  await page.waitForTimeout(300);
  const opened = (await link.isVisible()) && (await toggle.getAttribute('aria-expanded')) === 'true';
  await page.screenshot({ path: path.join(shots, 'menu-open-390.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const escaped = !(await link.isVisible());
  await toggle.click();
  await link.click();
  await page.waitForURL('**/who-we-are/');
  check('Mobile menu opens, closes with Escape and navigates', closed && opened && escaped);
  await page.goto(at('/ai/'));
  await page.locator('footer a', { hasText: 'Workflow' }).click();
  await page.waitForURL('**/#workflow');
  await page.waitForTimeout(900);
  const top = await page.locator('#workflow').evaluate((e) => e.getBoundingClientRect().top);
  check('Footer Workflow link from another page lands on the timeline', top > -10 && top < 130, `top=${top}`);
  await page.close();
}

// 4. Timeline ----------------------------------------------------------------
for (const [width, home] of [[1440, '/'], [390, '/'], [1440, '/ar/'], [390, '/ar/']]) {
  const name = `Timeline ${home} ${width}px`;
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(at(home));
  const t = page.locator('[data-timeline]');
  const read = () =>
    t.evaluate((e) => ({
      states: [...e.querySelectorAll('[data-stage]')].map((s) => s.dataset.state[0]).join(''),
      title: e.querySelector('.panel.is-active h3').textContent,
      count: e.querySelector('[data-count]').textContent,
      height: Math.round(e.getBoundingClientRect().height),
    }));
  const first = await read();
  await t.locator('[data-details]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(4900);
  const order = await t.locator('[data-stage]').evaluateAll((e) => e.map((x) => x.getBoundingClientRect().left));
  check(`${name}: stages run in reading direction`, order.every((x, i) => !i || (home === '/' ? x > order[i - 1] : x < order[i - 1])));
  const auto = await read();
  check(`${name}: autoplay advances after 4s`, first.count === '01 / 06' && auto.count === '02 / 06' && auto.states === 'cauuuu', JSON.stringify(auto));
  await t.locator('[data-toggle]').click();
  await page.waitForTimeout(4600);
  check(`${name}: pause holds the step`, (await read()).count === '02 / 06');
  await t.locator('[data-stage]').nth(4).click();
  await page.waitForTimeout(750);
  const fifth = await read();
  await t.screenshot({ path: path.join(shots, `timeline-step5${home.replaceAll('/', '_')}${width}.png`) });
  check(`${name}: clicking a stage selects it`, fifth.title === (home === '/' ? 'Submit the Report' : 'إرسال التقرير') && fifth.states === 'ccccau', JSON.stringify(fifth));
  await t.locator('[data-next]').click();
  await t.locator('[data-next]').click();
  const looped = await read();
  await t.locator('[data-prev]').click();
  const back = await read();
  check(`${name}: next and previous loop`, looped.count === '01 / 06' && back.count === '06 / 06');
  check(`${name}: height is stable between steps`, first.height === fifth.height && back.height === first.height, `${first.height} ${fifth.height} ${back.height}`);
  await t.locator('[data-toggle]').click();
  await page.waitForTimeout(4600);
  check(`${name}: play resumes and loops`, (await read()).count === '01 / 06');
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await page.goto(at('/'));
  await page.locator('[data-details]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(4600);
  const still = (await page.locator('[data-count]').textContent()) === '01 / 06';
  const marquee = await page.locator('.network__strip').evaluate((e) => getComputedStyle(e).animationName);
  await page.goto(at('/ai/'), { waitUntil: 'networkidle' });
  const hero = await page.locator('[data-animated]').evaluate((e) => e.currentSrc.includes('still'));
  check('Reduced motion: timeline, logo strip and AI hero stay still', still && marquee === 'none' && hero, `${still} ${marquee} ${hero}`);
  await page.close();
}

// 5. Contact forms -----------------------------------------------------------
for (const p of ['/contact/', '/contact-alternative/', '/ar/contact/', '/ar/contact-alternative/']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(at(p));
  const form = page.locator('[data-contact-form]');
  const status = form.locator('[data-status]');
  const submit = form.locator('[data-submit]');
  const total = await form.locator('.field').count();
  await submit.click();
  const errors = await form.locator('.is-invalid').count();
  await form.screenshot({ path: path.join(shots, `form-errors${p.replaceAll('/', '_')}.png`) });
  check(`${p} empty form shows ${total} errors and focuses the first field`, errors === total && (await form.locator('.field__control').first().evaluate((e) => e === document.activeElement)) && (!isArabic(p) || !/[a-z]{3}/i.test(await form.innerText())));
  const fill = async () => {
    for (const [name, value] of [['name', 'Test Person'], ['firstName', 'Test'], ['lastName', 'Person'], ['phone', isArabic(p) ? '٥٠ ١٢٣ ٤٥٦٧' : '50 123 4567'], ['email', 'test@example.com'], ['message', 'Demo please']]) {
      const input = form.locator(`[name=${name}]`);
      if (await input.count()) await input.fill(value);
    }
    await form.locator('[name=role]').selectOption({ index: 1 });
    await form.locator('[name=city]').selectOption({ index: 1 });
  };
  await fill();
  await form.locator('[name=email]').fill('nope');
  await form.locator('[name=phone]').fill('123');
  await submit.click();
  check(`${p} rejects a bad email and phone`, (await form.locator('.is-invalid').count()) === 2);
  await fill();
  await form.evaluate((f) => (f.dataset.endpoint = ''));
  await submit.click();
  check(`${p} without an endpoint says the request was not sent`, (await status.textContent()).startsWith(isArabic(p) ? 'لم يُرسل طلبك' : 'Your request was not sent') && (await status.getAttribute('data-kind')) === 'info');
  await form.evaluate((f) => (f.dataset.endpoint = '/qa-endpoint'));
  let body;
  let code = 500;
  await page.route('**/qa-endpoint', (r) => {
    body = r.request().postDataJSON();
    r.fulfill({ status: code, body: '{}' });
  });
  await submit.click();
  await page.waitForTimeout(200);
  check(`${p} server error is reported as not sent and keeps the input`, (await status.getAttribute('data-kind')) === 'error' && (await form.locator('[name=email]').inputValue()) === 'test@example.com');
  code = 200;
  await submit.click();
  await page.waitForTimeout(200);
  check(`${p} success appears only after a 2xx response`, (await status.getAttribute('data-kind')) === 'success' && body.email === 'test@example.com' && (await form.locator('[name=email]').inputValue()) === '');
  await page.close();
}

// 6. Articles, tags and filters ----------------------------------------------
{
  const pink = 'rgb(166, 68, 121)';
  const purple = 'rgb(113, 80, 149)';
  const count = (type) => POSTS.filter((p) => p.type === type).length;
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const readTags = () => page.locator('[data-tag]:visible').evaluateAll((e) => e.map((x) => { const s = getComputedStyle(x); return { type: x.dataset.tag, text: x.textContent.trim(), bg: s.backgroundColor, color: s.color, shape: [s.borderRadius, s.padding, s.height, s.fontSize, s.fontWeight, s.lineHeight].join() }; }));
  for (const [prefix, words] of [['', { article: 'ARTICLES', news: 'NEWS' }], ['/ar', { article: 'مقالات', news: 'أخبار' }]]) {
    const label = prefix || '/en';
    const wrong = [];
    const shapes = new Set();
    for (const p of ['/', '/articles/']) {
      await page.goto(at(prefix + p));
      if (p !== '/') await page.locator('[data-more]').click();
      for (const t of await readTags()) {
        shapes.add(t.shape);
        if (t.bg !== (t.type === 'news' ? pink : purple) || t.color !== 'rgb(255, 255, 255)' || t.text.toUpperCase() !== words[t.type]) wrong.push(`${p} ${JSON.stringify(t)}`);
      }
    }
    check(`${label} tags: NEWS pink, ARTICLES purple, white text and one shape on Home and the listing`, !wrong.length && shapes.size === 1, [...wrong, ...shapes].join('\n      '));
    await page.goto(at(prefix + '/articles/'));
    const visible = () => page.locator('[data-type]:visible').evaluateAll((e) => e.map((x) => ({ type: x.dataset.type, tag: x.querySelector('[data-tag]').dataset.tag, href: x.querySelector('a').pathname, title: x.querySelector('h2, h3').textContent.trim(), date: x.querySelector('time').dateTime })));
    const first = await visible();
    const more = page.locator('[data-more]');
    await more.click();
    const all = await visible();
    const gone = !(await more.isVisible());
    await page.locator('[data-filter=article]').click();
    const articles = await visible();
    await page.locator('[data-filter=news]').click();
    const news = await visible();
    const noMore = !(await more.isVisible());
    check(`${label} listing: 9 shown first, View More shows all ${POSTS.length}, then hides`, first.length === 9 && all.length === POSTS.length && gone, `${first.length} ${all.length}`);
    check(`${label} filters match the tags: ${count('article')} articles, ${count('news')} news`, articles.length === count('article') && news.length === count('news') && noMore && articles.every((a) => a.type === 'article' && a.tag === 'article') && news.every((a) => a.type === 'news' && a.tag === 'news'));
    check(`${label} posts are unique, newest first, and match the shared source`, new Set(all.map((a) => a.href)).size === POSTS.length && new Set(all.map((a) => a.title)).size === POSTS.length && all.every((a, i) => (!i || a.date <= all[i - 1].date) && a.href.startsWith(`${base}${prefix}/articles/`)));
    const bad = [];
    for (const card of all) {
      await page.goto(origin + card.href);
      const d = await page.evaluate(() => ({ title: document.querySelector('h1').textContent.trim(), tag: document.querySelector('article [data-tag]').dataset.tag, date: document.querySelector('article time').dateTime, source: document.querySelector('.post__source a').href, words: document.querySelector('article').innerText.split(/\s+/).length }));
      const post = POSTS.find((x) => card.href.endsWith(`/${x.slug}/`));
      if (d.title !== card.title || d.tag !== post.type || !d.date.startsWith(post.date.slice(0, 10)) || d.source !== new URL(post.sourceUrl).href || d.words < 60) bad.push(`${card.href} ${JSON.stringify(d)}`);
    }
    check(`${label} every card opens its own detail page with matching title, tag, date and official link`, !bad.length, bad.join('\n      '));
    await page.goto(at(`${prefix}/articles/`));
    const rows = await page.locator('[data-type]:visible').evaluateAll((e) => e.map((x) => ['[data-tag]', 'time', 'h2, h3', 'img', 'a:last-of-type'].map((q) => Math.round((q === 'img' ? x.querySelector(q).parentElement : x.querySelectorAll(q)[x.querySelectorAll(q).length - 1]).getBoundingClientRect().top))));
    const uneven = [];
    for (let r = 0; r < rows.length; r += 3) rows[r].forEach((_, c) => { if (new Set(rows.slice(r, r + 3).map((x) => x[c])).size > 1) uneven.push(`row ${r / 3 + 1} part ${c}`); });
    check(`${label} tag, date, title, image and Read Post line up across each listing row`, !uneven.length, uneven.join());
  }
  await page.close();
}

// 7. Home hero lens -----------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(at('/'), { waitUntil: 'networkidle' });
  const lens = page.locator('[data-lens]');
  const centre = async () => {
    const b = await lens.boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height };
  };
  const hero = await page.locator('[data-lens-hero]').boundingBox();
  const text = () => page.locator('.home-hero__text').evaluate((e) => [...e.querySelectorAll('h1, p, a')].map((n) => JSON.stringify(n.getBoundingClientRect())).join());
  const textBefore = await text();
  const rest = await centre();
  check('Lens rests at its Figma position', Math.abs(rest.x - 1234.5) < 2 && Math.abs(rest.y - 80 - 483.5) < 2 && Math.abs(rest.w - 289) < 2, JSON.stringify(rest));

  // Compares the lens on screen with the same region of the source image enlarged two times.
  const difference = async (cx, cy) => {
    const half = 70;
    await page.addStyleTag({ content: '.qa-bare .home-hero__text{visibility:hidden}.qa-bare .home-hero__glass::before,.qa-bare .home-hero__glass::after,.qa-bare .home-hero__lens::before{display:none}' });
    await page.evaluate(() => document.body.classList.add('qa-bare'));
    const png = (await page.screenshot({ clip: { x: Math.round(cx - half), y: Math.round(cy - half), width: 2 * half, height: 2 * half } })).toString('base64');
    await page.evaluate(() => document.body.classList.remove('qa-bare'));
    return page.evaluate(async ({ png, x, y, cx, cy, half }) => {
      const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
      const pixels = (paint) => {
        const c = Object.assign(document.createElement('canvas'), { width: 2 * half, height: 2 * half });
        const g = c.getContext('2d', { willReadFrequently: true });
        g.fillStyle = '#fff'; g.fillRect(0, 0, 2 * half, 2 * half); g.imageSmoothingQuality = 'high'; paint(g);
        return g.getImageData(0, 0, 2 * half, 2 * half).data;
      };
      const shot = await load('data:image/png;base64,' + png);
      const source = await load(document.querySelector('[data-lens-image]').src);
      const art = document.querySelector('[data-lens-art]').getBoundingClientRect();
      const seen = pixels((g) => g.drawImage(shot, 0, 0));
      const compare = (shift) => {
        const left = x + 2 * (art.left - x) - Math.round(cx - half) + shift;
        const top = y + 2 * (art.top - y) - Math.round(cy - half);
        const want = pixels((g) => g.drawImage(source, left, top, 2 * art.width, 2 * art.height));
        let sum = 0;
        for (let i = 0; i < want.length; i++) sum += Math.abs(want[i] - seen[i]);
        return sum / (want.length * 0.75);
      };
      return { match: compare(0), shifted: compare(12) };
    }, { png, x: cx, y: cy, cx, cy, half });
  };
  const wrong = [];
  for (const [x, y] of [[1068, 330], [900, 260], [1200, 400], [1000, 520], [1290, 300]]) {
    await page.mouse.move(x, y, { steps: 4 });
    await page.waitForTimeout(1500);
    const c = await centre();
    if (Math.abs(c.x - x) > 1.5 || Math.abs(c.y - y) > 1.5) wrong.push(`centre at ${x},${y} is ${c.x},${c.y}`);
    const d = await difference(x, y);
    if (d.match > 14 || d.match > d.shifted * 0.6) wrong.push(`region at ${x},${y} differs: ${JSON.stringify(d)}`);
  }
  check('Lens follows the pointer and magnifies the exact region under it at five positions', !wrong.length, wrong.join('\n      '));
  await page.screenshot({ path: path.join(shots, 'lens-follow-1440.png') });

  const out = [];
  for (const [x, y] of [[2, 84], [1438, 84], [2, 734], [1438, 734]]) {
    await page.mouse.move(x, y, { steps: 3 });
    await page.waitForTimeout(1300);
    const b = await lens.boundingBox();
    if (b.x < -0.6 || b.y < hero.y - 0.6 || b.x + b.width > 1440.6 || b.y + b.height > hero.y + hero.height + 0.6) out.push(JSON.stringify(b));
  }
  check('Lens stays inside the hero at all four corners', !out.length, out.join(' '));

  const cta = page.locator('.home-hero__actions a').first();
  const b = await cta.boundingBox();
  await page.mouse.move(b.x + 60, b.y + 20, { steps: 4 });
  await page.waitForTimeout(1300);
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('a')?.textContent.trim(), [b.x + 60, b.y + 20]);
  await page.screenshot({ path: path.join(shots, 'lens-under-text-1440.png') });
  check('Text and buttons stay above the lens, fixed and clickable', hit === 'Request a Demo' && (await text()) === textBefore && (await page.locator('[data-lens] h1, [data-lens] p, [data-lens] a').count()) === 0, hit);

  await page.mouse.move(700, 40, { steps: 3 });
  await page.waitForTimeout(3500);
  const back = await centre();
  check('Lens returns to its resting position when the pointer leaves', Math.hypot(back.x - rest.x, back.y - rest.y) < 0.6, JSON.stringify(back));
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.waitForTimeout(300);
  await page.mouse.move(700, 400, { steps: 3 });
  await page.waitForTimeout(1300);
  const resized = await centre();
  check('Lens tracks correctly after a resize', Math.hypot(resized.x - 700, resized.y - 400) < 1.5, JSON.stringify(resized));
  await page.mouse.move(b.x + 60, b.y + 20);
  await page.mouse.click(b.x + 60, b.y + 20);
  await page.waitForURL('**/contact/');
  await page.close();
}
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto(at('/'), { waitUntil: 'networkidle' });
  const art = page.locator('[data-lens-art]');
  await art.scrollIntoViewIfNeeded();
  const a = await art.boundingBox();
  const centre = async () => { const b = await page.locator('[data-lens]').boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const rest = await centre();
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const y = a.y + a.height * 0.5;
  await touch('touchStart', a.x + a.width * 0.6, y);
  for (let i = 1; i <= 8; i++) await touch('touchMove', a.x + a.width * (0.6 - i * 0.025), y);
  await page.waitForTimeout(700);
  const moved = await centre();
  await touch('touchEnd');
  await page.waitForTimeout(4500);
  const back = await centre();
  check('Touch: a sideways drag moves the lens, then it returns', Math.abs(moved[0] - (a.x + a.width * 0.4)) < 4 && Math.hypot(back[0] - rest[0], back[1] - rest[1]) < 1, JSON.stringify({ rest, moved, back }));
  const top = await page.evaluate(() => scrollY);
  await touch('touchStart', 195, y);
  for (let i = 1; i <= 20; i++) {
    await touch('touchMove', 195, y - i * 12);
    await page.waitForTimeout(16);
  }
  await touch('touchEnd');
  await page.waitForTimeout(600);
  check('Touch: a vertical swipe on the image scrolls the page', (await page.evaluate(() => scrollY)) - top > 150);
  await context.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await page.goto(at('/'), { waitUntil: 'networkidle' });
  const before = JSON.stringify(await page.locator('[data-lens]').boundingBox());
  await page.mouse.move(900, 300, { steps: 4 });
  await page.waitForTimeout(500);
  check('Reduced motion: lens stays at rest', JSON.stringify(await page.locator('[data-lens]').boundingBox()) === before);
  await page.close();
}

// 7b. Arabic hero lens ---------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(at('/ar/'), { waitUntil: 'networkidle' });
  const centre = async () => { const b = await page.locator('[data-lens]').boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const rest = await centre();
  await page.mouse.move(500, 420, { steps: 5 });
  await page.waitForTimeout(1500);
  const c = await centre();
  await page.mouse.move(700, 30, { steps: 3 });
  await page.waitForTimeout(3500);
  const back = await centre();
  check('Arabic lens rests on the left, follows the pointer and returns', rest[0] < 500 && Math.hypot(c[0] - 500, c[1] - 420) < 1.5 && Math.hypot(back[0] - rest[0], back[1] - rest[1]) < 0.6, JSON.stringify({ rest, c, back }));
  await page.close();
}

// 8. Design system rules -----------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const problems = [];
  const demo = [];
  // Text on images is excluded here and measured from pixels in docs/responsive-report.md.
  const onImage = '.home-hero, .ai-hero, .about-hero, .blog-card';
  const SCALE = ['56/64', '40/50', '28/36', '22/30', '20/32', '16/26', '16/24', '14/22', '12/18'];
  for (const p of PAGES) {
    await page.goto(at(p), { waitUntil: 'networkidle' });
    const found = await page.evaluate(({ onImage, SCALE }) => {
      const out = [];
      const rgba = (s) => { const m = s.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
      const lum = (c) => { const f = c.slice(0, 3).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
      for (const e of document.querySelectorAll('body *')) {
        const own = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
        const s = getComputedStyle(e);
        if (!own || e.closest('script, style, option, .visually-hidden, .skip-link') || s.visibility === 'hidden' || !e.getClientRects().length) continue;
        const label = e.textContent.trim().slice(0, 30);
        const type = `${parseFloat(s.fontSize)}/${parseFloat(s.lineHeight)}`;
        if (!SCALE.includes(type)) out.push(`off-scale type ${type}: ${label}`);
        const arabic = e.matches(':lang(ar)');
        if (!s.fontFamily.startsWith(arabic ? '"Cairo' : '"Montserrat')) out.push(`font ${s.fontFamily}: ${label}`);
        if (arabic && s.letterSpacing !== 'normal' && s.letterSpacing !== '0px') out.push(`letter spacing: ${label}`);
        if (type === '12/18' && label.split(' ').length > 5) out.push(`caption used for a sentence: ${label}`);
        if (e.closest(onImage) || e.closest('[aria-disabled=true]')) continue;
        let bg = [255, 255, 255];
        for (let x = e; x; x = x.parentElement) { const b = rgba(getComputedStyle(x).backgroundColor); if (b[3] === 1) { bg = b; break; } }
        const [hi, lo] = [lum(rgba(s.color)), lum(bg)].sort((a, b) => b - a);
        const ratio = (hi + 0.05) / (lo + 0.05);
        const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && s.fontWeight >= 700);
        const decorative = e.closest('[aria-hidden=true]');
        // The Who We Are eyebrows use the exact Figma purple on request: 4.2:1, see docs/responsive-report.md.
        if (ratio < (large ? 3 : 4.5) && !decorative && !e.matches('.about-section .eyebrow')) out.push(`contrast ${ratio.toFixed(2)}: ${label}`);
      }
      for (const b of document.querySelectorAll('.button')) if (b.getClientRects().length && b.offsetHeight !== 48) out.push(`button height ${b.offsetHeight}: ${b.textContent.trim()}`);
      return out;
    }, { onImage, SCALE });
    found.forEach((f) => problems.push(`${p} ${f}`));
    const links = await page.evaluate(() => [...document.querySelectorAll('a')].filter((a) => /^(request (a )?demo|contact|اطلب عرضًا( توضيحيًا)?|تواصل معنا)$/i.test(a.textContent.trim())).map((a) => a.pathname));
    links.forEach((l) => l !== `${base}${isArabic(p) ? '/ar' : ''}/contact/` && demo.push(`${p} -> ${l}`));
    if (await page.locator('a[href*="contact-alternative"]:not([data-language])').count()) demo.push(`${p} links to the alternative`);
  }
  check('Every text uses the type scale and passes AA contrast; buttons are 48px high', !problems.length, [...new Set(problems)].join('\n      '));
  check('Every Request Demo and Contact link opens /contact/; the alternative is not linked', !demo.length, demo.join('\n      '));
  await page.close();
}

// 9. Navigation --------------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const NAV = { en: ['Home', 'AI', 'Articles & News', 'Who We Are', 'Contact Us'], ar: ['الرئيسية', 'الذكاء الاصطناعي', 'المقالات والأخبار', 'من نحن', 'تواصل معنا'] };
  const wrong = [];
  for (const p of PAGES) {
    await page.goto(at(p));
    const lang = isArabic(p) ? 'ar' : 'en';
    const n = await page.evaluate(() => ({ items: [...document.querySelectorAll('[data-nav]')].map((a) => a.textContent.trim()), active: [...document.querySelectorAll('[data-nav][aria-current]')].map((a) => a.dataset.nav), language: document.querySelector('[data-language]').textContent.trim(), position: getComputedStyle(document.querySelector('.site-header')).position }));
    const rel = p.replace(/^\/ar\//, '/');
    const expected = rel === '/' ? 'home' : rel === '/ai/' ? 'ai' : rel === '/who-we-are/' ? 'about' : rel.startsWith('/articles/') ? 'articles' : rel === '/contact/' ? 'contact' : '';
    if (n.items.join() !== NAV[lang].join() || n.language !== (lang === 'ar' ? 'English' : 'العربية') || n.position !== 'sticky') wrong.push(`${p} ${JSON.stringify(n)}`);
    if (expected ? n.active.length !== 1 || !(n.active[0] === expected || (expected === 'about' && /about|who/i.test(n.active[0]))) : n.active.length) wrong.push(`${p} active: ${n.active}`);
  }
  check('Every page has the same menu, language switch and correct active item', !wrong.length, wrong.join('\n      '));

  for (const home of ['/', '/ar/']) {
    await page.goto(at(home), { waitUntil: 'networkidle' });
    const header = page.locator('.site-header');
    const state = () => header.evaluate((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return { blur: s.backdropFilter, alpha: Number((s.backgroundColor.match(/\/ ([\d.]+)\)$/) || [0, s.backgroundColor === 'rgb(255, 255, 255)' ? 1 : -1])[1]), shadow: s.boxShadow !== 'none', border: s.borderBottomWidth, top: r.top, hero: document.querySelector('.home-hero').getBoundingClientRect().top + scrollY, ms: s.transitionDuration, main: document.querySelector('.intro').getBoundingClientRect().top + scrollY }; });
    const glass = (x) => x.blur === 'blur(20px)' && x.alpha === 0.4 && !x.shadow && x.border === '0px' && x.top === 0 && x.hero === 0;
    const solid = (x) => x.alpha === 1 && x.shadow && x.top === 0;
    const top = await state();
    check(`${home} header at the top: 40% white glass, 20px blur, no border or shadow, hero behind it`, glass(top), JSON.stringify(top));
    await page.mouse.move(720, 500);
    const seen = [];
    for (const [dy, n] of [[120, 6], [-120, 2], [120, 8]]) {
      for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy); await page.waitForTimeout(40); }
      await page.waitForTimeout(500);
      seen.push(await state());
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(500);
    const back = await state();
    check(`${home} header turns solid with a shadow, stays visible both ways, and is glass again at the top; 300ms, no layout shift`, seen.every(solid) && glass(back) && top.ms.split(', ').every((d) => d === '0.3s') && seen.every((x) => x.main === top.main), JSON.stringify({ seen, back }));
  }

  // Language switch: same page both ways, same section on Home.
  const lost = [];
  for (const p of EN.filter((x) => x !== '/missing-page/')) {
    await page.goto(at(p));
    await page.locator('[data-language]').click();
    await page.waitForURL(at('/ar' + p));
    const ar = await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir].join());
    await page.locator('[data-language]').click();
    await page.waitForURL(at(p)).catch(() => {});
    if (ar !== 'ar,rtl' || page.url() !== at(p) || (await page.evaluate(() => document.documentElement.lang)) !== 'en') lost.push(p);
  }
  check('Language switch opens the same page in the other language, both ways', !lost.length, lost.join());
  await page.goto(at('/'));
  await page.locator('.home-hero a[href$="#workflow"]').click();
  await page.waitForTimeout(1500);
  const active = await page.locator('[data-nav][aria-current]').evaluateAll((e) => e.map((a) => a.dataset.nav).join());
  await page.mouse.wheel(0, -30);
  await page.waitForTimeout(600);
  await page.locator('[data-language]').click();
  await page.waitForURL('**/ar/#workflow').catch(() => {});
  await page.waitForTimeout(1200);
  const top = await page.locator('#workflow').evaluate((e) => e.getBoundingClientRect().top);
  check('Hero button opens Workflow, Home stays the current item, and switching language keeps the section', active === 'home' && page.url().endsWith('/ar/#workflow') && top > -10 && top < 130, `${active} ${page.url()} ${top}`);
  await page.goto(at('/ar/no-such-page/'));
  await page.waitForURL('**/ar/404/').catch(() => {});
  check('An unknown Arabic address shows the Arabic error page', page.url().endsWith('/ar/404/'));
  await page.close();

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  for (const home of ['/', '/ar/']) {
    await phone.goto(at(home));
    await phone.evaluate(() => scrollTo(0, 60));
    await phone.waitForTimeout(100);
    await phone.evaluate(() => scrollTo(0, 30));
    await phone.waitForTimeout(500);
    await phone.locator('[data-menu-toggle]').click();
    await phone.evaluate(() => scrollBy({ top: 500, behavior: 'instant' }));
    await phone.waitForTimeout(600);
    const open = await phone.locator('.site-header').evaluate((e) => e.getBoundingClientRect().top === 0 && !!e.querySelector('.is-open'));
    await phone.screenshot({ path: path.join(shots, `menu${home.replaceAll('/', '_')}390.png`) });
    await phone.locator('[data-language]').click();
    await phone.waitForURL(at(home === '/' ? '/ar/' : '/') + '**');
    check(`${home} mobile menu keeps the header visible while scrolling and has a working language switch`, open);
  }
  await phone.close();
}

// 10. Arabic content ---------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  // Names, abbreviations and addresses that stay in Latin script.
  const KEEP = /HISTO App|SpringerLink|Healthgrades|HistoApp|LinkedIn|Facebook|Google|H\. pylori|\b(?:WSI|EHR|WBC)s\b|IoT|Histo Solution|histo-app\.com|supportcenter@|info@|\b(?:[A-Z][A-Z0-9/&.+-]*\d*|Ki-67|EGFR\w*|English|AI|QR)\b/g;
  const wrong = [];
  for (const p of PAGES.filter(isArabic)) {
    await page.goto(at(p));
    const d = await page.evaluate(() => {
      const texts = [document.title, document.querySelector('meta[name=description]').content];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) { const e = walk.currentNode.parentElement; if (!e.closest('script, style, [lang=en], .network') && walk.currentNode.data.trim()) texts.push(walk.currentNode.data.trim()); }
      document.querySelectorAll(':is([aria-label], [alt], [placeholder], [title]):not(.network *)').forEach((e) => ['aria-label', 'alt', 'placeholder', 'title'].forEach((a) => e.getAttribute(a) && texts.push(e.getAttribute(a))));
      return { lang: document.documentElement.lang, dir: document.documentElement.dir, texts };
    });
    if (d.lang !== 'ar' || d.dir !== 'rtl') wrong.push(`${p} lang/dir`);
    if (d.texts.some((t) => /\]\(|\*\*/.test(t))) wrong.push(`${p} raw markup`);
    d.texts.forEach((t) => { const rest = t.replace(KEEP, ''); if (/[A-Za-z]{3,}/.test(rest)) wrong.push(`${p} ${t.slice(0, 90)}`); });
  }
  check('Arabic pages: lang, dir, and no untranslated English in text, titles, labels or alt text', !wrong.length, [...new Set(wrong)].join('\n      '));
  await page.goto(at('/ar/contact/'));
  const ltr = await page.locator('address a').evaluateAll((e) => e.every((a) => getComputedStyle(a).direction === 'ltr'));
  check('Arabic pages keep phone numbers and email addresses left to right', ltr);
  await page.close();
}

// 11. Testimonials -----------------------------------------------------------
for (const home of ['/', '/ar/']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(at(home));
  const c = page.locator('[data-carousel]');
  const name = () => c.locator('[data-slide].is-active figcaption span').first().textContent();
  const names = await c.locator('[data-slide] figcaption span:first-child').allTextContents();
  await page.mouse.move(5, 300);
  await c.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelector('[data-carousel]').scrollIntoView({ block: 'center', behavior: 'instant' }));
  const first = await name();
  await page.waitForTimeout(5300);
  const early = await name();
  await page.waitForTimeout(1500);
  const second = await name();
  check(`${home} testimonials: ${names.length} different people, changes after 6s`, new Set(names).size === names.length && names.length === 2 && first === early && second !== first, `${first} ${early} ${second}`);
  await c.locator('[data-slides]').hover();
  await page.waitForTimeout(6800);
  const hover = (await name()) === second;
  await page.mouse.move(5, 5);
  await c.locator('[data-dir="-1"]').focus();
  await page.keyboard.press('Tab');
  await page.waitForTimeout(6800);
  const focus = (await name()) === second;
  await page.evaluate(() => document.activeElement.blur());
  const toggle = c.locator('[data-toggle]');
  const shown = () => toggle.evaluate((e) => (getComputedStyle(e).clipPath === 'none' ? e.offsetWidth * e.offsetHeight : 0));
  const height = await c.evaluate((e) => e.offsetHeight);
  const unseen = (await shown()) === 0 && (await c.locator('.icon-button:visible').count()) === 2;
  await page.keyboard.press('Tab');
  await toggle.focus();
  const seen = (await shown()) > 0 && (await c.evaluate((e) => e.offsetHeight)) === height;
  await page.keyboard.press('Enter');
  await page.evaluate(() => document.activeElement.blur());
  await page.mouse.move(5, 5);
  await page.waitForTimeout(6800);
  const paused = (await name()) === second && (await toggle.textContent()) === (await toggle.getAttribute('data-play'));
  check(`${home} testimonials: hover, keyboard focus and the keyboard pause control hold the slide`, hover && focus && paused, `${hover} ${focus} ${paused}`);
  check(`${home} testimonials: no visible pause button; the control shows only on keyboard focus and takes no space`, unseen && seen, `${unseen} ${seen}`);
  await c.locator('[data-dir="1"]').click();
  const next = await name();
  await c.locator('[data-dir="-1"]').click();
  const x = await c.evaluate((e) => [e.querySelector('[data-dir="-1"]').getBoundingClientRect().left, e.querySelector('[data-dir="1"]').getBoundingClientRect().left]);
  check(`${home} testimonials: previous and next work and sit on the correct sides`, next === first && (await name()) === second && (home === '/' ? x[0] < x[1] : x[0] > x[1]));
  await page.close();

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const m = await context.newPage();
  await m.goto(at(home), { waitUntil: 'networkidle' });
  await m.evaluate(() => document.querySelector('[data-carousel]').scrollIntoView({ block: 'center', behavior: 'instant' }));
  const area = await m.locator('[data-slides]').boundingBox();
  const active = () => m.locator('[data-slide].is-active figcaption span').first().textContent();
  const before = await active();
  const cdp = await context.newCDPSession(m);
  const touch = (type, tx) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: tx, y: area.y + 60 }] });
  await touch('touchStart', 280);
  for (let i = 1; i <= 8; i++) await touch('touchMove', 280 - i * 15);
  await touch('touchEnd');
  await m.waitForTimeout(500);
  check(`${home} testimonials: a mobile swipe changes the slide`, (await active()) !== before);
  await context.close();
}

// 12. Section alignment ------------------------------------------------------
{
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const wrong = [];
  const near = (a, b, d = 1) => Math.abs(a - b) <= d;
  for (const prefix of ['', '/ar']) for (const width of [1440, 1280, 1024, 768]) {
    await page.setViewportSize({ width, height: 900 });
    const here = `${prefix || '/en'} ${width}px`;
    await page.goto(at(`${prefix}/`), { waitUntil: 'networkidle' });
    const cards = await page.locator('.supports li').evaluateAll((e) => e.map((x) => { const r = (n) => n.getBoundingClientRect(); return { top: r(x).top, h: r(x).height, left: r(x).left, right: r(x).right, title: r(x.querySelector('h3')).top - r(x).top, text: r(x.querySelector('p')).top - r(x).top, pad: getComputedStyle(x).padding, clip: x.scrollHeight > x.clientHeight + 1 }; }));
    const rows = Object.values(Object.groupBy(cards, (c) => Math.round(c.top)));
    if (rows.map((r) => r.length).join() !== (width >= 1024 ? '3,2' : '2,2,1')) wrong.push(`${here} card rows ${rows.map((r) => r.length)}`);
    for (const r of rows) {
      if (r.some((c) => !near(c.title, r[0].title) || !near(c.text, r[0].text) || !near(c.h, r[0].h) || c.pad !== '24px' || c.clip)) wrong.push(`${here} audience cards uneven ${JSON.stringify(r)}`);
      const l = Math.min(...r.map((c) => c.left)), R = Math.max(...r.map((c) => c.right));
      if (!near((l + R) / 2, await page.evaluate(() => document.documentElement.clientWidth / 2), 2)) wrong.push(`${here} audience row off centre`);
    }
    await page.goto(at(`${prefix}/ai/`), { waitUntil: 'networkidle' });
    const ai = await page.evaluate(() => {
      const r = (n) => n.getBoundingClientRect();
      const s = document.querySelector('.supported__inner');
      const li = [...s.querySelectorAll('li')];
      const icon = (l) => r(l.querySelector('img, svg').parentElement.closest('[class*=icon]') || l.querySelector('img, svg'));
      const head = r(s.firstElementChild), list = r(s.querySelector('ul'));
      const step = document.querySelector('.steps') || [...document.querySelectorAll('section')].find((x) => x.querySelector('ol'));
      const heading = step.querySelector('h2').closest('div, header');
      return {
        gap: Math.round(Math.max(list.left - head.right, head.left - list.right)), start: Math.round(list.top - head.top),
        rows: Math.round(r(li[2]).top - Math.max(r(li[0]).bottom, r(li[1]).bottom)),
        cards: li.map((l) => ({ size: Math.round(icon(l).width), a: Math.round(r(l.querySelector('h3')).top - icon(l).bottom), b: Math.round(r(l.querySelector('p')).top - r(l.querySelector('h3')).bottom) })),
        biomarkers: li[3].textContent.replace(/\u00a0/g, ' ').includes('ER, PR, Ki-67, HER2'),
        steps: Math.round(r(step.querySelector('ol > li')).top - r(heading).top),
      };
    });
    if (!ai.biomarkers || (width >= 1024 && (ai.gap !== 64 || ai.start !== 0 || !near(ai.steps, 0, 2))) || ai.rows < 32 || ai.rows > 40 || ai.cards.some((c) => c.size !== ai.cards[0].size || c.a !== 16 || c.b !== 8)) wrong.push(`${here} AI ${JSON.stringify(ai)}`);
  }
  check('Audience cards and both AI sections are aligned and spaced as specified, in both languages', !wrong.length, wrong.join('\n      '));
  await page.close();
}

// 13. Key Features video and Hero text ----------------------------------------
for (const home of ['/', '/ar/']) for (const width of [1440, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  const label = `${home} ${width}px`;
  let requests = 0;
  page.on('request', (r) => r.url().endsWith('.mp4') && requests++);
  await page.goto(at(home), { waitUntil: 'networkidle' });
  const shadows = await page.locator('.home-hero__text').evaluate((e) => [e, ...e.querySelectorAll('h1, p')].filter((x) => { const s = getComputedStyle(x); return s.textShadow !== 'none' || s.filter !== 'none' || parseFloat(s.webkitTextStrokeWidth) || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none'; }).length);
  check(`${label} Hero text has no shadow, stroke, filter or background`, shadows === 0);
  const media = page.locator('[data-feature-media]');
  const video = media.locator('> video');
  const button = media.locator('[data-toggle]');
  const read = () => video.evaluate((v) => ({ paused: v.paused, t: v.currentTime, muted: v.muted, loop: v.loop, inline: v.playsInline, w: v.videoWidth, h: v.videoHeight, fit: getComputedStyle(v).objectFit, ratio: v.offsetWidth / v.offsetHeight }));
  const early = requests;
  const show = () => page.evaluate(() => document.querySelector('[data-feature-media]').scrollIntoView({ block: 'center', behavior: 'instant' }));
  const leave = () => page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await show();
  await page.waitForTimeout(2500);
  const playing = await read();
  await media.screenshot({ path: path.join(shots, `video${home.replaceAll('/', '_')}${width}.png`) });
  await leave();
  await page.waitForTimeout(500);
  const away = await read();
  await show();
  await page.waitForTimeout(800);
  const again = await read();
  check(`${label} video loads on entry, plays muted, pauses on exit and resumes`, early === 0 && !playing.paused && playing.t > 0.5 && playing.muted && playing.loop && playing.inline && away.paused && !again.paused && again.t > away.t, JSON.stringify({ early, playing, away, again }));
  check(`${label} video is 1080p, fills the approved frame and is not stretched`, playing.w === 1920 && playing.h === 1080 && playing.fit === 'cover' && Math.abs(playing.ratio - 623 / 544) < 0.01);
  const pauseLabel = await button.getAttribute('aria-label');
  await button.click();
  await leave();
  await page.waitForTimeout(300);
  await show();
  await page.waitForTimeout(500);
  const held = (await read()).paused;
  const playLabel = await button.getAttribute('aria-label');
  await button.click();
  await page.waitForTimeout(400);
  check(`${label} video button pauses, stays paused after scrolling away, and plays again`, held && pauseLabel !== playLabel && !(await read()).paused);
  // Watches the picture across the loop point for dark frames.
  const loop = await video.evaluate(async (v) => {
    const c = Object.assign(document.createElement('canvas'), { width: 32, height: 18 });
    const g = c.getContext('2d', { willReadFrequently: true });
    v.currentTime = v.duration - 1;
    await new Promise((r) => v.addEventListener('seeked', r, { once: true }));
    let darkest = 255;
    let looped = false;
    const end = performance.now() + 3000;
    while (performance.now() < end) {
      g.drawImage(v, 0, 0, 32, 18);
      const d = g.getImageData(0, 0, 32, 18).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
      darkest = Math.min(darkest, sum / (32 * 18 * 3));
      looped ||= v.currentTime < 5;
      await new Promise(requestAnimationFrame);
    }
    return { looped, darkest, paused: v.paused };
  });
  check(`${label} video loops without a black frame`, loop.looped && !loop.paused && loop.darkest > 60, JSON.stringify(loop));
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await page.goto(at('/'));
  await page.locator('[data-feature-media]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const still = await page.locator('[data-feature-media] > video').evaluate((v) => v.paused && !!v.poster);
  await page.locator('[data-feature-media] [data-toggle]').click();
  await page.waitForTimeout(800);
  check('Reduced motion: the video waits for the play button', still && !(await page.locator('[data-feature-media] > video').evaluate((v) => v.paused)));
  await page.close();
}

// 14. Video dialog -----------------------------------------------------------
for (const home of ['/', '/ar/']) for (const [width, height, touch] of [[1440, 900, false], [768, 1024, true], [390, 844, true], [844, 390, true]]) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  const label = `${home} ${width}x${height}`;
  await page.goto(at(home), { waitUntil: 'networkidle' });
  const root = page.locator('[data-feature-media]');
  const dialog = root.locator('dialog');
  await page.evaluate(() => scrollTo({ top: document.querySelector('[data-feature-media]').getBoundingClientRect().top + scrollY - 60, behavior: 'instant' }));
  await page.waitForTimeout(1800);
  const read = () => page.evaluate(() => {
    const d = document.querySelector('[data-lightbox]');
    const [small, large] = ['[data-feature-media] > video', '[data-lightbox] video'].map((q) => document.querySelector(q));
    const r = large.getBoundingClientRect();
    const x = d.querySelector('[data-close]').getBoundingClientRect();
    const s = getComputedStyle(d);
    return { open: d.open, y: scrollY, layout: document.querySelector('.key-features__text').getBoundingClientRect().left, small: { paused: small.paused, muted: small.muted, loop: small.loop }, large: { paused: large.paused, muted: large.muted, volume: large.volume, t: large.currentTime, controls: large.controls, audio: large.webkitAudioDecodedByteCount > 0 }, w: r.width, h: r.height, dx: r.left + r.width / 2 - innerWidth / 2, dy: r.top + r.height / 2 - innerHeight / 2, radius: getComputedStyle(large).borderRadius, blur: s.backdropFilter, x: { right: x.right - r.right, top: x.top, below: x.bottom - r.top, w: x.width }, focusInside: d.contains(document.activeElement) };
  });
  const before = await read();
  const icon = root.locator('[data-open] span');
  const opacity = () => icon.evaluate((e) => Number(getComputedStyle(e).opacity));
  const idle = await opacity();
  const open = async () => {
    const b = await root.boundingBox();
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 3];
    if (touch) return page.touchscreen.tap(x, y);
    await page.mouse.move(x, y);
    await page.waitForTimeout(300);
    return page.mouse.click(x, y);
  };
  await open();
  if (!touch) await page.mouse.move(5, 5);
  await page.waitForTimeout(80);
  const midway = await dialog.evaluate((e) => Number(getComputedStyle(e).opacity));
  await page.waitForTimeout(1200);
  const o = await read();
  await page.screenshot({ path: path.join(shots, `lightbox${home.replaceAll('/', '_')}${width}.png`) });
  const want = Math.min(960, width * 0.8, ((height - 128) * 16) / 9);
  check(`${label} click opens a centred, uncropped dialog of ${Math.round(want)}px, faded in`, o.open && Math.abs(o.w - want) < 1 && Math.abs(o.w / o.h - 16 / 9) < 0.01 && Math.abs(o.dx) < 1 && Math.abs(o.dy) < 1 && o.radius === '16px' && o.blur.includes('blur') && midway < 1, JSON.stringify({ o, midway }));
  check(`${label} dialog plays from the start with sound and controls; the inline video pauses`, !before.small.paused && o.small.paused && !o.large.paused && !o.large.muted && o.large.volume === 1 && o.large.audio && o.large.controls && o.large.t > 0.3 && o.large.t < 2.5 && o.focusInside, JSON.stringify(o));
  check(`${label} close button sits at the top right, on screen; page does not move`, Math.abs(o.x.right) < 1 && o.x.top >= 0 && o.x.below <= 0 && o.x.w >= 44 && o.y === before.y && Math.abs(o.layout - before.layout) < 1, JSON.stringify(o));
  const wrong = [];
  for (const way of ['button', 'outside', 'Escape']) {
    if (way !== 'button') {
      await open();
      await page.waitForTimeout(900);
      const again = await read();
      if (!again.open || again.large.t > 2 || again.large.paused) wrong.push(`${way}: reopen ${JSON.stringify(again.large)}`);
    }
    if (way === 'button') await dialog.locator('[data-close]').click();
    else if (way === 'Escape') await page.keyboard.press('Escape');
    else if (touch) await page.touchscreen.tap(12, height / 2);
    else await page.mouse.click(12, height / 2);
    const now = await read();
    await page.waitForTimeout(900);
    const after = await read();
    if (now.open || !now.large.paused || after.y !== before.y || after.small.paused || !after.small.muted || !after.small.loop || (await dialog.isVisible())) wrong.push(`${way}: ${JSON.stringify({ now, after })}`);
  }
  check(`${label} X, a click outside and Escape stop the sound, keep the scroll position and resume the inline video`, !wrong.length, wrong.join('\n      '));
  if (!touch) {
    await page.mouse.move(5, 5);
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForTimeout(300);
    const off = await opacity();
    await root.hover({ position: { x: 100, y: 100 } });
    await page.waitForTimeout(300);
    check(`${label} expand icon appears on hover`, off === 0 && idle === 0 && (await opacity()) === 1);
    await page.keyboard.press('Tab');
    await root.locator('[data-open]').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    const viaKeys = (await read()).open;
    // Dragging from the video to the backdrop, as with a volume slider, must not close it.
    await page.mouse.move(720, 450);
    await page.mouse.down();
    await page.mouse.move(20, 450);
    await page.mouse.up();
    const kept = (await read()).open;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    check(`${label} dialog works from the keyboard, survives a drag off the video and returns focus`, viaKeys && kept && (await root.locator('[data-open]').evaluate((e) => e === document.activeElement)));
  } else check(`${label} expand icon is visible on touch screens`, idle === 1);
  await context.close();
}

{
  // Headless Chrome hides scroll bars; this one shows them, as on a desktop.
  const desktop = await chromium.launch({ channel: process.env.QA_BROWSER || 'chrome', ignoreDefaultArgs: ['--hide-scrollbars'] });
  for (const home of ['/', '/ar/']) {
    const page = await desktop.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(at(home), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.querySelector('[data-feature-media]').scrollIntoView({ block: 'center', behavior: 'instant' }));
    const read = () => page.evaluate(() => ({ bar: innerWidth - document.documentElement.clientWidth, left: ['.key-features__text', '.site-header__cta', '.feature-media'].map((q) => document.querySelector(q).getBoundingClientRect().left).join() }));
    const before = await read();
    await page.locator('[data-open]').click();
    await page.waitForTimeout(400);
    const open = await read();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    const after = await read();
    check(`${home} page does not shift when the dialog hides the scroll bar`, before.bar > 0 && open.bar === 0 && before.left === open.left && before.left === after.left, JSON.stringify({ before, open, after }));
    await page.close();
  }
  await desktop.close();
}

// 15. Section order, final CTA, news cards, AI gap, Who We Are -----------------
for (const prefix of ['', '/ar']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const label = prefix || '/en';
  const go = (p) => page.goto(at(prefix + p), { waitUntil: 'networkidle' });
  await go('/');
  const order = await page.evaluate(() => {
    const want = ['.home-hero', '.intro', '.key-features', '#workflow', '#platform', '.supports', '.ai-access', '.connect', '.network', '.testimonials', '.news', '.cta'];
    const main = [...document.querySelector('main').children].filter((e) => e.matches('section, div'));
    const got = main.map((e) => want.findIndex((q) => e.matches(q) || (!q.includes('intro') && e.querySelector(q))));
    return { got, footer: !!document.querySelector('main ~ footer') };
  });
  check(`${label} Home sections follow the approved order`, order.footer && order.got.length === 12 && order.got.every((v, i) => v === i || (i === 1 && v === -1)), JSON.stringify(order));

  const cta = [];
  for (const p of ['/', '/ai/', '/who-we-are/']) {
    await go(p);
    cta.push(await page.locator('.cta').evaluate((e) => getComputedStyle(e).backgroundColor + getComputedStyle(e.querySelector('.button')).backgroundColor));
  }
  check(`${label} every final CTA uses Background/Brand Soft with the same button`, cta.every((c) => c === 'rgb(239, 233, 246)rgb(113, 80, 149)'), cta.join());

  await go('/');
  const cards = [];
  for (const [width, title] of [[1440, ''], [1024, ''], [768, ''], [390, ''], [1440, 'A much longer title that needs several lines on a card of this width, so that every other card has to follow it']]) {
    await page.setViewportSize({ width, height: 900 });
    if (title) await page.locator('.blog-card h3 a').nth(1).evaluate((e, t) => (e.textContent = t), title);
    await page.waitForTimeout(150);
    const m = await page.locator('.blog-card').evaluateAll((all) => all.map((c) => {
      const top = c.getBoundingClientRect().top;
      const y = (q) => Math.round((c.querySelector(q).getBoundingClientRect().top - top) * 10) / 10;
      const h3 = c.querySelector('h3');
      // Counts lines: Arabic descenders pass the line box, so scrollHeight would report false clipping.
      const lines = (e) => {
        const range = document.createRange();
        range.selectNodeContents(e);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      };
      return { rows: [y('[data-tag]'), y('.blog-card__calendar'), y('time'), y('h3'), y('.blog-card__more')].join(), height: c.offsetHeight, two: h3.offsetHeight >= 2 * parseFloat(getComputedStyle(h3).lineHeight) - 0.5, clipped: getComputedStyle(h3).overflow !== 'visible' || lines(h3) * parseFloat(getComputedStyle(h3).lineHeight) > h3.offsetHeight + 1, inside: c.querySelector('.blog-card__more').getBoundingClientRect().bottom <= c.getBoundingClientRect().bottom - 20, radius: getComputedStyle(c).borderRadius };
    }));
    if (new Set(m.map((c) => c.rows)).size > 1 || m.some((c) => !c.two || c.clipped || !c.inside || c.radius !== '16px' || c.height !== (width < 768 ? 440 : 536))) cards.push(`${width}${title && ' long title'} ${JSON.stringify(m)}`);
  }
  check(`${label} news cards: tags, dates, titles and links line up, also with a long title; card size unchanged`, !cards.length, cards.join('\n      '));

  const gaps = [];
  for (const [width, want] of [[1440, 144], [1024, 144], [768, 96], [390, 64]]) {
    await page.setViewportSize({ width, height: 900 });
    await go('/ai/');
    const g = await page.evaluate(() => {
      // Visible edges: the results image is inset in its section.
      const box = (q) => { const r = [...document.querySelectorAll(q)].map((e) => e.getBoundingClientRect()); return [Math.min(...r.map((x) => x.top)), Math.max(...r.map((x) => x.bottom))]; };
      const b = [box('.ai-hero'), box('.supported li, .supported h2, .supported .eyebrow'), box('.steps li, .steps h2, .steps .section-heading'), box('.results__media, .results__text'), box('.cta'), box('footer')];
      if (innerWidth >= 1024) b[3] = box('.results__media');
      return { gaps: b.slice(1).map((x, i) => Math.round(x[0] - b[i][1])), top: document.querySelector('.steps ol li').getBoundingClientRect().top - document.querySelector('.steps .section-heading').getBoundingClientRect().top };
    });
    if (g.gaps.some((x) => Math.abs(x - want) > 1) || (width >= 1024 && Math.abs(g.top) > 1)) gaps.push(`${width} ${JSON.stringify(g)}`);
  }
  check(`${label} AI: every section gap is 144px (96 tablet, 64 phone); heading level with Step 1`, !gaps.length, gaps.join());

  const uneven = [];
  for (const width of [1440, 1200, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await go('/who-we-are/');
    const cols = await page.locator('.approach li').evaluateAll((all) => all.map((e) => { const [h, p] = [...e.children].map((c) => c.getBoundingClientRect()); return { h: h.top, p: p.top, end: h.bottom, w: Math.round(e.getBoundingClientRect().width) }; }));
    const size = width >= 1200 ? 4 : width >= 768 ? 2 : 1;
    for (let i = 0; i < 4; i += size) {
      const row = cols.slice(i, i + size);
      const gap = row[0].p - Math.max(...row.map((c) => c.end));
      if (Math.abs(gap - 16) > 0.6 || row.some((c) => Math.abs(c.h - row[0].h) > 0.6 || Math.abs(c.p - row[0].p) > 0.6 || c.w !== cols[0].w)) uneven.push(`${width} ${JSON.stringify(row)}`);
    }
  }
  check(`${label} Who We Are columns: headings level, descriptions level, 16px below the tallest heading, equal widths`, !uneven.length, uneven.join('\n      '));

  await page.setViewportSize({ width: 1440, height: 900 });
  await go('/who-we-are/');
  const about = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const r = (s) => q(s).getBoundingClientRect();
    const c = (s, p = 'color') => getComputedStyle(q(s))[p];
    const li = [...document.querySelectorAll('.approach li')].map((e) => e.getBoundingClientRect());
    return {
      colours: [c('.story', 'backgroundColor'), c('.direction', 'backgroundColor'), c('.approach li', 'backgroundColor'), c('.story h2'), c('.story .section-heading__lead'), c('.approach li p'), c('.direction .eyebrow'), c('.direction dl > div', 'borderBottomColor'), c('.about-hero h1')].join(' '),
      gaps: [r('.story').top - r('.about-hero').bottom, r('.direction').top - r('.story').bottom, r('.approach').top - r('.direction').bottom, r('.cta').top - r('.approach').bottom, r('footer').top - r('.cta').bottom].map(Math.round).join(),
      lead: ['.about-hero', '.story', '.approach'].map((s) => Math.round(r(`${s} :is(.section-heading__lead, p.text-lead)`).top - r(`${s} :is(h1, h2)`).bottom)).join(),
      cards: [li[0].width, Math.abs(li[1].left - li[0].left) - li[0].width, parseFloat(getComputedStyle(q('.approach li')).paddingTop), parseFloat(getComputedStyle(q('.approach li')).paddingLeft)].map(Math.round).join(),
      values: Math.round(Math.abs(r('.direction dt').left + (document.dir === 'rtl' ? r('.direction dt').width : 0) - (r('.direction dd').left + (document.dir === 'rtl' ? r('.direction dd').width : 0)))),
      heights: ['.about-hero', '.story', '.direction', '.approach'].map((s) => Math.round(r(s).height)).join(),
    };
  });
  const white = 'rgba(0, 0, 0, 0)';
  const ok = about.colours === [white, 'rgb(249, 248, 250)', white, 'rgb(26, 10, 46)', 'rgb(107, 114, 128)', 'rgb(107, 114, 128)', 'rgb(155, 89, 182)', 'rgb(214, 214, 214)', 'rgb(250, 250, 250)'].join(' ') && about.gaps === '75,75,75,75,75' && about.lead === '24,24,24' && about.cards === '261,32,24,16' && about.values === 236;
  check(`${label} Who We Are matches the colours and spacing of frame 481:3636`, ok && (prefix || about.heights === '796,413,603,652'), JSON.stringify(about));
  await page.close();
}

await browser.close();
server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
