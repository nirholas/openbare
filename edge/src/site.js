/**
 * Public site for https://openbare.xyz: the HTML landing page and the crawler files
 * (robots.txt, sitemap.xml, llms.txt, security.txt, og.png).
 *
 * The JSON health response at / stays for API clients; a browser or crawler that sends
 * `Accept: text/html` gets the landing page instead.
 */

import { OG_IMAGE_BASE64 } from './og-image.js';

export const SITE_URL = 'https://openbare.xyz';
export const REPOSITORY_URL = 'https://github.com/nirholas/openbare';

const TITLE = 'OpenBare: decentralized, censorship-resistant web proxy network';
const DESCRIPTION =
  'OpenBare is a decentralized web proxy network built on the TompHTTP Bare v3 protocol, with Cloudflare Workers and Node.js nodes and a client that fails over between them.';

const CACHE = 'public, max-age=3600';

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'OpenBare',
  description: DESCRIPTION,
  url: `${SITE_URL}/`,
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Any',
  sameAs: [REPOSITORY_URL],
  author: { '@type': 'Person', name: 'nirholas', url: 'https://github.com/nirholas' },
};

const LANDING_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${TITLE}</title>
<meta name="description" content="${DESCRIPTION}">
<link rel="canonical" href="${SITE_URL}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="OpenBare">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${DESCRIPTION}">
<meta property="og:url" content="${SITE_URL}/">
<meta property="og:image" content="${SITE_URL}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="OpenBare: decentralized web proxy network">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${TITLE}">
<meta name="twitter:description" content="${DESCRIPTION}">
<meta name="twitter:image" content="${SITE_URL}/og.png">
<script type="application/ld+json">${JSON.stringify(JSON_LD)}</script>
<style>
:root{color-scheme:dark light;--bg:#0b0d12;--panel:#12151d;--line:#242a38;--fg:#e7eaf3;--muted:#98a1b8;--accent:#6ea8fe}
@media(prefers-color-scheme:light){:root{--bg:#f7f8fb;--panel:#fff;--line:#e3e7ef;--fg:#131722;--muted:#5b6479;--accent:#2563eb}}
*,*::before,*::after{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 ui-sans-serif,-apple-system,"Segoe UI",Inter,Roboto,sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:860px;margin:0 auto;padding:56px 20px 40px}
h1{margin:0 0 12px;font-size:clamp(34px,6vw,52px);letter-spacing:-.035em;line-height:1.05}
h2{margin:40px 0 8px;font-size:22px;letter-spacing:-.02em}
p{margin:0 0 14px}
.lede{color:var(--muted);font-size:19px;max-width:64ch}
a{color:var(--accent);text-underline-offset:3px}
a:hover{text-decoration-thickness:2px}
a:focus-visible,.btn:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:4px}
.cta{display:flex;gap:11px;flex-wrap:wrap;margin:26px 0 0}
.btn{display:inline-block;background:var(--accent);color:#fff;border-radius:11px;padding:11px 19px;font-weight:600;font-size:15px;text-decoration:none;transition:filter .15s ease,transform .15s ease}
.btn:hover{filter:brightness(1.1)}
.btn:active{transform:translateY(1px)}
.btn.ghost{background:transparent;color:var(--fg);border:1px solid var(--line)}
.btn.ghost:hover{border-color:var(--accent);filter:none}
pre{background:var(--panel);border:1px solid var(--line);border-radius:11px;padding:15px;overflow-x:auto;font-size:13.5px;line-height:1.6}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
:not(pre)>code{background:var(--panel);border:1px solid var(--line);border-radius:5px;padding:.1em .38em;font-size:.9em}
ul{padding-left:20px;margin:0 0 14px}
li{margin:4px 0}
footer{max-width:860px;margin:0 auto;padding:24px 20px 48px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}
</style>
</head>
<body>
<main>
<h1>OpenBare</h1>
<p class="lede">A decentralized, censorship-resistant web proxy network. Nodes speak the TompHTTP Bare server protocol v3, so they work with Ultraviolet and other Bare clients. The <code>@openbare/client</code> library fails over between nodes for you.</p>
<div class="cta">
<a class="btn" href="${REPOSITORY_URL}#readme">Read the README</a>
<a class="btn ghost" href="${REPOSITORY_URL}/blob/main/docs/getting-started.md">Getting started</a>
<a class="btn ghost" href="/health">Node health (JSON)</a>
</div>

<h2>What you can do</h2>
<ul>
<li>Fetch pages through a pool of Bare nodes with automatic failover.</li>
<li>Run your own node on Cloudflare Workers (the <code>edge</code> package, which serves this site) or on Node.js with Docker.</li>
<li>List your nodes in a registry so clients can discover them.</li>
</ul>

<h2>Use this node</h2>
<p>This host is a Bare v3 node. Point the client at its <code>/bare/</code> endpoint (the full path is required). <code>@openbare/client</code> is a workspace package in the repository and is not published to npm, so import it from a clone.</p>
<pre><code>import { OpenBareClient } from '@openbare/client';

const client = new OpenBareClient({
  servers: ['https://openbare.xyz/bare/']
});

const response = await client.fetch('https://example.com');</code></pre>

<h2>Endpoints on this host</h2>
<ul>
<li><code>/health</code>: JSON status of this edge node</li>
<li><code>/bare/</code>: Bare server manifest; <code>/bare/v3/</code>: the Bare v3 protocol</li>
</ul>

<h2>Source and docs</h2>
<ul>
<li><a href="${REPOSITORY_URL}">github.com/nirholas/openbare</a>: server, client, registry and edge worker</li>
<li><a href="${REPOSITORY_URL}/blob/main/docs/ARCHITECTURE.md">Architecture</a>, <a href="${REPOSITORY_URL}/blob/main/docs/SELF-HOSTING.md">self-hosting</a> and <a href="${REPOSITORY_URL}/blob/main/docs/API.md">API reference</a></li>
<li><a href="/llms.txt">llms.txt</a> for AI assistants</li>
</ul>
</main>
<footer>Source code and documentation are on GitHub. Built on the <a href="https://github.com/tomphttp">TompHTTP</a> Bare protocol.</footer>
</body>
</html>
`;

const ROBOTS_TXT = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

const SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}/</loc><lastmod>2026-12-10</lastmod></url>
</urlset>
`;

const LLMS_TXT = `# OpenBare

> ${DESCRIPTION}

OpenBare has four parts: a Node.js bare server, a node registry, a Cloudflare Workers edge server (this host) and a JavaScript client that fails over between nodes. Bare servers refuse loopback and private-network targets.

## Use

- Bare endpoint on this host: ${SITE_URL}/bare/ (the client needs the full path, including /bare/)
- Node status (JSON): ${SITE_URL}/health

## Docs

- [README](${REPOSITORY_URL}/blob/main/README.md): overview, architecture, deployment options, configuration
- [Getting started](${REPOSITORY_URL}/blob/main/docs/getting-started.md): run a node and fetch a page through it
- [Architecture](${REPOSITORY_URL}/blob/main/docs/ARCHITECTURE.md)
- [Self-hosting](${REPOSITORY_URL}/blob/main/docs/SELF-HOSTING.md)
- [API reference](${REPOSITORY_URL}/blob/main/docs/API.md)
- [Client library](${REPOSITORY_URL}/blob/main/client/README.md)

## Source

- [GitHub repository](${REPOSITORY_URL})
`;

const SECURITY_TXT = `Contact: ${REPOSITORY_URL}/security/advisories/new
Expires: 2027-12-10T00:00:00.000Z
Canonical: ${SITE_URL}/.well-known/security.txt
Policy: ${REPOSITORY_URL}/blob/main/SECURITY.md
`;

function decodeBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

let ogImageBytes = null;

/** True when the client asks for HTML (browsers and search crawlers do; API clients do not). */
export function acceptsHtml(request) {
  return (request.headers.get('accept') || '').toLowerCase().includes('text/html');
}

function respond(request, body, contentType, extraHeaders = {}) {
  return new Response(request.method === 'HEAD' ? null : body, {
    status: 200,
    headers: { 'Content-Type': contentType, 'Cache-Control': CACHE, ...extraHeaders },
  });
}

/** The landing page. The caller decides when to serve it (see acceptsHtml). */
export function handleLandingPage(request, corsHeaders) {
  return respond(request, LANDING_HTML, 'text/html; charset=utf-8', { Vary: 'Accept', ...corsHeaders });
}

/** Static crawler and discovery files. Returns null for any other path. */
export function handleSiteFile(request, path, corsHeaders) {
  switch (path) {
    case '/robots.txt':
      return respond(request, ROBOTS_TXT, 'text/plain; charset=utf-8', corsHeaders);
    case '/sitemap.xml':
      return respond(request, SITEMAP_XML, 'application/xml; charset=utf-8', corsHeaders);
    case '/llms.txt':
      return respond(request, LLMS_TXT, 'text/plain; charset=utf-8', corsHeaders);
    case '/.well-known/security.txt':
      return respond(request, SECURITY_TXT, 'text/plain; charset=utf-8', corsHeaders);
    case '/og.png':
      ogImageBytes ||= decodeBase64(OG_IMAGE_BASE64);
      return respond(request, ogImageBytes, 'image/png', { 'Cache-Control': 'public, max-age=86400', ...corsHeaders });
    default:
      return null;
  }
}
