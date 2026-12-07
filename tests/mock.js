// Shared network mocks: quotes snapshot, Frankfurter FX and the font CDN. `state` lets a test change or break responses.
module.exports = async function mock(ctx, state = {}) {
  state.n = 0; state.fail = false;
  await ctx.route('**cdn.jsdelivr.net/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
  const cors = { 'access-control-allow-origin': '*' };
  await ctx.route('**raw.githubusercontent.com/**', r => {
    if (state.fail) return r.abort();
    const k = state.n++, q = (name, price, prev, currency) => ({ name, price: price + k, prevClose: prev, changePct: Math.round((price + k - prev) / prev * 1e4) / 100, currency, series: [prev - 3, prev - 1, prev, price + k] });
    r.fulfill({ contentType: 'application/json', headers: cors, body: JSON.stringify({ updatedAt: new Date(Date.UTC(2026, 11, 7, 1 + k, 5)).toISOString(), source: 'yahoo', quotes: {
      '^KS11': q('KOSPI', 5273.8, 5241.55, 'KRW'), '005930.KS': q('삼성전자', 188350, 190900, 'KRW'), '000660.KS': q('SK하이닉스', 1243000, 1268000, 'KRW'),
      '035420.KS': q('NAVER', 162900, 162600, 'KRW'), AAPL: { ...q('Apple', 345.87, 346.84, 'USD'), stale: true }, 'USDKRW=X': q('USD/KRW', 1300, 1299, 'KRW') } }) });
  });
  await ctx.route('**api.frankfurter.dev/**', r => state.fail ? r.abort() : r.fulfill({ contentType: 'application/json', headers: cors, body: JSON.stringify({ amount: 1, base: 'USD', start_date: '2026-12-02', end_date: '2026-12-04',
    rates: { '2026-12-02': { JPY: 161.36, KRW: 1327.39 }, '2026-12-03': { JPY: 160.35, KRW: 1321.5 }, '2026-12-04': { JPY: 161.05, KRW: 1319.85 } } }) }));
  return state;
};
