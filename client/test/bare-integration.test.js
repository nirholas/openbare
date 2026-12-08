/**
 * Integration tests: the client talking to real @tomphttp/bare-server-node
 * instances over real sockets, with a real HTTP origin behind them.
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { createServer } from 'node:http';
import { createBareServer } from '@tomphttp/bare-server-node';
import { OpenBareClient, bareFetch, BareError } from '../src/index.js';

/**
 * Listen on an ephemeral loopback port and resolve with the server and its base URL.
 * @param {import('node:http').Server} server
 * @returns {Promise<string>}
 */
function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve(`http://127.0.0.1:${server.address().port}`);
    });
  });
}

/**
 * Start a real bare server mounted at /bare/.
 * @param {object} [init] - options forwarded to createBareServer
 */
async function startBare(init = {}) {
  const bare = createBareServer('/bare/', init);
  const server = createServer((req, res) => {
    if (bare.shouldRoute(req)) {
      bare.routeRequest(req, res);
    } else {
      res.writeHead(404);
      res.end('not a bare route');
    }
  });
  const base = await listen(server);
  return { server, bare, base, url: `${base}/bare/` };
}

describe('client against real bare servers', () => {
  let origin;
  let originUrl;
  let permissive;
  let strict;

  before(async () => {
    origin = createServer((req, res) => {
      if (req.url === '/missing') {
        res.writeHead(404, { 'content-type': 'text/plain' });
        res.end('origin says no');
        return;
      }
      if (req.method === 'POST') {
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(JSON.stringify({
            host: req.headers.host,
            contentType: req.headers['content-type'],
            custom: req.headers['x-custom'],
            body: Buffer.concat(chunks).toString('utf8')
          }));
        });
        return;
      }
      res.writeHead(200, { 'content-type': 'text/plain', 'x-origin': 'yes' });
      res.end(`hello ${req.method} ${req.url}`);
    });
    originUrl = await listen(origin);

    // Allows loopback targets so the test origin is reachable.
    permissive = await startBare({ filterRemote: () => {} });
    // Default bare-server-node behaviour: refuses loopback and private targets.
    strict = await startBare();
  });

  after(() => {
    for (const s of [origin, permissive?.server, strict?.server]) {
      s?.close();
      s?.closeAllConnections?.();
    }
    permissive?.bare.close();
    strict?.bare.close();
  });

  it('proxies a GET and relays origin headers', async () => {
    const res = await bareFetch(permissive.url, `${originUrl}/hello?x=1`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get('x-origin'), 'yes');
    assert.strictEqual(await res.text(), 'hello GET /hello?x=1');
  });

  it('sends the target Host header, a POST body and caller headers to the origin', async () => {
    const res = await bareFetch(permissive.url, `${originUrl}/submit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-custom': 'abc' },
      body: JSON.stringify({ ok: true })
    });
    assert.strictEqual(res.status, 200);
    const seen = await res.json();
    assert.strictEqual(seen.host, new URL(originUrl).host);
    assert.strictEqual(seen.contentType, 'application/json');
    assert.strictEqual(seen.custom, 'abc');
    assert.strictEqual(seen.body, '{"ok":true}');
  });

  it('passes an origin 404 through as a normal response', async () => {
    const res = await bareFetch(permissive.url, `${originUrl}/missing`);
    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.ok, false);
    assert.strictEqual(await res.text(), 'origin says no');
  });

  it('rejects when the bare server itself refuses the target', async () => {
    await assert.rejects(
      bareFetch(strict.url, `${originUrl}/hello`),
      (err) => err instanceof BareError && err.code === 'BARE_SERVER_ERROR'
    );
  });

  it('rejects when the server URL is not a bare endpoint', async () => {
    await assert.rejects(
      bareFetch(permissive.base, `${originUrl}/hello`),
      (err) => err instanceof BareError && err.code === 'BARE_SERVER_ERROR'
    );
  });

  it('fails over from a node that rejects the request to one that serves it', async () => {
    const client = new OpenBareClient({
      servers: [strict.url, permissive.url],
      strategy: 'priority',
      autoHealthCheck: false,
      timeout: 5000
    });
    try {
      client.setFallbackOrder([strict.url, permissive.url]);
      const res = await client.fetch(`${originUrl}/hello`);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(await res.text(), 'hello GET /hello');
    } finally {
      client.destroy();
    }
  });

  it('fails over from an unreachable node to a live one', async () => {
    const dead = createServer();
    const deadBase = await listen(dead);
    await new Promise((resolve) => dead.close(resolve));

    const client = new OpenBareClient({
      servers: [`${deadBase}/bare/`, permissive.url],
      strategy: 'priority',
      autoHealthCheck: false,
      timeout: 5000
    });
    try {
      client.setFallbackOrder([`${deadBase}/bare/`, permissive.url]);
      const res = await client.fetch(`${originUrl}/hello`);
      assert.strictEqual(await res.text(), 'hello GET /hello');
    } finally {
      client.destroy();
    }
  });

  it('reports ALL_SERVERS_FAILED when every node refuses the request', async () => {
    const client = new OpenBareClient({
      servers: [strict.url],
      autoHealthCheck: false,
      timeout: 5000
    });
    try {
      await assert.rejects(
        client.fetch(`${originUrl}/hello`),
        (err) => err.code === 'ALL_SERVERS_FAILED'
      );
    } finally {
      client.destroy();
    }
  });

  it('setStrategy changes the strategy the pool actually uses', () => {
    const client = new OpenBareClient({ autoHealthCheck: false });
    try {
      assert.strictEqual(client.getStats().strategy, 'fastest');
      client.setStrategy('round-robin');
      assert.strictEqual(client.getStats().strategy, 'round-robin');
    } finally {
      client.destroy();
    }
  });
});

describe('failover across more than two nodes', () => {
  it('tries each node once, in priority order, until one serves the request', async () => {
    const origin = createServer((req, res) => res.end('origin ok'));
    const originUrl = await listen(origin);
    const dead = createServer();
    const deadBase = await listen(dead);
    await new Promise((resolve) => dead.close(resolve));
    const strict = await startBare();
    const permissive = await startBare({ filterRemote: () => {} });

    const servers = [`${deadBase}/bare/`, strict.url, permissive.url];
    const client = new OpenBareClient({
      servers,
      strategy: 'priority',
      autoHealthCheck: false,
      timeout: 5000,
      retries: 3
    });
    try {
      client.setFallbackOrder(servers);
      const res = await client.fetch(`${originUrl}/`);
      assert.strictEqual(await res.text(), 'origin ok');
    } finally {
      client.destroy();
      for (const n of [strict, permissive]) {
        n.bare.close();
        n.server.close();
        n.server.closeAllConnections();
      }
      origin.close();
      origin.closeAllConnections();
    }
  });
});
