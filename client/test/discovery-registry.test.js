/**
 * Discovery against an HTTP registry that follows the OpenBare registry API
 * (registry/index.js): GET / describes the service, GET /nodes lists nodes.
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { createServer } from 'node:http';
import { Discovery } from '../src/index.js';

describe('Discovery with a registry base URL', () => {
  let server;
  let base;
  const requested = [];

  before(async () => {
    server = createServer((req, res) => {
      requested.push(req.url);
      res.setHeader('content-type', 'application/json');
      if (req.url.startsWith('/nodes')) {
        res.end(JSON.stringify({
          count: 1,
          region: 'all',
          nodes: [{ url: 'https://node-a.example/bare/', region: 'us-east', owner: 'alice' }]
        }));
      } else {
        res.end(JSON.stringify({ name: 'OpenBare Registry', endpoints: { 'GET /nodes': 'List nodes' } }));
      }
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => {
    server.close();
    server.closeAllConnections();
  });

  it('lists nodes when given the registry root, as the README shows', async () => {
    const discovery = new Discovery({ registryUrl: base });
    const nodes = await discovery.fetchNodes();
    assert.deepStrictEqual(nodes.map((n) => n.url), ['https://node-a.example/bare/']);
    assert.ok(requested.some((url) => url.startsWith('/nodes')));
  });

  it('keeps using a full nodes URL exactly as given', async () => {
    requested.length = 0;
    const discovery = new Discovery({ registryUrl: `${base}/nodes` });
    const nodes = await discovery.fetchNodes();
    assert.strictEqual(nodes.length, 1);
    assert.deepStrictEqual(requested, ['/nodes']);
  });
});
