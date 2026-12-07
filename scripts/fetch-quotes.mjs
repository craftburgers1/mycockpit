// Builds quotes.json for the app. Runs in GitHub Actions (server-to-server; Yahoo has no CORS for browsers).
// usage: node scripts/fetch-quotes.mjs <previous quotes.json> <output quotes.json>
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const [prevPath = 'prev-quotes.json', outPath = 'out/quotes.json'] = process.argv.slice(2);
const { symbols } = JSON.parse(await readFile(new URL('../symbols.json', import.meta.url), 'utf8'));
let prev = {};
try { prev = JSON.parse(await readFile(prevPath, 'utf8')).quotes || {}; } catch { /* first run */ }

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const get = async (url, headers = {}) => {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: '*/*', ...headers }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
};
const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// closes: daily closes oldest → newest. price replaces the newest bar (live or last session).
export function build(closes, price, currency) {
  const s = closes.filter(v => typeof v === 'number' && Number.isFinite(v));
  if (!Number.isFinite(price)) price = s.at(-1);
  if (!Number.isFinite(price)) throw new Error('no price');
  if (s.length) s[s.length - 1] = price; else s.push(price);
  const prevClose = s.length > 1 ? s.at(-2) : null;
  return {
    price: round(price), prevClose: prevClose == null ? null : round(prevClose),
    changePct: prevClose ? round((price - prevClose) / prevClose * 100, 2) : null,
    currency: currency || null, series: s.slice(-30).map(v => round(v)),
  };
}

async function yahoo(sym) {
  let last;
  for (const host of ['query1', 'query2']) { // runner IPs are often rate-limited (429)
    if (last) await sleep(800);
    try {
      const j = await (await get(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=3mo&interval=1d`)).json();
      const r = j.chart.result[0];
      return { ...build(r.indicators.quote[0].close || [], r.meta.regularMarketPrice, r.meta.currency), source: 'yahoo' };
    } catch (e) { last = e; }
  }
  throw last;
}

// Korean stocks and indices only: used when Yahoo refuses (429 and the like).
async function naver(sym) {
  const code = { '^KS11': 'KOSPI', '^KQ11': 'KOSDAQ' }[sym] || sym.match(/^(\d{6})\.K[SQ]$/)?.[1];
  if (!code) throw NA;
  const f = d => d.toISOString().slice(0, 10).replace(/-/g, '');
  const t = await (await get(`https://api.finance.naver.com/siseJson.naver?symbol=${code}&requestType=1&startTime=${f(new Date(Date.now() - 70 * 864e5))}&endTime=${f(new Date())}&timeframe=day`, { Referer: 'https://finance.naver.com/' })).text();
  // rows look like ["20260102", open, high, low, close, volume, ...]
  const closes = [...t.matchAll(/\[\s*["']?\d{8}["']?\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)/g)].map(m => Number(m[1]));
  return { ...build(closes, NaN, 'KRW'), source: 'naver' };
}

const NA = new Error('n/a'); // this source does not cover the symbol
const num = v => Number(String(v).replace(/,/g, ''));
const ymdc = d => d.toISOString().slice(0, 10).replace(/-/g, '');

// US stocks via Naver's world-stock API. The exchange suffix is not in our symbol, so try the common ones.
async function naverWorld(sym) {
  if (!/^[A-Z]{1,5}$/.test(sym)) throw NA;
  const H = { Referer: 'https://m.stock.naver.com/' };
  let last;
  for (const suf of ['.O', '', '.N', '.K']) {
    try {
      const code = sym + suf, b = await (await get(`https://api.stock.naver.com/stock/${code}/basic`, H)).json();
      const price = num(b.closePrice), ratio = num(b.fluctuationsRatio);
      if (!Number.isFinite(price)) throw new Error('no price');
      let closes = [];
      try {
        const c = await (await get(`https://api.stock.naver.com/chart/foreign/item/${code}/day?startDateTime=${ymdc(new Date(Date.now() - 60 * 864e5))}0000&endDateTime=${ymdc(new Date())}2359`, H)).json();
        closes = c.map(x => num(x.closePrice)).filter(Number.isFinite);
      } catch { /* price only */ }
      if (closes.length < 2 && Number.isFinite(ratio)) closes = [price / (1 + ratio / 100), price];
      return { ...build(closes, price, b.currencyType?.code || 'USD'), source: 'naver' };
    } catch (e) { last = e; }
  }
  throw last;
}
// Crypto XXX-USD via Coinbase daily candles: [time, low, high, open, close, volume], newest first.
async function coinbase(sym) {
  if (!/^[A-Z0-9]{2,6}-USD$/.test(sym)) throw NA;
  const rows = await (await get(`https://api.exchange.coinbase.com/products/${sym}/candles?granularity=86400`)).json();
  return { ...build(rows.slice(0, 60).reverse().map(r => r[4]), NaN, 'USD'), source: 'coinbase' };
}
// FX XXXYYY=X via Frankfurter (ECB daily fixing), the same source the app uses in the browser.
async function ecb(sym) {
  const m = sym.match(/^([A-Z]{3})([A-Z]{3})=X$/); if (!m) throw NA;
  const [, b, q] = m, cur = [b, q].filter(c => c !== 'USD');
  const j = await (await get(`https://api.frankfurter.dev/v1/${new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10)}..?base=USD&symbols=${cur.join(',')}`)).json();
  const r = (d, c) => c === 'USD' ? 1 : j.rates[d][c];
  return { ...build(Object.keys(j.rates).sort().map(d => r(d, q) / r(d, b)), NaN, q), source: 'ecb' };
}
const SOURCES = { yahoo, naver, naverWorld, coinbase, ecb };

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const quotes = {};
  let ok = 0;
  for (const { symbol, name } of symbols) {
    let q, err = '';
    for (const [src, fn] of Object.entries(SOURCES)) {
      try { q = await fn(symbol); break; } catch (e) { if (e !== NA) err += `${err ? ' | ' : ''}${src}: ${e.message}`; }
    }
    if (q) { ok++; quotes[symbol] = { name, ...q }; console.log(`ok    ${symbol.padEnd(10)} ${q.price} (${q.changePct}%) via ${q.source}${err ? ` [${err}]` : ''}`); }
    else if (prev[symbol]) { quotes[symbol] = { ...prev[symbol], name, stale: true }; console.log(`stale ${symbol.padEnd(10)} kept ${prev[symbol].price} [${err}]`); }
    else console.log(`fail  ${symbol.padEnd(10)} [${err}]`);
    await sleep(250);
  }
  if (!ok) { console.error('No symbol could be fetched; keeping the previous snapshot.'); process.exit(1); }
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify({ updatedAt: new Date().toISOString(), source: [...new Set(Object.values(quotes).map(q => q.source))].join('+'), quotes }));
  console.log(`wrote ${outPath}: ${ok}/${symbols.length} fresh`);
}
