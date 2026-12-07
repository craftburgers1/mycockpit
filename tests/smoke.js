// Smoke test: node tests/smoke.js [baseUrl]  (serve the repo first, e.g. python3 -m http.server 8080)
const { chromium } = require('playwright');
const assert = require('assert');
const mock = require('./mock');
const BASE = process.argv[2] || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const open = async (opts, url = BASE) => {
    const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], ...opts });
    await mock(ctx); // font CDN and quote APIs are mocked: see tests/mock.js
    await ctx.addInitScript(() => localStorage.setItem('mycockpit.guide', '1')); // the first-visit guide has its own test (tests/v12.js)
    const page = await ctx.newPage();
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url); await page.waitForSelector('.tab');
    return { ctx, page };
  };
  const shot = (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });
  const ids = page => page.$$eval('.card', els => els.map(e => e.dataset.id));
  const noOverflow = async page => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
  const clipped = page => page.$$eval('.card', els => els.filter(e => e.querySelector('.card-b').scrollHeight > e.querySelector('.card-b').clientHeight + 1).map(e => e.dataset.id));

  // ---- mobile 390, light ----
  let { ctx, page } = await open({ viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true, isMobile: true });
  assert.equal((await ids(page)).length, 5, 'five presets on first run');
  await noOverflow(page); assert.deepEqual(await clipped(page), [], 'clipped cards (mobile)');
  await page.waitForTimeout(900); await shot(page, 'm-light-cockpit');

  // edit mode + move buttons
  await page.click('#btn-edit');
  let before = await ids(page);
  await page.click(`.card[data-id="${before[1]}"] [data-act=up]`);
  let after = await ids(page);
  assert.equal(after[0], before[1], 'move up');
  await page.click(`.card[data-id="${before[1]}"] [data-act=down]`);
  assert.deepEqual(await ids(page), before, 'move down');
  await page.waitForTimeout(600); await shot(page, 'm-light-editing');

  // edit a widget
  await page.click('.card[data-id="preset-store"] [data-act=edit]');
  await page.fill('#sheet [name=title]', '테스트 <b>매장</b>');
  await page.fill('#sheet [name=goal]', '1870000');
  await shot(page, 'm-light-editor');
  await page.click('#sheet button.primary');
  assert.equal(await page.textContent('.card[data-id="preset-store"] h3'), '테스트 <b>매장</b>', 'edit title, escaped');
  assert.equal(await page.$('.card h3 b'), null, 'no HTML injection');
  assert.equal(await page.textContent('.card[data-id="preset-store"] .badge'), '목표 달성');

  // delete
  await page.click('.card[data-id="preset-subs"] [data-act=del]');
  await page.click('#ask button[value=yes]'); await page.waitForTimeout(200);
  assert.equal((await ids(page)).length, 4, 'delete');
  await page.click('#btn-edit');

  // streak tick
  const v0 = await page.textContent('.card[data-id="preset-routine"] [data-i="0"] .v .num');
  await page.click('.card[data-id="preset-routine"] [data-i="0"]');
  assert.equal(+(await page.textContent('.card[data-id="preset-routine"] [data-i="0"] .v .num')), +v0 + 1, 'streak tick');

  // touch long-press drag
  await page.evaluate(() => scrollTo(0, 0));
  before = await ids(page);
  const cdp = await ctx.newCDPSession(page);
  const box = async id => page.locator(`.card[data-id="${id}"] .card-h`).boundingBox();
  const a = await box(before[0]), b = await page.locator(`.card[data-id="${before[1]}"]`).boundingBox();
  const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await tp('touchStart', a.x + 20, a.y + 10); await page.waitForTimeout(500);
  for (let i = 1; i <= 8; i++) { await tp('touchMove', a.x + 20, a.y + 10 + (b.y + b.height / 2 - a.y) * i / 8); await page.waitForTimeout(40); }
  await tp('touchEnd'); await page.waitForTimeout(500);
  assert.notDeepEqual(await ids(page), before, 'long-press drag reorders');

  // gallery: re-add preset, custom cockpit
  await page.click('[data-tab=gallery]'); await page.waitForTimeout(700); await shot(page, 'm-light-gallery'); await noOverflow(page);
  await page.click('[data-preset=subs]');
  assert.equal(await page.getAttribute('[data-preset=subs]', 'aria-pressed'), 'true', 'gallery add');
  await page.click('[data-preset=market]'); await page.click('[data-preset=market]'); // remove then add
  await page.click('[data-act=new]');
  await page.fill('#sheet [name=title]', '커피 예산');
  await page.click('#sheet [data-emoji="☕"]');
  await page.fill('#sheet [name=goal]', '100000'); await page.fill('#sheet [name=unit]', '원');
  await page.fill('#sheet [name=ml]', '사용'); await page.fill('#sheet [name=mv]', '42000');
  await page.check('#sheet [name=accent][value=orange]', { force: true });
  await page.click('#sheet button.primary');
  assert((await page.textContent('#grid')).includes('커피 예산'), 'custom cockpit'); assert((await page.textContent('#grid')).includes('42%'));

  // AI tab: export copy -> reset -> import paste
  await page.click('[data-tab=ai]'); await page.click('.dev > summary'); await page.waitForTimeout(700); await shot(page, 'm-light-ai'); await noOverflow(page);
  await page.click('[data-act=exp-copy]');
  const exported = await page.evaluate(() => navigator.clipboard.readText());
  const n = JSON.parse(exported).cockpits.length; assert.equal(n, 6, 'export count');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=exp-file]')]);
  assert(/^mycockpit-.*\.json$/.test(dl.suggestedFilename()), 'export file');
  await page.click('[data-act=exp-url]');
  const shareUrl = await page.evaluate(() => navigator.clipboard.readText());
  await page.click('#cp-spec'); assert((await page.evaluate(() => navigator.clipboard.readText())).endsWith('ai-agent.txt'), 'copy spec url');
  await page.fill('#imp', '{"id":"preset-store","metrics":[{"label":"오늘 매출","value":999}]}');
  await page.click('[data-act=import]');
  assert((await page.textContent('.card[data-id="preset-store"]')).includes('999'), 'partial update by id');
  await page.click('[data-tab=ai]'); await page.click('.dev > summary');
  await page.fill('#imp', 'not json'); await page.click('[data-act=import]');
  assert.equal(await page.textContent('#toast'), '올바른 콕핏 JSON이 아니에요', 'bad import rejected');
  await page.setInputFiles('#impfile', { name: 'w.json', mimeType: 'application/json', buffer: Buffer.from('[{"type":"stat","title":"파일 위젯","size":"small","metrics":[{"label":"방문","value":321,"delta":-2}],"accent":"javascript:x","icon":"<img>"}]') });
  await page.waitForSelector('.card:has-text("파일 위젯")');
  assert.equal((await ids(page)).length, 7, 'file import');

  // settings: language, theme, reset
  await page.click('[data-tab=settings]');
  await page.click('[data-set=lang][data-v=en]');
  assert.equal(await page.textContent('[data-tab=settings] span'), 'Settings'); 
  await page.click('[data-set=lang][data-v=ja]'); assert.equal(await page.textContent('[data-tab=settings] span'), '設定');
  await page.click('[data-set=theme][data-v=dark]');
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(0, 0, 0)', 'dark theme');
  await page.waitForTimeout(600); await shot(page, 'm-dark-settings-ja');
  await page.reload(); await page.waitForSelector('.tab');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'ja', 'lang persisted');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'theme persisted');
  await page.click('[data-tab=cockpit]');
  assert.equal((await ids(page)).length, 7, 'cockpits persisted');
  assert((await page.textContent('.card[data-id="preset-routine"] h3')).includes('ルーティン'), 'preset relabelled');
  await page.waitForTimeout(900); await shot(page, 'm-dark-cockpit-ja'); await noOverflow(page);
  assert.deepEqual(await clipped(page), [], 'clipped cards (ja)');
  await page.click('[data-tab=settings]');
  await page.click('[data-act=reset]'); await page.click('#ask button[value=yes]'); await page.waitForTimeout(200);
  assert.equal((await ids(page)).length, 5, 'reset'); assert.equal(await page.evaluate(() => document.documentElement.lang), 'ko');
  await ctx.close();

  // ---- URL injection ----
  ({ ctx, page } = await open({ viewport: { width: 390, height: 844 } }, shareUrl));
  await page.waitForSelector('#ask[open]'); await page.click('#ask button[value=yes]'); await page.waitForTimeout(200);
  assert((await page.textContent('#grid')).includes('커피 예산'), 'url inject'); assert(!page.url().includes('cockpit='), 'param stripped');
  await ctx.close();

  // ---- keyboard ----
  ({ ctx, page } = await open({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }));
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); // focus order: help, then Edit
  assert(await page.evaluate(() => document.body.classList.contains('editing')), 'keyboard toggles edit');
  await page.click('#btn-edit');
  assert.equal(await page.$$eval('button', bs => bs.filter(b => !b.textContent.trim() && !b.getAttribute('aria-label')).length), 0, 'buttons labelled');

  // ---- desktop 1440, dark (auto) + mouse drag ----
  await noOverflow(page); assert.deepEqual(await clipped(page), [], 'clipped cards (desktop)');
  assert((await page.locator('#grid').boundingBox()).width <= 1100, 'max width 1100');
  await page.waitForTimeout(900); await shot(page, 'd-dark-cockpit');
  before = await ids(page);
  const s = await page.locator(`.card[data-id="${before[0]}"] .card-h`).boundingBox(), d = await page.locator(`.card[data-id="${before[3]}"]`).boundingBox();
  await page.mouse.move(s.x + 30, s.y + 10); await page.mouse.down();
  await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2, { steps: 12 }); await page.waitForTimeout(350);
  await page.mouse.move(d.x + d.width / 2 + 4, d.y + d.height / 2, { steps: 2 }); await page.mouse.up(); await page.waitForTimeout(500);
  after = await ids(page);
  assert.notDeepEqual(after, before, 'mouse drag reorders');
  await page.reload(); await page.waitForSelector('.card'); assert.deepEqual(await ids(page), after, 'order persisted');
  for (const t of ['gallery', 'ai', 'settings']) { await page.click(`[data-tab=${t}]`); await page.waitForTimeout(700); await noOverflow(page); await shot(page, 'd-dark-' + t); }
  await ctx.close();
  ({ ctx, page } = await open({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' }));
  await page.waitForTimeout(900); await shot(page, 'd-light-cockpit');
  ({ ctx, page } = await open({ viewport: { width: 360, height: 740 }, colorScheme: 'light', isMobile: true, hasTouch: true }));
  await noOverflow(page); assert.deepEqual(await clipped(page), [], 'clipped cards (360)'); await page.waitForTimeout(900); await shot(page, 'm360-light-cockpit');

  // ---- PWA: service worker + offline ----
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(800);
  await page.context().setOffline(true); await page.reload(); await page.waitForSelector('.card');
  assert.equal((await ids(page)).length, 5, 'works offline');
  const man = await (await page.context().request.get(BASE + 'manifest.webmanifest').catch(() => null));
  await browser.close();
  const real = errors.filter(e => !/ERR_INTERNET_DISCONNECTED/.test(e)); // offline reload revalidation is expected to fail
  assert.deepEqual(real, [], 'console errors');
  console.log('OK: all smoke checks passed, console errors 0');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
