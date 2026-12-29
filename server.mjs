// Serves the Harborview Hotel site, /api/catalog JSON, MCP discovery documents, and the stateless
// Streamable HTTP MCP server at /api/mcp used by AI Connect (<aiconnect-chat>).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import {
  HOTEL_INFO,
  HOTEL_TOOLS,
  ROOMS,
  SURROUNDINGS,
  getHotelInfo,
  getSurroundings,
  searchRooms,
} from './hotel.mjs';
import { prepareMcp } from './cors.mjs';
import { serveDiscovery } from './discovery.mjs';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT ?? 4710);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN ?? '';
const SITE_KEY = (process.env.TENSORPASS_SITE_KEY ?? '').trim();

const STATIC_FILES = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/app.js', 'app.js'],
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function escapeHtmlAttr(value) {
  return value.replace(/[&"<>]/g, (char) => ({
    '&': '&amp;',
    '"': '&quot;',
    '<': '&lt;',
    '>': '&gt;',
  })[char]);
}

function createHotelMcpServer() {
  const server = new Server(
    { name: 'harborview-hotel-concierge', version: '1.0.0' },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: HOTEL_TOOLS }));

  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const args = params.arguments ?? {};
    let result;
    switch (params.name) {
      case 'search_rooms':
        result = searchRooms(args);
        break;
      case 'get_surroundings':
        result = getSurroundings(args);
        break;
      case 'get_hotel_info':
        result = getHotelInfo(args);
        break;
      default:
        return { isError: true, content: [{ type: 'text', text: `Unknown tool: ${params.name}` }] };
    }

    if ('error' in result) {
      return { isError: true, content: [{ type: 'text', text: result.error }] };
    }
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  });

  return server;
}

async function handleMcp(request, response) {
  if (prepareMcp(request, response, ALLOWED_ORIGIN)) {
    return;
  }
  const server = createHotelMcpServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  response.on('close', () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(request, response);
}

async function handleCatalog(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const body = JSON.stringify({ hotel: HOTEL_INFO, rooms: ROOMS, surroundings: SURROUNDINGS });
  response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
  response.end(request.method === 'HEAD' ? undefined : body);
}

async function handleStatic(request, response, pathname, siteKey = SITE_KEY) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let filePath = null;
  if (STATIC_FILES.has(pathname)) {
    filePath = join(ROOT, STATIC_FILES.get(pathname));
  } else if (pathname.startsWith('/img/')) {
    const candidate = normalize(join(ROOT, pathname));
    const imgRoot = join(ROOT, 'img') + sep;
    if (candidate.startsWith(imgRoot) && extname(candidate).toLowerCase() === '.png') {
      filePath = candidate;
    }
  }

  if (!filePath) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found\n');
    return;
  }

  try {
    let data = await readFile(filePath);
    const ext = extname(filePath).toLowerCase();
    if (ext === '.html' && siteKey) {
      const html = data.toString('utf-8').replace(
        'data-aiconnect-script',
        `data-aiconnect-script data-site-key="${escapeHtmlAttr(siteKey)}"`,
      );
      data = Buffer.from(html, 'utf-8');
    }
    response.writeHead(200, { 'content-type': MIME_TYPES[ext] ?? 'application/octet-stream' });
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found\n');
      return;
    }
    throw error;
  }
}

export function createAppServer({ port = PORT, siteKey = SITE_KEY } = {}) {
  return createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    if (serveDiscovery(request, response, pathname, { port, siteKey })) {
      return;
    }
    let task;
    if (pathname === '/api/mcp') {
      task = handleMcp(request, response);
    } else if (pathname === '/api/catalog') {
      task = handleCatalog(request, response);
    } else {
      task = handleStatic(request, response, pathname, siteKey);
    }
    task.catch((error) => {
      console.error(error);
      if (!response.headersSent) {
        response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end('Internal server error\n');
      } else {
        response.end();
      }
    });
  });
}

const isMain = process.argv[1] && normalize(process.argv[1]) === normalize(fileURLToPath(import.meta.url));
if (isMain) {
  createAppServer().listen(PORT, () => {
    console.log(`Harborview Hotel + AI Connect Concierge running on http://localhost:${PORT}`);
    console.log(`MCP endpoint: http://localhost:${PORT}/api/mcp`);
  });
}
