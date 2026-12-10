/**
 * Public site tests: the HTML landing page, crawler files and the Bare info endpoint
 * served by the edge worker at https://openbare.xyz.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';

import worker from '../src/index.js';

const ORIGIN = 'https://openbare.xyz';

function get(path, headers = {}) {
  return worker.fetch(new Request(`${ORIGIN}${path}`, { headers }), { BARE_VERSION: '3' }, {});
}

describe('landing page at /', () => {
  const browserAccept = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';

  it('serves HTML to a browser', async () => {
    const res = await get('/', { accept: browserAccept });
    assert.strictEqual(res.status, 200);
    assert.match(res.headers.get('content-type'), /^text\/html/);
    assert.match(res.headers.get('vary') || '', /accept/i);
  });

  it('has a unique title, meta description and canonical link', async () => {
    const html = await (await get('/', { accept: browserAccept })).text();
    assert.match(html, /<title>[^<]{20,70}<\/title>/);
    const description = html.match(/<meta name="description" content="([^"]+)"/);
    assert.ok(description, 'meta description missing');
    assert.ok(description[1].length >= 70 && description[1].length <= 175, `description length ${description[1].length}`);
    assert.match(html, /<link rel="canonical" href="https:\/\/openbare\.xyz\/">/);
    assert.match(html, /<h1>OpenBare<\/h1>/);
  });

  it('has Open Graph and Twitter tags with an absolute image URL', async () => {
    const html = await (await get('/', { accept: browserAccept })).text();
    assert.match(html, /<meta property="og:image" content="https:\/\/openbare\.xyz\/og\.png">/);
    assert.match(html, /<meta property="og:title" content="[^"]+">/);
    assert.match(html, /<meta property="og:description" content="[^"]+">/);
    assert.match(html, /<meta property="og:url" content="https:\/\/openbare\.xyz\/">/);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(html, /<meta name="twitter:image" content="https:\/\/openbare\.xyz\/og\.png">/);
  });

  it('embeds JSON-LD that parses and matches the page', async () => {
    const html = await (await get('/', { accept: browserAccept })).text();
    const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(block, 'JSON-LD missing');
    const data = JSON.parse(block[1]);
    assert.strictEqual(data['@context'], 'https://schema.org');
    assert.strictEqual(data['@type'], 'SoftwareApplication');
    assert.strictEqual(data.name, 'OpenBare');
    assert.strictEqual(data.url, 'https://openbare.xyz/');
    assert.ok(html.includes(data.name));
  });

  it('keeps the JSON health response for API clients', async () => {
    for (const headers of [{}, { accept: 'application/json' }, { accept: '*/*' }]) {
      const res = await get('/', headers);
      assert.match(res.headers.get('content-type'), /^application\/json/);
      const body = await res.json();
      assert.strictEqual(body.status, 'ok');
      assert.strictEqual(body.service, 'openbare-edge');
    }
  });

  it('keeps /health as JSON even for a browser', async () => {
    const res = await get('/health', { accept: browserAccept });
    assert.match(res.headers.get('content-type'), /^application\/json/);
  });
});

describe('crawler and discovery files', () => {
  it('robots.txt allows every crawler and points at the sitemap', async () => {
    const res = await get('/robots.txt');
    assert.strictEqual(res.status, 200);
    assert.match(res.headers.get('content-type'), /^text\/plain/);
    const text = await res.text();
    assert.match(text, /^User-agent: \*$/m);
    assert.match(text, /^Allow: \/$/m);
    assert.ok(!/^Disallow:\s*\S/m.test(text), 'robots.txt must not disallow anything');
    assert.match(text, /^Sitemap: https:\/\/openbare\.xyz\/sitemap\.xml$/m);
  });

  it('sitemap.xml lists the home page', async () => {
    const res = await get('/sitemap.xml');
    assert.strictEqual(res.status, 200);
    assert.match(res.headers.get('content-type'), /xml/);
    const text = await res.text();
    assert.match(text, /<loc>https:\/\/openbare\.xyz\/<\/loc>/);
  });

  it('llms.txt describes the project and links the repository', async () => {
    const res = await get('/llms.txt');
    assert.strictEqual(res.status, 200);
    assert.match(res.headers.get('content-type'), /^text\/plain/);
    const text = await res.text();
    assert.match(text, /^# OpenBare$/m);
    assert.match(text, /^> .+/m);
    assert.ok(text.includes('https://github.com/nirholas/openbare'));
  });

  it('security.txt names a contact and an expiry', async () => {
    const res = await get('/.well-known/security.txt');
    assert.strictEqual(res.status, 200);
    const text = await res.text();
    assert.match(text, /^Contact: https:\/\/github\.com\/nirholas\/openbare\/security\/advisories\/new$/m);
    assert.match(text, /^Expires: \d{4}-\d{2}-\d{2}T/m);
  });

  it('og.png is a 1200x630 PNG', async () => {
    const res = await get('/og.png');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get('content-type'), 'image/png');
    const bytes = new Uint8Array(await res.arrayBuffer());
    assert.deepStrictEqual([...bytes.slice(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    const view = new DataView(bytes.buffer);
    assert.strictEqual(view.getUint32(16), 1200);
    assert.strictEqual(view.getUint32(20), 630);
    assert.ok(bytes.length < 1_000_000);
  });

  it('answers HEAD without a body', async () => {
    const res = await worker.fetch(new Request(`${ORIGIN}/robots.txt`, { method: 'HEAD' }), {}, {});
    assert.strictEqual(res.status, 200);
    assert.strictEqual(await res.text(), '');
  });
});

describe('/bare/ info endpoint', () => {
  it('points at the OpenBare repository', async () => {
    const res = await get('/bare/');
    const body = await res.json();
    assert.strictEqual(body.project.repository, 'https://github.com/nirholas/openbare');
  });
});
