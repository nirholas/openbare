/**
 * Failover demo for @openbare/client.
 *
 * Starts, on loopback, a small origin site and three nodes the client is
 * given in priority order:
 *   1. a port nobody listens on (a node that is down)
 *   2. a real bare server that refuses loopback targets (a node that rejects)
 *   3. a real bare server that serves the request
 * then fetches the origin through the client and shows which node answered.
 *
 * Run it from the repo root:
 *   node client/examples/failover.mjs
 *
 * To fetch a real URL through a node you run yourself instead:
 *   node client/examples/failover.mjs --node http://localhost:8080/bare/ --target https://example.com/
 */

import { createServer } from 'node:http';
import { parseArgs } from 'node:util';
import { createBareServer } from '@tomphttp/bare-server-node';
import { OpenBareClient } from '../src/index.js';

/** @param {import('node:http').Server} server @returns {Promise<string>} base URL */
function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
}

/** Mount a real bare server at /bare/ on an ephemeral port. */
async function startBareNode(init = {}) {
  const bare = createBareServer('/bare/', init);
  const server = createServer((req, res) => {
    if (bare.shouldRoute(req)) {
      bare.routeRequest(req, res);
    } else {
      res.writeHead(404).end();
    }
  });
  const base = await listen(server);
  return {
    url: `${base}/bare/`,
    close() {
      bare.close();
      server.close();
      server.closeAllConnections();
    }
  };
}

async function fetchThrough(servers, target) {
  const client = new OpenBareClient({
    servers,
    strategy: 'priority',
    autoHealthCheck: false,
    timeout: 5000,
    retries: servers.length
  });
  client.setFallbackOrder(servers);
  try {
    const response = await client.fetch(target);
    const body = await response.text();
    console.log(`status ${response.status}, ${body.length} bytes`);
    console.log(body.slice(0, 200));
  } finally {
    client.destroy();
  }
}

async function demo() {
  const origin = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end(`served by the origin for ${req.method} ${req.url}\n`);
  });
  const originUrl = await listen(origin);

  const down = createServer();
  const downBase = await listen(down);
  await new Promise((resolve) => down.close(resolve));

  const rejecting = await startBareNode();
  const serving = await startBareNode({ filterRemote: () => {} });

  const servers = [`${downBase}/bare/`, rejecting.url, serving.url];
  console.log('Nodes, in priority order:');
  console.log(`  1. ${servers[0]}  (down)`);
  console.log(`  2. ${servers[1]}  (bare server that refuses loopback targets)`);
  console.log(`  3. ${servers[2]}  (bare server that serves the request)`);
  console.log(`Fetching ${originUrl}/hello through the client...`);

  try {
    await fetchThrough(servers, `${originUrl}/hello`);
  } finally {
    rejecting.close();
    serving.close();
    origin.close();
    origin.closeAllConnections();
  }
}

const { values } = parseArgs({
  options: {
    node: { type: 'string', multiple: true },
    target: { type: 'string' }
  }
});

if (values.node?.length) {
  await fetchThrough(values.node, values.target ?? 'https://example.com/');
} else {
  await demo();
}
