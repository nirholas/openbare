# openbare

> Decentralized, censorship-resistant web proxy network on the TompHTTP Bare server protocol v3: a Node.js bare server, a node registry, a Cloudflare Workers edge server and a client that fails over between nodes. Compatible with Ultraviolet and other TompHTTP clients.

### Terminal Management

- **Always use background terminals** (`isBackground: true`) for every command so a terminal ID is returned
- **Always kill the terminal** after the command completes, whether it succeeds or fails never leave terminals open
- Do not reuse foreground shell sessions stale sessions block future terminal operations in Codespaces
- In GitHub Codespaces, agent-spawned terminals may be hidden they still work. Do not assume a terminal is broken if you cannot see it
- If a terminal appears unresponsive, kill it and create a new one rather than retrying in the same terminal
