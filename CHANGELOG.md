# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Security

- Dev tooling: eslint 10 in the root and `edge/` drops the vulnerable `glob` 7 chain (GHSA-c6wh-w8c3-cv3g); `cross-spawn` is 7.1.2 everywhere (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f).
- `edge/`: wrangler 4.172.1, whose miniflare ships `ws` 8.23.1 (GHSA-37g9-w4hg-h9qr). `npm audit` reports 0 vulnerabilities in both lockfiles.

### Fixed

- `edge/`: the `/bare/` info endpoint reported `https://github.com/nirholas/SPA-OS` as the project repository; it now reports this repository.
- Client: every proxied request now carries a `Host` header for the target. The Bare v3 server does not set one, so real origins answered 400 and `client.fetch` never returned a usable page.
- Client: a node that answers itself instead of proxying (blocked target, URL missing `/bare/`) is now a `BARE_SERVER_ERROR` the client fails over from, instead of its 4xx/5xx being returned as the page.
- Client: failover no longer loops forever when three or more nodes are configured and the first two fail.
- Client: `setStrategy()` now changes the strategy the pool uses (it was a no-op).
- Client: `Discovery` accepts a registry base URL (`http://localhost:3000`) and reads `/nodes`, as the README shows.
- `npm run typecheck` works (the client had no `tsconfig.json`).

### Added

- `edge/`: the Worker now serves an HTML landing page at `/` to clients that accept `text/html` (JSON health is unchanged for API clients), plus `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/.well-known/security.txt` and a 1200x630 `/og.png`, with canonical, Open Graph, Twitter card and JSON-LD metadata. Covered by `edge/test/site.test.js`.
- `client/examples/failover.mjs`, a runnable failover demo, with integration tests against real bare servers.
- `docs/getting-started.md` walkthrough, a rewritten `llms.txt` and `llms-full.txt`, corrected package metadata.

## [1.0.0] - 2026-02-11

### Added

- Initial release
