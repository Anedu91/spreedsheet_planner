import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import { afterAll, beforeAll, test } from 'bun:test';

import { handler } from '../server.js';

const server = createServer(handler);

beforeAll(async () => {
  server.listen(0, 'localhost');
  await once(server, 'listening');
});
afterAll(() => server.close());

/** A raw request: unlike fetch, it sends `..` segments as written. */
async function get(path) {
  const req = request({ host: 'localhost', port: server.address().port, path, agent: false });
  req.end();
  const [res] = await once(req, 'response');
  res.resume();
  await once(res, 'end');
  return { status: res.statusCode, type: res.headers['content-type'] };
}

test('serves the page and the shared modules', async () => {
  assert.deepEqual(await get('/'), { status: 200, type: 'text/html; charset=utf-8' });
  assert.deepEqual(await get('/app.js'), { status: 200, type: 'text/javascript; charset=utf-8' });
  assert.deepEqual(await get('/style.css'), { status: 200, type: 'text/css; charset=utf-8' });
  assert.deepEqual(await get('/src/generate.js'), { status: 200, type: 'text/javascript; charset=utf-8' });
});

test('answers 404 for anything outside web/ and src/', async () => {
  for (const path of ['/missing.js', '/src/', '/package.json', '/../package.json', '/src/../package.json', '/src/..%2Fpackage.json']) {
    assert.equal((await get(path)).status, 404, path);
  }
});
