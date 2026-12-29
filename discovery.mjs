// Publishes Harborview Hotel's MCP Server Card (/mcp/server-card), AI Catalog (/.well-known/ai-catalog.json),
// and optional TensorPass domain verification file (/.well-known/tensorpass-site.txt).

export const MCP_PATH = '/api/mcp';
export const SERVER_CARD_PATH = '/mcp/server-card';
export const AI_CATALOG_PATH = '/.well-known/ai-catalog.json';
export const SITE_KEY_PATH = '/.well-known/tensorpass-site.txt';
export const SERVER_CARD_TYPE = 'application/mcp-server-card+json';
export const AI_CATALOG_TYPE = 'application/ai-catalog+json';

const SERVER_CARD_SCHEMA = 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json';

function forwardedProto(request) {
  const header = request.headers?.['x-forwarded-proto'];
  if (typeof header !== 'string') {
    return null;
  }
  const first = header.split(',')[0].trim().toLowerCase();
  return first === 'https' || first === 'http' ? first : null;
}

export function requestOrigin(request, fallbackPort = 4710) {
  const scheme = request.socket?.encrypted || forwardedProto(request) === 'https' ? 'https' : 'http';
  const host = typeof request.headers?.host === 'string' ? request.headers.host.trim() : '';
  if (host && !/[\s/@?#\\]/.test(host)) {
    try {
      const parsed = new URL(`${scheme}://${host}`);
      if (
        parsed.origin !== 'null'
        && parsed.hostname
        && !parsed.username
        && !parsed.password
        && parsed.pathname === '/'
        && !parsed.search
        && !parsed.hash
      ) {
        return parsed.origin;
      }
    } catch {
      // Fall back to localhost below.
    }
  }
  return `http://localhost:${fallbackPort}`;
}

export function serverCard(origin) {
  return {
    $schema: SERVER_CARD_SCHEMA,
    name: 'harborview-hotel-concierge',
    title: 'Harborview Hotel Concierge',
    version: '1.0.0',
    description: 'Search rooms, nearby attractions, amenities, policies, and contact info for Harborview Hotel.',
    remotes: [{ type: 'streamable-http', url: new URL(MCP_PATH, origin).href }],
  };
}

export function aiCatalog() {
  return {
    specVersion: '1.0',
    entries: [
      {
        identifier: 'urn:air:harborview-hotel:mcp:concierge',
        type: SERVER_CARD_TYPE,
        url: SERVER_CARD_PATH,
      },
    ],
  };
}

export function serveDiscovery(request, response, pathname, { port = 4710, siteKey = '' } = {}) {
  if (pathname === SITE_KEY_PATH) {
    if (!siteKey) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Site key not configured.\n');
      return true;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return true;
    }
    const body = `tensorpass-key=${siteKey}\n`;
    response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    response.end(request.method === 'HEAD' ? undefined : body);
    return true;
  }

  let contentType;
  let document;
  if (pathname === SERVER_CARD_PATH) {
    contentType = SERVER_CARD_TYPE;
    document = serverCard(requestOrigin(request, port));
  } else if (pathname === AI_CATALOG_PATH) {
    contentType = AI_CATALOG_TYPE;
    document = aiCatalog();
  } else {
    return false;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return true;
  }

  const body = `${JSON.stringify(document, null, 2)}\n`;
  response.writeHead(200, { 'content-type': `${contentType}; charset=utf-8` });
  response.end(request.method === 'HEAD' ? undefined : body);
  return true;
}
