// Fetches Finnhub data and writes data/live.json. The key comes from the FINNHUB_API_KEY secret and is never written or logged.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
const TICKERS = ['AMZN','AAPL','GOOGL','META','MSFT','PLTR','SPCX','ANT','NVDA','MU','ASML','CAT','AVGO','TSM','CRWD','PANW','V','MA','AXP','JPM','GS','BRK.B','LLY','COST','WMT','CEG','ZS','FTNT','S','TSLA','ADBE','SHOP','XYZ','SE','ALNY','DHI','TOL','LEN'];
const BASE = process.env.FINNHUB_BASE || 'https://finnhub.io/api/v1';
const PAUSE = Number(process.env.PAUSE_MS || 1100); // stays under 60 calls a minute
const KEY = process.env.FINNHUB_API_KEY;
const FILE = 'data/live.json';
if (!KEY) { console.error('The FINNHUB_API_KEY secret is missing. Add it under Settings > Secrets and variables > Actions.'); process.exit(1); }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(path, params) {
  await wait(PAUSE);
  const r = await fetch(`${BASE}${path}?${new URLSearchParams(params)}`, {headers: {'X-Finnhub-Token': KEY}});
  if (r.status === 401) { console.error('Finnhub rejected the key.'); process.exit(1); }
  if (!r.ok) throw new Error(`Finnhub returned ${r.status} for ${path}`);
  return r.json();
}
const iso = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const etDay = s => new Intl.DateTimeFormat('en-CA', {timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(s * 1000));
let old = {};
try { old = JSON.parse(await readFile(FILE, 'utf8')); } catch {}
const out = {updated: new Date().toISOString(), quotes: {...(old.quotes || {})}, history: old.history || {}, earnings: {...(old.earnings || {})}, news: {...(old.news || {})}};
let fresh = 0;
for (const t of TICKERS) {
  try {
    const q = await get('/quote', {symbol: t});
    if (q.c > 0 && q.t > 0) {
      const day = etDay(q.t);
      out.quotes[t] = {price: q.c, prev: q.pc, day, at: q.t};
      (out.history[t] ||= {})[day] = q.c; // last price of each day becomes that day's close
      fresh++;
    } else console.warn(`No quote for ${t}`);
  } catch (e) { console.warn(`${t} quote: ${e.message}`); }
  try {
    const c = await get('/calendar/earnings', {symbol: t, from: iso(0), to: iso(120)});
    const n = (c.earningsCalendar || []).sort((a, b) => a.date < b.date ? -1 : 1)[0];
    out.earnings[t] = n ? {date: n.date, eps: n.epsEstimate ?? null} : null;
  } catch (e) { console.warn(`${t} earnings: ${e.message}`); }
  try {
    const a = await get('/company-news', {symbol: t, from: iso(-7), to: iso(0)});
    out.news[t] = a.sort((x, y) => y.datetime - x.datetime).slice(0, 8).map(({headline, url, source, datetime}) => ({headline, url, source, datetime}));
  } catch (e) { console.warn(`${t} news: ${e.message}`); }
}
if (!fresh) { console.error('Finnhub returned no quotes.'); process.exit(1); }
await mkdir('data', {recursive: true});
await writeFile(FILE, JSON.stringify(out));
console.log(`Updated ${fresh} of ${TICKERS.length} stocks.`);
