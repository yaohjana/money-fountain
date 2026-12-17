// Fetch one shared snapshot for the site. No user inputs are sent upstream.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const codes = ['USD', 'CNY', 'JPY', 'KRW'];
const typical = { USD: 33, CNY: 4.9, JPY: 0.2, KRW: 0.025 };
const output = 'rates-data/rates.json';
await mkdir('rates-data', { recursive: true });
const previous = await readFile(output, 'utf8').then(JSON.parse).catch(error => {
  if (error.code !== 'ENOENT') throw error;
});

const url = 'https://currency-backend.currency-backend.workers.dev/v1/rates?base=TWD&symbols=' + codes.join(',');
const response = await fetch(url, {
  headers: { Accept: 'application/json' },
  redirect: 'error',
  signal: AbortSignal.timeout(20000)
});
if (!response.ok) throw new Error('CC rates HTTP ' + response.status);
const data = await response.json();
const fileTime = Date.parse(data.updated_at);
const fetchedAt = Date.now();
if (data.base !== 'TWD' || !Number.isFinite(fileTime) || fileTime > fetchedAt + 300000 ||
    fileTime < fetchedAt - 6 * 3600000 || fileTime < (previous?.fileTime ?? 0))
  throw new Error('Invalid or stale quote. Retaining the previous rates.');

// The API lists foreign units per TWD. Convert to TWD per foreign unit.
const rates = { TWD: 1 };
for (const code of codes) {
  const value = data.rates?.[code];
  if (!Number.isFinite(value) || value <= 0 ||
      1/value < typical[code]/3 || 1/value > typical[code]*3)
    throw new Error('Invalid rate for ' + code);
  rates[code] = Number((1/value).toFixed(8));
}

if (previous?.provider !== 'cc' || previous.fileTime !== fileTime ||
    codes.some(code => previous.rates[code] !== rates[code])) {
  const quote = { provider: 'cc', rates, fetchedAt, fileTime };
  await writeFile(output, JSON.stringify(quote, null, 2) + '\n');
  console.log('Updated', new Date(fileTime).toISOString());
} else {
  console.log('No rate changes');
}
