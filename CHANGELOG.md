# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Fixed

- Client: every proxied request now carries a `Host` header for the target. The Bare v3 server does not set one, so real origins answered 400 and `client.fetch` never returned a usable page.
- Client: a node that answers itself instead of proxying (blocked target, URL missing `/bare/`) is now a `BARE_SERVER_ERROR` the client fails over from, instead of its 4xx/5xx being returned as the page.
- Client: failover no longer loops forever when three or more nodes are configured and the first two fail.
- Client: `setStrategy()` now changes the strategy the pool uses (it was a no-op).
- Client: `Discovery` accepts a registry base URL (`http://localhost:3000`) and reads `/nodes`, as the README shows.
- `npm run typecheck` works (the client had no `tsconfig.json`).

### Added

- `client/examples/failover.mjs`, a runnable failover demo, with integration tests against real bare servers.
- `docs/getting-started.md` walkthrough, a rewritten `llms.txt` and `llms-full.txt`, corrected package metadata.

## [1.0.0] - 2026-02-11

### Added

- Initial release
