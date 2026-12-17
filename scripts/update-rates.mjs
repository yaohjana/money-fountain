// Only public exchange rates are read here. Prices are TWD per foreign unit.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';

const source = 'https://rate.bot.com.tw/xrt/fltxt/0/day';
const codes = ['USD', 'CNY', 'JPY', 'KRW'];

function parseTable(body, filename) {
  const rates = { TWD: 1 };
  const lines = body.trim().split(/\r?\n/);
  if (!/^Currency\s+Rate\s+Cash\s+Spot\s/i.test(lines[0]) &&
      !/^(幣別|貨幣)/.test(lines[0])) throw new Error('Unexpected format');
  for (const code of codes) {
    const row = lines.find(line => line.trimStart().startsWith(code + ' '));
    if (!row) throw new Error('Missing currency');
    // Both English and Chinese downloads have one marker before each price group.
    const cells = row.trim().split(/\s+/);
    const pivot = cells.findIndex(s => s === '本行賣出' || s === 'Selling');
    if (pivot < 4 || !['本行買入','Buying'].includes(cells[1])) throw new Error('Unexpected columns');
    const col = code === 'KRW' ? 1 : 2;
    const bid = Number(cells[1 + col]), ask = Number(cells[pivot + col]);
    if (!(bid > 0 && ask >= bid && ask < bid*1.5 && ask < 1000)) throw new Error('Invalid spread');
    rates[code] = Number(((bid+ask)/2).toFixed(6));
  }
  const parts = /ExchangeRate@(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)/i.exec(filename || '');
  const fetchedAt = Date.now();
  const fileTime = parts ? Date.UTC(+parts[1],+parts[2]-1,+parts[3],+parts[4]-8,+parts[5]) : null;
  return { rates, fetchedAt, fileTime };
}

async function getQuote() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch(source, {
      headers: { 'Accept': 'text/plain', 'Accept-Language': 'en-US,en;q=0.9' },
      redirect: 'error', signal: controller.signal
    });
    if (!response.ok) throw new Error('No quote');
    const body = await response.text();
    const type = response.headers.get('Content-Type');
    const format = body.match(/<title[^>]*>([^<]{1,90})<\/title>/i)?.[1] ||
      body.trim().slice(0,60).replace(/\s+/g,' ');
    console.log('Bank response:', type, format);
    return parseTable(body, response.headers.get('Content-Disposition'));
  } finally {
    clearTimeout(timeout);
  }
}

const output = 'rates-data/rates.json';
await mkdir('rates-data', {recursive:true});
const previous = await readFile(output, 'utf8').then(JSON.parse).catch(error => {
  if (error.code !== 'ENOENT') throw error;
});
let quote;
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    quote = await getQuote();
    if (!quote.fileTime || quote.fileTime > quote.fetchedAt + 300000 ||
        quote.fileTime < (previous?.fileTime ?? 0)) throw new Error('Invalid or older quote date');
    break;
  } catch (error) {
    if (attempt === 3) throw error;
    console.warn(error.message);
    await wait(attempt * 3000);
  }
}
// Repeated quotes need only an occasional timestamp to indicate a healthy feed.
if (previous?.fileTime !== quote.fileTime ||
    codes.some(code => previous.rates[code] !== quote.rates[code]) ||
    quote.fetchedAt - previous.fetchedAt >= 4 * 3600000) {
  await writeFile(output, JSON.stringify(quote, null, 2) + '\n');
  console.log('Updated', new Date(quote.fileTime).toISOString());
} else {
  console.log('No rate changes');
}
