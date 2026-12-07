// v1.1 checks: quotes, detail sheet, links, schema. node tests/v11.js [baseUrl]
const { chromium } = require('playwright');
const assert = require('assert');
const mock = require('./mock');
const BASE = process.argv[2] || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS;

(async () => {
  const browser = await chromium.launch();
  const errors = [], failed = [];
  let expectFail = false;
  const open = async (opts, init) => {
    const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], ...opts });
    const state = await mock(ctx);
    if (init) await ctx.addInitScript(init);
    await ctx.addInitScript(() => localStorage.setItem('mycockpit.guide', '1')); // the first-visit guide has its own test (tests/v12.js)
    const page = await ctx.newPage();
    page.on('console', m => m.type() === 'error' && !expectFail && errors.push(m.text()));
    page.on('pageerror', e => errors.push(String(e)));
    page.on('requestfailed', r => !expectFail && failed.push(r.url()));
    await page.goto(BASE); await page.waitForSelector('.tab'); await page.waitForTimeout(300);
    return { ctx, page, state };
  };
  const shot = (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });
  const txt = (page, sel) => page.textContent(sel);
  const card = id => `.card[data-id="${id}"]`;
  const noOverflow = async page => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
  const clipped = page => page.$$eval('.card', els => els.filter(e => e.querySelector('.card-b').scrollHeight > e.querySelector('.card-b').clientHeight + 1).map(e => e.dataset.id));
  const store = page => page.evaluate(() => JSON.parse(localStorage.getItem('mycockpit.v1')));

  let { ctx, page, state } = await open({ viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true, isMobile: true });

  // ---- quotes applied at start ----
  let mk = await txt(page, card('preset-market'));
  assert(mk.includes('5,273.8'), 'KOSPI from snapshot'); assert(mk.includes('1,319.85'), 'USD/KRW from Frankfurter, not the snapshot');
  assert(mk.includes('819.53'), 'JPY/KRW per 100 yen cross rate');
  assert(/\d{1,2}:\d{2} 기준/.test(await txt(page, card('preset-market') + ' .badge')), 'as-of badge');
  await page.waitForTimeout(700); await shot(page, 'v11-m-cockpit');

  // ---- detail: open by tap, Esc, outside tap, scroll lock, focus return ----
  await page.tap(card('preset-market') + ' .card-h');
  await page.waitForSelector('#detail[open]');
  assert(await page.evaluate(() => document.documentElement.classList.contains('lock')), 'scroll locked');
  assert.equal(await page.$$eval('#detail .dlist .r', e => e.length), 5, 'all metrics listed');
  assert((await txt(page, '#detail')).includes('지연'), 'stale chip');
  await page.waitForTimeout(500); await shot(page, 'v11-m-detail-market');
  await page.keyboard.press('Escape'); await page.waitForTimeout(100); // the dialog's close event is async
  assert.equal(await page.$('#detail[open]'), null, 'Esc closes');
  assert(!(await page.evaluate(() => document.documentElement.classList.contains('lock'))), 'scroll unlocked');
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.id), 'preset-market', 'focus returns to the card');
  await page.tap(card('preset-market') + ' .card-h'); await page.waitForSelector('#detail[open]');
  await page.mouse.click(8, 8); assert.equal(await page.$('#detail[open]'), null, 'outside tap closes');
  await page.tap(card('preset-market') + ' .card-h'); await page.waitForSelector('#detail[open]');
  await page.click('#detail [data-act=dclose]'); assert.equal(await page.$('#detail[open]'), null, 'close button');

  // edit mode: tap does not open detail
  await page.click('#btn-edit'); await page.tap(card('preset-market') + ' .card-h'); await page.waitForTimeout(150);
  assert.equal(await page.$('#detail[open]'), null, 'no detail in edit mode'); await page.click('#btn-edit');

  // ---- links ----
  await page.tap(card('preset-market') + ' .card-h'); await page.waitForSelector('#detail[open]');
  const links = await page.$$eval('#detail a.btn', as => as.map(a => ({ href: a.href, target: a.target, rel: a.rel, text: a.textContent })));
  assert.equal(links.length, 2); assert.equal(links[0].href, 'https://finance.naver.com/'); assert(links[0].text.includes('네이버 금융 열기'));
  for (const l of links) { assert(/^https?:\/\//.test(l.href)); assert.equal(l.target, '_blank'); assert(l.rel.includes('noopener') && l.rel.includes('noreferrer')); }

  // ---- refresh now: value and time change ----
  const t0 = await txt(page, '#dtime'), v0 = await txt(page, '#detail .dlist .r >> nth=0');
  await page.click('#detail [data-act=qrefresh]'); await page.waitForFunction(t => document.querySelector('#dtime')?.textContent !== t, t0);
  assert.notEqual(await txt(page, '#detail .dlist .r >> nth=0'), v0, 'value refreshed'); assert.equal(await txt(page, '#toast'), '시세를 갱신했어요');
  const good = await txt(page, '#detail .dlist .r >> nth=0');

  // ---- failure keeps the previous values and says so ----
  state.fail = true; expectFail = true;
  await page.click('#detail [data-act=qrefresh]'); await page.waitForFunction(() => document.querySelector('#toast').textContent.includes('갱신하지 못했어요'));
  assert.equal(await txt(page, '#detail .dlist .r >> nth=0'), good, 'previous value kept');
  assert(/시세 갱신 실패 · \d{1,2}:\d{2} 값/.test(await txt(page, '#dtime')), 'failure note with time');
  await shot(page, 'v11-m-detail-fail');
  await page.reload(); await page.waitForSelector('.card'); await page.waitForTimeout(500);
  assert((await txt(page, card('preset-market'))).includes(good.match(/[\d,]+\.\d+/)[0]), 'value survives reload while failing');
  assert((await txt(page, card('preset-market') + ' .badge')).includes('시세 갱신 실패'));
  state.fail = false; await page.waitForTimeout(300); expectFail = false;
  await page.reload(); await page.waitForSelector('.card'); await page.waitForTimeout(400);

  // ---- editor from detail: URL + label, javascript: rejected ----
  await page.tap(card('preset-store') + ' .card-h'); await page.waitForSelector('#detail[open]');
  assert.equal(await page.$('#detail [data-act=qrefresh]'), null, 'no refresh button on non-quote widget');
  await page.click('#detail [data-act=dedit]'); await page.waitForSelector('#sheet[open]');
  assert.equal(await page.inputValue('#sheet [name=url]'), 'https://dashboard.tossplace.com/');
  await page.fill('#sheet [name=url]', 'javascript:alert(1)'); await page.fill('#sheet [name=urlLabel]', '위험');
  await page.click('#sheet [data-act=addl]'); await page.fill('#sheet [name=ll]', '인텐트'); await page.fill('#sheet [name=lu]', 'intent://scan/#Intent;scheme=zxing;end');
  await page.click('#sheet button.primary'); await page.waitForTimeout(150);
  let st = (await store(page)).cockpits.find(c => c.id === 'preset-store');
  assert(!st.url && !st.links && !st.urlLabel, 'dangerous URLs are not stored'); assert((await txt(page, '#toast')).includes('http/https'));
  await page.tap(card('preset-store') + ' .card-h'); await page.waitForSelector('#detail[open]');
  assert.equal(await page.$('#detail a'), null, 'no link rendered');
  await page.click('#detail [data-act=dedit]');
  await page.fill('#sheet [name=url]', 'www.kiwoom.com'); await page.fill('#sheet [name=urlLabel]', '키움증권 열기');
  await page.click('#sheet [data-act=addl]'); await page.fill('#sheet [name=ll]', '<b>토스</b>'); await page.fill('#sheet [name=lu]', 'https://app.tossplace.com/"><script>x</script>');
  await page.click('#sheet button.primary'); await page.waitForTimeout(150);
  await page.tap(card('preset-store') + ' .card-h'); await page.waitForSelector('#detail[open]');
  const sl = await page.$$eval('#detail a.btn', as => as.map(a => [a.textContent, a.getAttribute('href')]));
  assert.deepEqual(sl[0], ['키움증권 열기 ↗', 'https://www.kiwoom.com/'], 'URL and label saved'); assert(sl[1][0].startsWith('<b>토스</b>'), 'label is text');
  assert.equal(await page.$('#detail a b, #detail script'), null, 'no injection');
  await page.click('#detail [data-act=dedit]');
  assert.equal(await page.inputValue('#sheet [name=url]'), 'https://www.kiwoom.com/'); assert.equal(await page.inputValue('#sheet [name=urlLabel]'), '키움증권 열기', 're-displayed');
  await shot(page, 'v11-m-editor'); await page.click('#sheet [data-act=close]');

  // ---- streak tick inside detail ----
  await page.tap(card('preset-routine') + ' .card-h'); await page.waitForSelector('#detail[open]');
  const s0 = +(await txt(page, '#detail [data-i="0"] .v .num'));
  await page.click('#detail [data-i="0"]'); assert.equal(+(await txt(page, '#detail [data-i="0"] .v .num')), s0 + 1, 'tick in detail');
  assert.equal(+(await txt(page, card('preset-routine') + ' [data-i="0"] .v .num')), s0 + 1, 'card follows'); await page.keyboard.press('Escape');
  // tapping a streak row on the card ticks, it does not open the detail
  await page.tap(card('preset-routine') + ' [data-i="1"]'); await page.waitForTimeout(100); assert.equal(await page.$('#detail[open]'), null);

  // ---- portfolio preset + custom symbol widget ----
  await page.click('[data-tab=gallery]'); await page.click('[data-preset=portfolio]'); await page.click('[data-tab=cockpit]'); await page.waitForTimeout(400);
  const pf = (await store(page)).cockpits.find(c => c.preset === 'portfolio'), m = pf.metrics;
  const total = m.reduce((a, x) => a + x.value * x.shares, 0), cost = m.reduce((a, x) => a + x.avgPrice * x.shares, 0);
  const pc = await txt(page, card(pf.id)); assert(pc.includes('평가금액') && pc.includes(total.toLocaleString('ko-KR')), 'portfolio total = Σ price × shares');
  assert(pc.includes((total - cost >= 0 ? '+' : '−') + Math.abs(total - cost).toLocaleString('ko-KR')), 'portfolio P/L');
  await page.evaluate(id => document.querySelector(`.card[data-id="${id}"]`).scrollIntoView({ block: 'center' }), pf.id); await page.waitForTimeout(300); await shot(page, 'v11-m-portfolio-card');
  await page.tap(card(pf.id) + ' .card-h'); await page.waitForSelector('#detail[open]');
  const hs = await txt(page, '#detail .hsub >> nth=0'); assert(hs.includes('30주') && hs.includes('평단') && hs.includes('평가손익'), 'holding line');
  await page.waitForTimeout(500); await shot(page, 'v11-m-detail-portfolio'); await page.keyboard.press('Escape');
  await page.click('[data-tab=gallery]'); await page.click('[data-act=new]');
  await page.fill('#sheet [name=title]', '내 종목'); await page.selectOption('#sheet [name=type]', 'sparkline');
  await page.fill('#sheet [name=ms]', 'zzzz'); await page.click('#sheet [data-act=addm]');
  await page.fill('#sheet .mrow >> nth=1 >> [name=ms]', '005930.ks'); await page.fill('#sheet .mrow >> nth=1 >> [name=mh]', '10'); await page.fill('#sheet .mrow >> nth=1 >> [name=ma]', '100000');
  await page.click('#sheet button.primary'); await page.waitForTimeout(500);
  const mine = (await store(page)).cockpits.at(-1);
  assert.deepEqual(mine.refresh, { mode: 'quote', intervalSec: 300 }); assert.equal(mine.metrics[1].symbol, '005930.KS'); assert(mine.metrics[1].value > 188000, 'quote filled in');
  assert((await txt(page, card(mine.id))).includes('지원 예정'), 'unknown symbol says coming soon, no invented value'); assert.equal(mine.metrics[0].value, null);

  // ---- export → reset → import round trip keeps every v1.1 field ----
  await page.click('[data-tab=ai]'); await page.click('.dev > summary'); assert((await txt(page, '#view')).includes('자동 시세'));
  await page.click('[data-act=exp-copy]'); const exported = await page.evaluate(() => navigator.clipboard.readText());
  const before = (await store(page)).cockpits;
  await page.click('[data-tab=settings]'); await page.click('[data-act=reset]'); await page.click('#ask button[value=yes]'); await page.waitForTimeout(300);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('mycockpit.v1')); s.cockpits = []; localStorage.setItem('mycockpit.v1', JSON.stringify(s)); });
  await page.reload(); await page.waitForSelector('.tab');
  await page.click('[data-tab=ai]'); await page.click('.dev > summary'); await page.fill('#imp', exported); await page.click('[data-act=import]'); await page.waitForTimeout(400);
  const strip = cs => cs.map(c => ({ ...c, updatedAt: 0, metrics: c.metrics.map(x => ({ ...x, value: 0, delta: 0, prevClose: 0, series: 0 })) }));
  assert.deepEqual(strip((await store(page)).cockpits), strip(before), 'round trip');
  await page.evaluate(() => scrollTo(0, 0)); await noOverflow(page); assert.deepEqual(await clipped(page), [], 'clipped (390)');
  await ctx.close();

  // ---- v1.0 localStorage survives and presets are upgraded ----
  const v1 = { version: 1, lang: 'ko', theme: 'auto', lastRoll: new Date().toISOString().slice(0, 10), cockpits: [
    { version: 1, id: 'preset-market', preset: 'market', type: 'sparkline', size: 'large', title: '주식·환율 워치', icon: '📈', accent: 'blue', goal: null, unit: '', updatedAt: '2026-12-01T00:00:00.000Z', metrics: [{ label: 'KOSPI', value: 2748.6, delta: 0.8, series: [1, 2] }, { label: 'USD/KRW', value: 1372.5 }, { label: 'JPY/KRW (100)', value: 912.4 }, { label: 'AAPL', value: 228.4 }, { label: '삼성전자', value: 78400 }] },
    { version: 1, id: 'preset-store', preset: 'store', type: 'gauge', size: 'medium', title: '내 매장', icon: '🏪', accent: 'orange', goal: 100, unit: '원', updatedAt: '2026-12-01T00:00:00.000Z', edited: true, url: 'https://app.tossplace.com/', urlLabel: '토스플레이스 열기', metrics: [{ label: '오늘 매출', value: 50 }] },
    { version: 1, id: 'c-link', type: 'stat', size: 'small', title: '내 링크', icon: '⭐', accent: 'blue', goal: null, unit: '', updatedAt: '2026-12-01T00:00:00.000Z', edited: true, url: 'https://app.tossplace.com/login', urlLabel: '내 버튼', metrics: [{ label: 'x', value: 1 }] },
    { version: 1, id: 'c-mine', type: 'ring', size: 'small', title: '내 커피 예산', icon: '☕', accent: '#aa5500', goal: 100000, unit: '원', updatedAt: '2026-12-01T00:00:00.000Z', edited: true, metrics: [{ label: '사용', value: 42000 }] },
    { version: 1, id: 'c-watch', type: 'sparkline', size: 'medium', title: '수동 워치', icon: '📈', accent: 'teal', goal: null, unit: '', updatedAt: '2026-12-01T00:00:00.000Z', edited: true, metrics: [{ label: 'AAPL', value: 111, delta: 1 }] }] };
  ({ ctx, page } = await open({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, `if(!localStorage.getItem('mycockpit.v1'))localStorage.setItem('mycockpit.v1', ${JSON.stringify(JSON.stringify(v1))})`));
  const up = (await store(page)).cockpits;
  assert.deepEqual(up.map(c => c.id), ['preset-market', 'preset-store', 'c-link', 'c-mine', 'c-watch'], 'v1 widgets kept in order');
  assert.deepEqual(up[3], v1.cockpits[3], 'custom v1 widget untouched'); assert.deepEqual(up[4], v1.cockpits[4], 'v1 widget without symbols is never auto-refreshed');
  assert.equal(up[1].url, 'https://dashboard.tossplace.com/', 'dead Toss Place URL migrated'); assert.equal(up[1].urlLabel, '토스플레이스 대시보드 열기'); assert.equal(up[1].title, '내 매장');
  assert.deepEqual(up[2], v1.cockpits[2], 'other user URLs untouched');
  assert.equal(up[0].metrics[0].symbol, '^KS11'); assert.equal(up[0].url, 'https://finance.naver.com/'); assert.equal(up[0].metrics[0].value, 5273.8, 'upgraded preset refreshes');
  await noOverflow(page); assert.deepEqual(await clipped(page), [], 'clipped (360)');
  await page.tap(card('preset-market') + ' .card-h'); await page.waitForSelector('#detail[open]'); await page.waitForTimeout(500); await noOverflow(page); await shot(page, 'v11-m360-detail');
  await ctx.close();

  // ---- desktop 1440 dark: click opens, drag does not, keyboard opens ----
  ({ ctx, page } = await open({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }));
  await page.click('[data-tab=gallery]'); await page.click('[data-preset=portfolio]'); await page.click('[data-tab=cockpit]'); await page.waitForTimeout(900);
  await noOverflow(page); assert.deepEqual(await clipped(page), [], 'clipped (1440)'); await shot(page, 'v11-d-dark-cockpit');
  const a = await page.locator(card('preset-assets') + ' .card-h').boundingBox(), b = await page.locator(card('preset-market')).boundingBox();
  await page.mouse.move(a.x + 30, a.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 200, b.y + 100, { steps: 10 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(400);
  assert.equal(await page.$('#detail[open]'), null, 'drag does not open detail');
  await page.focus(card('preset-market')); await page.keyboard.press('Enter'); await page.waitForSelector('#detail[open]');
  await page.waitForTimeout(500); await shot(page, 'v11-d-dark-detail'); await page.keyboard.press('Escape');
  await page.click(card('preset-store') + ' .card-h'); await page.waitForSelector('#detail[open]'); await page.keyboard.press('Escape');
  // intervalSec gate: becoming visible again does not refetch before the interval has passed
  const n0 = await page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.includes('quotes.json')).length);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.includes('quotes.json')).length), n0, 'no refetch inside interval');
  await ctx.close();
  ({ ctx, page } = await open({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' }));
  await page.click(card('preset-market') + ' .card-h'); await page.waitForSelector('#detail[open]'); await page.waitForTimeout(500); await shot(page, 'v11-d-light-detail');

  await browser.close();
  assert.deepEqual(errors, [], 'console errors'); assert.deepEqual(failed, [], 'failed requests');
  console.log('OK: v1.1 checks passed, console errors 0, failed requests 0');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
