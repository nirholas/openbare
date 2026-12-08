/**
 * Runs the failover example end to end, the way the README tells users to.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const example = fileURLToPath(new URL('../examples/failover.mjs', import.meta.url));

describe('examples/failover.mjs', () => {
  it('fails over past a down node and a rejecting node and prints the origin response', async () => {
    const { stdout } = await run(process.execPath, [example], { timeout: 30000 });
    assert.match(stdout, /status 200/);
    assert.match(stdout, /served by the origin for GET \/hello/);
  });
});
