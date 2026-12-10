# OpenBare

OpenBare is a decentralized, censorship-resistant web proxy network that routes requests through community-run nodes speaking the TompHTTP Bare server protocol (v3), with a client that fails over between nodes. It works with Ultraviolet and other TompHTTP clients. Live node and landing page: https://openbare.xyz

## Architecture

```
  Your application (Ultraviolet, any Bare client)
                      |
                      v
  OpenBare client: server pool, failover, optional discovery
                      |
        +-------------+-------------+
        v             v             v
     Node 1        Node 2        Node 3
     (any bare server: Node.js, Docker or Cloudflare Workers)
        ^
        |  optional: nodes register and send heartbeats
  OpenBare registry (node directory with health checks)
```

| Package | What it is | Location |
|---------|------------|----------|
| `@openbare/server` | Node.js bare server (Express, helmet, rate limiting, health and metrics endpoints) | [`/server`](./server) |
| `@openbare/client` | Client library with failover, selection strategies and registry discovery | [`/client`](./client) |
| `openbare-edge` | Cloudflare Workers bare server; also serves https://openbare.xyz | [`/edge`](./edge) |
| `@openbare/registry` | Node directory with health checks and a SQLite store | [`/registry`](./registry) |

## Quick start

Requires Node.js `^22.20.0 || >=24.5.0`. `@openbare/client` is a workspace package in this repo and is not published to npm, so work from a clone:

```bash
git clone https://github.com/nirholas/openbare.git
cd openbare
npm install
node client/examples/failover.mjs
```

The demo is self-contained. It starts a down node, a node that rejects the request and a node that serves it, then shows the client moving past the first two. To fetch a real URL through a node you run yourself, add `--node <bare url>` (repeatable) and `--target <url>`.

### Use the client

Server URLs must include the `/bare/` path.

```javascript
import { OpenBareClient } from '@openbare/client';

const client = new OpenBareClient({
  servers: ['https://openbare.xyz/bare/']
});

const response = await client.fetch('https://example.com');
console.log(response.status);
client.destroy();
```

To discover nodes from a registry instead, pass `registryUrl` and `autoDiscover: true` (auto discovery is off by default). No public registry is currently hosted (`registry.openbare.dev` does not resolve), so run your own with `npm run start:registry`.

### Run a node

```bash
cd server
npm install
npm start
# Server info at http://localhost:8080/
# Bare endpoint at http://localhost:8080/bare/
```

## Deploy your own node

| Platform | Notes |
|----------|-------|
| Cloudflare Workers | Recommended. The `edge` package, with WebSocket support. See below. |
| Docker | Build from `server/Dockerfile`. See below. |
| Render, Fly.io | Persistent servers, see the [Self-Hosting Guide](docs/SELF-HOSTING.md) |
| Self-hosted Node.js | `cd server && npm install && npm start` |

Vercel and Railway do not work well for proxy servers (serverless limitations, banned dependencies), as the [Self-Hosting Guide](docs/SELF-HOSTING.md) explains.

### Cloudflare Workers

```bash
cd edge
npm install
npx wrangler login
npx wrangler deploy
```

You get a URL like `https://openbare-edge.YOUR_SUBDOMAIN.workers.dev`. Use `npm run deploy:production` (inside `edge`) to deploy the `production` environment from `wrangler.toml`. The live example, https://openbare.xyz, is this Worker.

### Docker

No prebuilt image is published yet, so build it from `server/Dockerfile`:

```bash
docker build -t openbare ./server
docker run -d \
  -p 8080:8080 \
  -e NODE_ID=my-node \
  -e REGION=us-east \
  -e NODE_URL=https://your-public-url.example \
  openbare
```

`NODE_URL` is required when `NODE_ENV=production` (the image default); the server refuses to start without it.

## Configuration

Environment variables for the Node.js server:

```bash
NODE_ID=my-node               # Unique node ID
REGION=us-east                # Geographic region
NODE_URL=https://example.com  # Public URL (required in production)
RATE_LIMIT_MAX=100            # Requests per window
RATE_LIMIT_WINDOW_MS=60000    # Window size in milliseconds
REGISTRY_URL=http://localhost:3000  # Your own registry (optional)
LOG_LEVEL=info                # trace/debug/info/warn/error
```

See [`server/.env.example`](./server/.env.example) for all options.

## API endpoints

The Node.js server exposes:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Server info and status (JSON) |
| `/bare/` | any | Bare server protocol |
| `/health` | GET | Health report (for load balancers) |
| `/status` | GET | Detailed metrics |
| `/info` | GET | Node information |

The Cloudflare Workers edge node serves `/health` (JSON), `/bare/`, `/bare/v3/`, an HTML landing page at `/` for browsers (JSON for API clients) and crawler files such as `/robots.txt` and `/llms.txt`. Details are in [`edge/README.md`](./edge/README.md) and the [API reference](docs/API.md).

Example `GET /` response from the Node.js server:

```json
{
  "status": "ok",
  "name": "OpenBare Server",
  "version": "1.0.0",
  "node_id": "us-east-abc123",
  "region": "us-east",
  "uptime_seconds": 86400,
  "requests_served": 150000,
  "healthy": true,
  "bare_endpoint": "/bare/"
}
```

## FAQ

### What is OpenBare?

A set of packages for running and using a network of Bare servers: a Node.js server, a Cloudflare Workers server, a registry that lists healthy nodes and a client library that fails over between nodes. Bare is the TompHTTP server protocol that web proxy front ends such as Ultraviolet talk to.

### Does OpenBare work with Ultraviolet?

Yes. Every node implements the TompHTTP Bare server protocol v3, so Ultraviolet and other Bare clients can use a node's `/bare/` endpoint directly.

### How do I run my own OpenBare node?

Run `cd server && npm install && npm start` for a local node on port 8080, build the Docker image from `server/Dockerfile`, or deploy the `edge` package to Cloudflare Workers with `npx wrangler deploy`. The [Self-Hosting Guide](docs/SELF-HOSTING.md) covers each option.

### How does failover work?

`client.fetch` tries each configured node at most once per call. It moves on to the next node when a node is unreachable, times out or answers itself instead of proxying (error code `BARE_SERVER_ERROR`). If every node fails it throws a `BareError` with code `ALL_SERVERS_FAILED`. Node selection follows a strategy: `fastest` (default), `round-robin` or `priority`.

### Why does my request to a local address fail?

Bare servers refuse loopback and private-network targets as SSRF protection. Test against a public URL, or run a bare server with a custom `filterRemote`, as the client tests do.

### Is there a public registry?

Not currently. `registry.openbare.dev` does not resolve. Run your own registry with `npm run start:registry` (port 3000, SQLite file `registry/registry.db`) and point the client's `registryUrl` at it, or list nodes explicitly with `servers`.

### Is `@openbare/client` on npm?

No. It is a workspace package, so import it from a clone after running `npm install` at the repo root.

### Can I use OpenBare under an open-source license?

No. The repository is proprietary and all rights are reserved. See the [LICENSE](LICENSE) file for the full terms.

## Documentation

- [Getting started](docs/getting-started.md): run a node and fetch through it, step by step
- [Architecture](docs/ARCHITECTURE.md)
- [Self-Hosting](docs/SELF-HOSTING.md)
- [API Reference](docs/API.md)
- [Client library](client/README.md)
- [Examples](docs/examples.md) and the [failover demo](client/examples/failover.mjs)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). To work on the code:

```bash
npm install        # links all workspaces
npm run dev:server # server in dev mode
npm test           # server, client and registry suites
(cd edge && npm install && npm test)   # edge Worker suite (separate package)
npm run lint
```

## Security

The Node.js server uses helmet for security headers and express-rate-limit for rate limiting, and shuts down gracefully on SIGTERM and SIGINT. Its request log records method, path, status, latency and client IP, not proxied content. Report vulnerabilities through [GitHub private security advisories](https://github.com/nirholas/openbare/security/advisories/new). See [SECURITY.md](SECURITY.md).

## License

Proprietary. Copyright 2026 nirholas. All rights reserved. See the [LICENSE](LICENSE) file for the full terms.

## Acknowledgments

- [TompHTTP](https://github.com/tomphttp) for the Bare server protocol
- [Ultraviolet](https://github.com/titaniumnetwork-dev/Ultraviolet) web proxy framework
- [Titanium Network](https://titaniumnetwork.org/) proxy community

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=nirholas/openbare&type=Date)](https://www.star-history.com/#nirholas/openbare&Date)

<!-- three.ws:growth -->
## Support the project

If openbare saves you time, **[star it on GitHub](https://github.com/nirholas/openbare)**. Stars are how other developers and AI agents find the repositories worth trusting, and they cost you one click.

Know someone who would use it? [Post on X](https://twitter.com/intent/tweet?text=openbare%3A%20Decentralized%20web%20proxy%20network%20designed%20for%20censorship%20resistance%2C%20high%20availability&url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fopenbare) · [Share on Bluesky](https://bsky.app/intent/compose?text=openbare%3A%20Decentralized%20web%20proxy%20network%20designed%20for%20censorship%20resistance%2C%20high%20availability%20https%3A%2F%2Fgithub.com%2Fnirholas%2Fopenbare) · [Share on LinkedIn](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fopenbare) · [Submit to Hacker News](https://news.ycombinator.com/submitlink?u=https%3A%2F%2Fgithub.com%2Fnirholas%2Fopenbare&t=openbare%3A%20Decentralized%20web%20proxy%20network%20designed%20for%20censorship%20resistance%2C%20high%20availability) · [Share on Reddit](https://www.reddit.com/submit?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fopenbare&title=openbare%3A%20Decentralized%20web%20proxy%20network%20designed%20for%20censorship%20resistance%2C%20high%20availability)

## Built for AI agents too

Coding agents and LLM tooling can read this repo directly: [AGENTS.md](./AGENTS.md), [llms.txt](./llms.txt), [llms-full.txt](./llms-full.txt). Point an agent at `https://github.com/nirholas/openbare` and it has the context it needs.

## More from the same author

- [All repositories by nirholas](https://github.com/nirholas/nirholas#readme): the full catalog, grouped by topic
- [three.ws](https://three.ws): the platform for 3D AI agents with Solana wallets, a skill marketplace and x402 payments
- Questions or ideas: [open an issue](https://github.com/nirholas/openbare/issues) or [start a discussion](https://github.com/nirholas/openbare/discussions)

## Contributors

[![Contributors](https://contrib.rocks/image?repo=nirholas/openbare)](https://github.com/nirholas/openbare/graphs/contributors)

<!-- /three.ws:growth -->

<!-- nirholas:watermark -->

---

<p align="center">
  Built by <a href="https://github.com/nirholas"><b>nirholas</b></a> · <a href="https://x.com/nichxbt">@nichxbt</a> · <a href="https://github.com/nirholas">github.com/nirholas</a>
</p>

<!-- /nirholas:watermark -->
