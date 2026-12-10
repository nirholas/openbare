# Getting started with openbare

OpenBare is a decentralized, censorship-resistant web proxy network: a Node.js bare server
(TompHTTP Bare protocol v3), a registry for node discovery, a Cloudflare Workers edge server
and a client library that fails over between nodes. This walkthrough runs a node on your
machine and fetches a real page through it with the client. It takes about two minutes and
needs Node.js `^22.20.0 || >=24.5.0`.

## 1. Install

```bash
git clone https://github.com/nirholas/openbare.git
cd openbare
npm install
```

`npm install` at the root links every workspace (`server`, `client`, `registry`), so
`@openbare/client` can be imported from inside the clone. It is not published to npm.

## 2. Run a node

```bash
PORT=8080 NODE_ID=my-node REGION=local npm run start:server
```

Check it from another terminal:

```bash
curl http://localhost:8080/          # server info and status
curl http://localhost:8080/health    # health report used by load balancers
curl http://localhost:8080/bare/     # bare server manifest (supported protocol versions)
```

The bare endpoint is `http://localhost:8080/bare/`. Use that full URL, path included, as a
server address in the client.

## 3. Fetch through it

Save this as `fetch-through-node.mjs` inside the clone (so `@openbare/client` resolves) and
run `node fetch-through-node.mjs`:

```javascript
import { OpenBareClient } from '@openbare/client';

const client = new OpenBareClient({
  servers: ['http://localhost:8080/bare/'],
  autoHealthCheck: false
});

const response = await client.fetch('https://example.com/');
console.log(response.status);
console.log((await response.text()).slice(0, 120));
client.destroy();
```

You should see `200` followed by the start of the Example Domain page. Nodes refuse
loopback and private-network targets on purpose (SSRF protection), so the target must be a
public URL.

## 4. See failover work

Give the client a node that is down first, then the real one. The client moves on without
the caller noticing:

```bash
node client/examples/failover.mjs --node http://localhost:8079/bare/ --node http://localhost:8080/bare/ --target https://example.com/
```

Run it with no arguments for a fully self-contained version that starts its own origin,
a down node, a node that rejects the request and a node that serves it. See
[examples](./examples.md) for more.

## 5. Optional: run a registry

```bash
PORT=3000 npm run start:registry
```

Point the client at it with `registryUrl: 'http://localhost:3000'` and `autoDiscover: true`,
or call `client.discover()`. The registry only lists nodes that pass its health checks from
a public address.

## Verify the repo

| Command | Runs |
|---|---|
| `npm test` | Every workspace test suite (server, client, registry, edge) |
| `npm run lint` | `npx eslint .` |
| `npm run typecheck` | Compiles the client typings against a usage file |

## Next steps

- [Examples](./examples.md): runnable snippets and the failover demo.
- [API reference](./API.md): every endpoint of the server and registry.
- [Self-hosting](./SELF-HOSTING.md): Docker, Cloudflare Workers and other deployments.
- The [README](https://github.com/nirholas/openbare#readme) is the complete reference.
