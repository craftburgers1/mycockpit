// v1.2 checks: first-visit guide, AI agent job status, AI tab layout. node tests/v12.js [baseUrl]
const { chromium } = require('playwright');
const assert = require('assert');
const mock = require('./mock');
const BASE = process.argv[2] || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS;

(async () => {
  const browser = await chromium.launch();
  const errors = [], failed = [];
  const open = async (opts, url = BASE) => {
    const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], ...opts });
    await mock(ctx);
    const page = await ctx.newPage();
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', e => errors.push(String(e)));
    page.on('requestfailed', r => failed.push(r.url()));
    await page.goto(url); await page.waitForSelector('.tab'); await page.waitForTimeout(300);
    return { ctx, page };
  };
  const shot = (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });
  const txt = (page, sel) => page.textContent(sel);
  const clip = () => page.evaluate(() => navigator.clipboard.readText());
  const noOverflow = async (page, sel) => assert(await page.evaluate(s => { const e = s ? document.querySelector(s) : document.documentElement; return e.scrollWidth <= e.clientWidth; }, sel), 'horizontal overflow ' + (sel || 'page'));
  const clipped = page => page.$$eval('.card', els => els.filter(e => e.querySelector('.card-b').scrollHeight > e.querySelector('.card-b').clientHeight + 1).map(e => e.dataset.id || e.textContent.slice(0, 20)));
  const store = page => page.evaluate(() => JSON.parse(localStorage.getItem('mycockpit.v1')));
  const M = '.card[data-id]:has-text("무신사")';

  // ---- first visit: guide opens by itself; no developer words on it ----
  let { ctx, page } = await open({ viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true, isMobile: true });
  await page.waitForSelector('#guide[open]');
  const g = await txt(page, '#guide');
  for (const w of ['도화지', 'AI 에이전트', '6시간마다 체크 중', '14회차', '변동 없음', '무엇이든 꽂을 수 있는', '3단계']) assert(g.includes(w), 'guide says: ' + w);
  for (const w of ['JSON', 'base64', 'localStorage', 'sparkline', 'ring', 'gauge', 'countdown', 'sanitize']) assert(!g.includes(w), 'no developer word: ' + w);
  assert.equal(await page.$$eval('#guide .pv', e => e.length), 3, 'three live preview cards'); assert.equal(await page.$$eval('#guide .steps li', e => e.length), 3);
  // first screen (no scrolling) already shows headline, a live example and the action buttons
  const inView = sel => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, sel);
  assert(await inView('#guide h2') && await inView('#guide .pv') && await inView('#guide footer'), 'first screen holds the essentials');
  await noOverflow(page, '#guide'); assert.deepEqual(await clipped(page), [], 'clipped preview/cards');
  await page.waitForTimeout(600); await shot(page, 'v12-onboarding');
  await page.click('#guide footer [data-copy]'); const say = await clip();
  assert(say.includes('ai-agent.txt') && say.includes(BASE + '?cockpit=') && say.includes('무신사'), 'one-shot prompt has spec URL, app URL and an example');
  assert((await txt(page, '#toast')).includes('복사'), 'copy feedback'); assert(await page.evaluate(() => document.querySelector('#toast').matches(':popover-open')), 'toast shows above the sheet');
  await page.click('#guide .steps [data-copy]'); assert((await clip()).endsWith('ai-agent.txt'), 'step 1 copies the AI link');
  const before = (await store(page)).cockpits;
  await page.click('#guide footer [data-act=gclose]'); await page.waitForTimeout(150);
  assert.equal(await page.$('#guide[open]'), null); assert.deepEqual((await store(page)).cockpits, before, 'closing changes no cockpits');
  await page.reload(); await page.waitForSelector('.tab'); await page.waitForTimeout(300);
  assert.equal(await page.$('#guide[open]'), null, 'does not auto-open again');
  await page.tap('#btn-help'); await page.waitForSelector('#guide[open]'); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  await page.click('[data-tab=settings]'); await page.click('[data-act=guide]'); await page.waitForSelector('#guide[open]', {}), 'settings reopens';

  // ---- try the example: adds the agent cockpit and goes to the cockpit tab ----
  await page.click('#guide [data-act=gtry]'); await page.waitForTimeout(700);
  assert.equal(await page.$('#guide[open]'), null); assert.equal(await page.getAttribute('[data-tab=cockpit]', 'aria-current'), 'page');
  assert.equal(await txt(page, '#toast'), '예시 콕핏을 추가했어요. 눌러 보세요');
  const mc = await txt(page, M);
  assert(mc.includes('6시간마다 체크 중 · 14회차') && mc.includes('변동 없음') && mc.includes('다음 확인') && mc.includes('예시'), 'live agent card');
  assert(await page.$(M + ' .ag .dot.live'), 'blinking live dot'); assert.deepEqual(await clipped(page), [], 'clipped cards');
  await page.click('[data-tab=ai]'); await page.click('.easy [data-act=gtry]'); await page.waitForTimeout(300);
  assert.equal((await store(page)).cockpits.filter(c => c.preset === 'musinsa').length, 1, 'example is added only once');
  await page.tap(M + ' .card-h'); await page.waitForSelector('#detail[open]');
  const d = await txt(page, '#detail');
  assert(d.includes('최근 확인 이력') && d.includes('▼ 3,000원 내렸어요') && d.includes('예시 데이터입니다') && d.includes('목표 가격'), 'detail: history, sample note, all metrics');
  assert.equal(await page.$$eval('#detail .hist .r', e => e.length), 4);
  const link = await page.$eval('#detail a.btn', a => [a.textContent, a.href, a.target, a.rel]);
  assert(link[0].includes('상품 페이지 열기') && link[1].startsWith('https://www.musinsa.com/') && link[2] === '_blank' && link[3].includes('noopener'), 'product page button');
  await noOverflow(page, '#detail'); await page.waitForTimeout(500); await shot(page, 'v12-agent-detail'); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  await page.evaluate(() => document.querySelector('.card[data-id]:last-child').scrollIntoView({ block: 'center' })); await page.waitForTimeout(300); await shot(page, 'v12-agent-card');

  // ---- an agent pushes an update through a ?cockpit= link (same id): status changes, strings stay text ----
  const id = (await store(page)).cockpits.find(c => c.preset === 'musinsa').id;
  const upd = { id, agent: { status: 'alert', intervalSec: 21600, checkCount: 15, lastCheckAt: new Date().toISOString(), nextCheckAt: 'nope', subtitle: '<img src=x onerror=alert(1)>가격 내림', bogus: 1, history: [{ at: 'bad', note: 'x' }, { at: new Date().toISOString(), note: '▼ 2,000원' }] },
    metrics: [{ label: '무신사 니트', value: 37900, note: '▼ 2,000원 내렸어요', hack: '<script>' }] };
  await page.goto(BASE + '?cockpit=' + Buffer.from(JSON.stringify(upd)).toString('base64url')); await page.waitForSelector('#ask[open]');
  assert.equal(await page.$('#guide[open]'), null); await page.click('#ask button[value=yes]'); await page.waitForTimeout(400);
  const a = (await store(page)).cockpits.find(c => c.id === id);
  assert.deepEqual(Object.keys(a.agent).sort(), ['checkCount', 'history', 'intervalSec', 'lastCheckAt', 'status', 'subtitle'], 'agent fields are whitelisted, bad dates dropped');
  assert.equal(a.agent.history.length, 1); assert.equal(a.metrics[0].hack, undefined); assert.equal(a.url, 'https://www.musinsa.com/search/goods?keyword=%EB%8B%88%ED%8A%B8', 'partial update keeps the link');
  const uc = await txt(page, `.card[data-id="${id}"]`); assert(uc.includes('15회차') && uc.includes('알림') && uc.includes('37,900') && uc.includes('<img'), 'card shows the update, markup as text');
  assert.equal(await page.$('.card img, #detail img'), null, 'no injection');
  // v1 / v1.1 JSON without the new fields is unchanged by the sanitizer
  const old = (await store(page)).cockpits.find(c => c.preset === 'market'); assert(!('agent' in old) && old.metrics.every(m => !('note' in m)), 'older widgets gain nothing');

  // ---- AI tab: easy part on top, developer part folded ----
  await page.click('[data-tab=ai]'); await page.waitForTimeout(600);
  assert.equal(await page.$eval('.dev', e => e.open), false, 'developer section folded');
  const top = await page.$eval('.easy', e => e.innerText);
  for (const w of ['JSON', 'base64', 'sparkline']) assert(!top.includes(w), 'easy part has no ' + w); assert(top.includes('내 AI에게 일 시키기'));
  assert(!(await page.isVisible('#imp')), 'import box hidden until opened');
  await page.click('#cp-say'); assert.equal(await clip(), say); await page.click('#cp-spec'); assert((await clip()).endsWith('ai-agent.txt'));
  await noOverflow(page); await shot(page, 'v12-ai-tab');
  await page.click('.dev > summary'); assert(await page.isVisible('#imp') && await page.isVisible('table.spec'), 'developer details open'); assert((await txt(page, '.dev')).includes('AI 작업 현황'));
  await noOverflow(page);

  // ---- language switch: guide and agent card in en / ja ----
  await page.click('[data-tab=gallery]'); assert((await txt(page, '#view')).includes('무신사 가격 추적 (AI 에이전트 예시)'), 'gallery preset');
  await page.click('[data-tab=settings]'); await page.click('[data-set=lang][data-v=en]'); await page.click('[data-act=guide]');
  let e = await txt(page, '#guide'); assert(e.includes('your own canvas') && e.includes('Every 6h, checking · check #14') && e.includes('Three steps'), 'English guide'); await noOverflow(page, '#guide');
  assert.deepEqual(await clipped(page), [], 'clipped (en)'); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  await page.click('[data-set=lang][data-v=ja]'); await page.click('[data-act=guide]');
  e = await txt(page, '#guide'); assert(e.includes('自分だけのキャンバス') && e.includes('6時間ごとにチェック中 · 14回目'), 'Japanese guide'); await noOverflow(page, '#guide');
  assert.deepEqual(await clipped(page), [], 'clipped (ja)'); await page.keyboard.press('Escape');
  await ctx.close();

  // ---- existing user (has data, never saw the guide): guide shows once, data untouched; dark 390 ----
  ({ ctx, page } = await open({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }));
  await page.waitForSelector('#guide[open]'); await page.waitForTimeout(600); await shot(page, 'v12-onboarding-dark');
  await page.evaluate(() => document.querySelector('#guide').scrollTo(0, 99999)); await page.waitForTimeout(300); await shot(page, 'v12-onboarding-dark-end');
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => localStorage.getItem('mycockpit.guide')), '1', 'Esc also counts as seen');
  await page.click('[data-tab=gallery]'); await page.click('[data-preset=musinsa]'); await page.click('[data-tab=cockpit]'); await page.waitForTimeout(500);
  assert.deepEqual(await clipped(page), [], 'clipped (dark)'); await noOverflow(page);
  // every size of an agent card stays inside its box
  for (const size of ['small', 'large']) {
    await page.evaluate(z => { const s = JSON.parse(localStorage.getItem('mycockpit.v1')); s.cockpits.find(c => c.preset === 'musinsa').size = z; localStorage.setItem('mycockpit.v1', JSON.stringify(s)); }, size);
    await page.reload(); await page.waitForSelector('.card'); await page.waitForTimeout(300); assert.deepEqual(await clipped(page), [], 'clipped agent card ' + size);
  }
  await ctx.close();
  ({ ctx, page } = await open({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' }));
  await page.waitForSelector('#guide[open]'); await noOverflow(page, '#guide'); await page.waitForTimeout(500); await shot(page, 'v12-d-onboarding');

  await browser.close();
  assert.deepEqual(errors, [], 'console errors'); assert.deepEqual(failed, [], 'failed requests');
  console.log('OK: v1.2 checks passed, console errors 0, failed requests 0');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
