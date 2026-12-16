import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';

const ROOT = import.meta.dirname;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

/**
 * Serves web/ at the root and src/ at /src/, so the page imports the same
 * modules as the CLI. Parsing the URL resolves its `..` segments before the
 * path is mapped to a file, which keeps every request inside those two folders.
 */
export async function handler(req, res) {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    let file = `web${pathname}`;
    if (pathname === '/') file = 'web/index.html';
    else if (pathname.startsWith('/src/')) file = pathname.slice(1);
    const body = await readFile(join(ROOT, file));
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found\n');
  }
}

if (import.meta.main) {
  const port = Number(process.env.PORT) || 3000;
  createServer(handler).listen(port, 'localhost', () => {
    console.log(`sheetgen: http://localhost:${port}`);
  });
}
