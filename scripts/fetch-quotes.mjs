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
  for (const host of ['query1', 'query2', 'query1', 'query2']) { // runner IPs are often rate-limited (429): retry with a pause
    if (last) await sleep(1500);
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
  if (!code) throw new Error('no fallback source');
  const f = d => d.toISOString().slice(0, 10).replace(/-/g, '');
  const t = await (await get(`https://api.finance.naver.com/siseJson.naver?symbol=${code}&requestType=1&startTime=${f(new Date(Date.now() - 70 * 864e5))}&endTime=${f(new Date())}&timeframe=day`, { Referer: 'https://finance.naver.com/' })).text();
  // rows look like ["20260102", open, high, low, close, volume, ...]
  const closes = [...t.matchAll(/\[\s*["']?\d{8}["']?\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)/g)].map(m => Number(m[1]));
  return { ...build(closes, NaN, 'KRW'), source: 'naver' };
}

// US stocks, crypto and FX: daily CSV from stooq (no key). Best effort.
async function stooq(sym) {
  const fx = sym.match(/^([A-Z]{6})=X$/)?.[1], code = fx ? fx.toLowerCase() : /^[A-Z]{2,5}-USD$/.test(sym) ? sym.replace('-', '').toLowerCase() : /^[A-Z.]{1,6}$/.test(sym) ? sym.toLowerCase() + '.us' : null;
  if (!code) throw new Error('no fallback source');
  const t = await (await get(`https://stooq.com/q/d/l/?s=${code}&i=d`)).text();
  const closes = t.trim().split('\n').slice(1).map(l => Number(l.split(',')[4])).filter(Number.isFinite).slice(-60);
  if (closes.length < 2) throw new Error('empty csv');
  return { ...build(closes, NaN, fx ? fx.slice(3) : 'USD'), source: 'stooq' };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const quotes = {};
  let ok = 0;
  for (const { symbol, name } of symbols) {
    let q, err = '';
    try { q = await yahoo(symbol); } catch (e) { err = `yahoo: ${e.message}`; }
    if (!q) try { q = await naver(symbol); } catch (e) { err += ` | naver: ${e.message}`; }
    if (!q) try { q = await stooq(symbol); } catch (e) { err += ` | stooq: ${e.message}`; }
    if (q) { ok++; quotes[symbol] = { name, ...q }; console.log(`ok    ${symbol.padEnd(10)} ${q.price} (${q.changePct}%) via ${q.source}${err ? ` [${err}]` : ''}`); }
    else if (prev[symbol]) { quotes[symbol] = { ...prev[symbol], name, stale: true }; console.log(`stale ${symbol.padEnd(10)} kept ${prev[symbol].price} [${err}]`); }
    else console.log(`fail  ${symbol.padEnd(10)} [${err}]`);
    await sleep(250);
  }
  if (!ok) { console.error('No symbol could be fetched; keeping the previous snapshot.'); process.exit(1); }
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify({ updatedAt: new Date().toISOString(), source: 'yahoo', quotes }));
  console.log(`wrote ${outPath}: ${ok}/${symbols.length} fresh`);
}
