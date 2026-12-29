import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROOMS, SURROUNDINGS, getHotelInfo, getSurroundings, searchRooms } from './hotel.mjs';
import { corsHeaders, originAllowed } from './cors.mjs';
import { aiCatalog, requestOrigin, serverCard } from './discovery.mjs';
import { createAppServer } from './server.mjs';

test('searchRooms returns all rooms when called with no arguments', () => {
  const result = searchRooms({});
  assert.equal(result.rooms.length, ROOMS.length);
});

test('searchRooms filters by category, maxPriceUsd, guests, and amenity', () => {
  assert.deepEqual(searchRooms({ category: 'villa' }).rooms.map((r) => r.id), ['tropical-villa']);
  assert.deepEqual(searchRooms({ maxPriceUsd: 100 }).rooms.map((r) => r.id), ['pool-view-room']);
  assert.equal(searchRooms({ guests: 4 }).rooms.length, 2);
  assert.deepEqual(searchRooms({ amenity: 'private pool' }).rooms.map((r) => r.id), ['tropical-villa']);
  assert.deepEqual(searchRooms({ maxPriceUsd: '120', guests: '3' }).rooms.map((r) => r.id), ['deluxe-suite']);
});

test('searchRooms rejects invalid numeric filters with clear errors', () => {
  assert.match(searchRooms({ maxPriceUsd: -5 }).error, /maxPriceUsd must be a positive number/);
  assert.match(searchRooms({ maxPriceUsd: 0 }).error, /maxPriceUsd must be a positive number/);
  assert.match(searchRooms({ guests: 'two' }).error, /guests must be a positive number/);
});

test('getSurroundings filters by type and distance', () => {
  assert.equal(getSurroundings({}).attractions.length, SURROUNDINGS.length);
  assert.deepEqual(getSurroundings({ type: 'beach' }).attractions.map((a) => a.id), ['harborview-beach']);
  assert.deepEqual(
    getSurroundings({ maxDistanceKm: 1.6 }).attractions.map((a) => a.id),
    ['old-town-temple', 'central-botanical-park'],
  );
  assert.match(getSurroundings({ maxDistanceKm: -1 }).error, /maxDistanceKm must be a positive number/);
});

test('getHotelInfo supports each topic and rejects unknown topics', () => {
  assert.equal(getHotelInfo({ topic: 'about' }).founded, 1960);
  assert.ok(Array.isArray(getHotelInfo({ topic: 'amenities' }).amenities));
  assert.equal(getHotelInfo({ topic: 'policies' }).policies.checkIn, '14:00');
  assert.ok(getHotelInfo({ topic: 'contact' }).contact.email);
  assert.match(getHotelInfo({ topic: 'secret' }).error, /topic must be one of/);
});

test('CORS allows configured origins and reflects requested MCP headers', () => {
  assert.equal(originAllowed('https://example.com', 'https://example.com'), true);
  assert.equal(originAllowed('https://evil.com', 'https://example.com'), false);
  const headers = corsHeaders({
    origin: 'https://example.com',
    allowed: 'https://example.com',
    requestedHeaders: 'content-type, mcp-method',
  });
  assert.equal(headers['Access-Control-Allow-Origin'], 'https://example.com');
  assert.equal(headers['Access-Control-Allow-Headers'], 'content-type, mcp-method');
});

test('discovery helpers produce valid server card and AI catalog URLs', () => {
  const origin = requestOrigin({ headers: { host: 'harborview.example', 'x-forwarded-proto': 'https' } });
  assert.equal(origin, 'https://harborview.example');
  assert.equal(serverCard(origin).remotes[0].url, 'https://harborview.example/api/mcp');
  assert.equal(aiCatalog().entries[0].url, '/mcp/server-card');
});

test('HTTP server serves catalog, discovery, site-key verification, and MCP tool calls', async () => {
  const server = createAppServer({ port: 0, siteKey: 'tpk_demo_test' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.match(html, /data-site-key="tpk_demo_test"/);
    assert.match(html, /<aiconnect-chat/);

    const siteTxt = await fetch(`${base}/.well-known/tensorpass-site.txt`);
    assert.equal(siteTxt.status, 200);
    assert.equal((await siteTxt.text()).trim(), 'tensorpass-key=tpk_demo_test');

    const card = await fetch(`${base}/mcp/server-card`);
    assert.equal(card.status, 200);
    assert.equal((await card.json()).remotes[0].url, `${base}/api/mcp`);

    const blocked = await fetch(`${base}/server.mjs`);
    assert.equal(blocked.status, 404);

    const traversal = await fetch(`${base}/img/../server.mjs`);
    assert.equal(traversal.status, 404);

    const forbidden = await fetch(`${base}/api/mcp`, {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    assert.equal(forbidden.status, 403);

    const mcpRes = await fetch(`${base}/api/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'search_rooms', arguments: { maxPriceUsd: 100 } },
      }),
    });
    assert.equal(mcpRes.status, 200);
    const raw = await mcpRes.text();
    assert.match(raw, /pool-view-room/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
