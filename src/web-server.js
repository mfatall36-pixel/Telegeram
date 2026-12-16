import 'dotenv/config';
import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { saveUser, getUser } from './database.js';

const token = process.env.BOT_TOKEN;
const port = Number(process.env.WEB_PORT || 3000);

if (!token) {
  console.error('BOT_TOKEN is missing.');
  process.exit(1);
}

function verifyInitData(initData) {
  if (!initData || initData.length > 10000) return null;

  const params = new URLSearchParams(initData);
  const receivedHash = params.get('hash');
  const authDate = Number(params.get('auth_date'));

  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) return null;
  if (!Number.isSafeInteger(authDate)) return null;

  const now = Math.floor(Date.now() / 1000);
  if (authDate > now + 60 || now - authDate > 86400) return null;

  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(token)
    .digest();

  const calculatedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest();

  const suppliedHash = Buffer.from(receivedHash, 'hex');

  if (
    suppliedHash.length !== calculatedHash.length ||
    !crypto.timingSafeEqual(suppliedHash, calculatedHash)
  ) return null;

  try {
    const user = JSON.parse(params.get('user') || 'null');
    if (!user || !Number.isSafeInteger(user.id)) return null;
    return user;
  } catch {
    return null;
  }
}

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../webapp'
);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (req.url === '/api/profile' && req.method === 'GET') {
    const initData = req.headers.authorization?.startsWith('tma ')
      ? req.headers.authorization.slice(4)
      : '';

    const telegramUser = verifyInitData(initData);

    if (!telegramUser) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Unauthorized' }));
    }

    try {
      saveUser(telegramUser);
      const user = getUser(telegramUser.id);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        profile: {
          first_name: user.first_name,
          last_name: user.last_name,
          username: user.username,
          preferred_language: user.preferred_language,
          joined_at: user.joined_at
        }
      }));
    } catch {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Server error' }));
    }
  }

  if (req.method !== 'GET') {
    res.writeHead(405);
    return res.end('Method Not Allowed');
  }

  const pathname = new URL(req.url, 'http://localhost').pathname;
  const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
  const file = path.resolve(root, relative);

  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  import('node:fs').then(({ readFile }) => {
    readFile(file, (error, content) => {
      if (error) {
        res.writeHead(404);
        return res.end('Not Found');
      }

      res.writeHead(200, {
        'Content-Type': types[path.extname(file)] || 'application/octet-stream'
      });
      res.end(content);
    });
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Telegeram Web Server: http://127.0.0.1:${port}`);
});
