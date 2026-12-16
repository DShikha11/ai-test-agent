// Demo system under test. No dependencies, no external site, so CI results never depend on the internet.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('./index.html', import.meta.url));
const sessions = new Map(); // token -> quotes, so parallel tests never share data

export function priceQuote({ name, age, cover }) {
  if (!name?.trim()) return { error: 'Customer name is required' };
  if (!Number.isInteger(age) || age < 18 || age > 70) return { error: 'Age must be 18 to 70' };
  if (!Number.isInteger(cover) || cover < 10_000 || cover > 1_000_000) return { error: 'Cover must be 10000 to 1000000' };
  const base = (cover / 1000) * 2;
  return { premium: Math.round(age >= 50 ? base * 1.5 : base) };
}

const server = createServer(async (req, res) => {
  const send = (status, body) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  if (req.method === 'GET' && req.url === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(page);

  let raw = '';
  for await (const chunk of req) raw += chunk;
  let body = {};
  try { body = raw ? JSON.parse(raw) : {}; } catch { return send(400, { error: 'Invalid JSON' }); }

  if (req.method === 'POST' && req.url === '/api/login') {
    if (body.username !== 'demo' || body.password !== 'demo-pass') return send(401, { error: 'Wrong username or password' });
    const token = randomUUID();
    sessions.set(token, []);
    return send(200, { token });
  }
  if (req.url === '/api/quotes') {
    const quotes = sessions.get((req.headers.authorization ?? '').replace('Bearer ', ''));
    if (!quotes) return send(401, { error: 'Sign in first' });
    if (req.method === 'GET') return send(200, quotes);
    if (req.method === 'POST') {
      const result = priceQuote(body);
      if (result.error) return send(422, result);
      const quote = { id: randomUUID(), name: body.name, age: body.age, cover: body.cover, premium: result.premium };
      quotes.push(quote);
      return send(201, quote);
    }
  }
  send(404, { error: 'Not found' });
});
const port = Number(process.env.PORT ?? 4173);
server.listen(port, '127.0.0.1', () => console.log(`QuoteDesk on http://127.0.0.1:${port}`));
