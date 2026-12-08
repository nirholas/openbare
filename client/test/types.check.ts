/**
 * Compile-time check of the public typings in ../index.d.ts.
 * Run with `npm run typecheck`. Nothing here executes.
 */

import OpenBareClient, {
  BareError,
  Discovery,
  ServerPool,
  bareFetch,
  type BareResponse,
  type PoolStats,
  type RegistryNode
} from '../index.js';

export async function usage(): Promise<string> {
  const client = new OpenBareClient({
    servers: ['https://node.example/bare/'],
    strategy: 'priority',
    retries: 2
  });

  client.setStrategy('round-robin').setFallbackOrder(['https://node.example/bare/']);

  const response: BareResponse = await client.fetch('https://example.com/', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ hello: 'world' })
  });
  const stats: PoolStats = client.getStats();

  const pool = new ServerPool({ strategy: 'fastest' });
  pool.setStrategy('priority');
  pool.addServer('https://node.example/bare/', 1);

  const discovery = new Discovery({ registryUrl: 'http://localhost:3000' });
  const nodes: RegistryNode[] = await discovery.fetchNodes({ verifiedOnly: true });

  try {
    await bareFetch('https://node.example/bare/', 'https://example.com/');
  } catch (error) {
    if (error instanceof BareError) {
      return error.code;
    }
  }

  return `${response.status} ${stats.healthy} ${nodes.length}`;
}
