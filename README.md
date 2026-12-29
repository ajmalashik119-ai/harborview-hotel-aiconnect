# Harborview Hotel — TensorPass AI Connect Concierge Demo

![Harborview Hotel AI Connect Concierge Demo](img/demo-preview.png)

A modern hotel website featuring a live **AI Concierge** powered by [TensorPass AI Connect](https://github.com/tensorpass/aiconnect) and a stateless [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server.

Visitors ask questions about rooms, nightly rates, nearby attractions, amenities, and hotel policies using **their own AI account** (ChatGPT, Claude, Gemini, OpenRouter, or API keys) through AI Wallet or the TensorPass app — **zero server-side LLM bill and zero provider keys on the server.**

## Architecture

```mermaid
sequenceDiagram
    participant Visitor as Visitor's Browser
    participant Chat as <aiconnect-chat>
    participant Wallet as AI Wallet / OpenRouter
    participant Server as Harborview Hotel (server.mjs)
    Visitor->>Chat: "Rooms under $130 for 2 guests"
    Chat->>Wallet: Send prompt + tool schemas
    Wallet-->>Chat: Tool call: search_rooms({ maxPriceUsd: 130, guests: 2 })
    Chat->>Server: POST /api/mcp
    Server-->>Chat: Matching rooms JSON (from hotel.mjs)
    Chat->>Wallet: Conversation + tool result
    Wallet-->>Chat: Streamed concierge answer
```

Both the website UI (`/api/catalog`) and the MCP server (`/api/mcp`) read from the same data module (`hotel.mjs`), so the cards on the page and the AI concierge answers always stay in sync.

## Features

- **Zero-build Web Component integration:** Uses `<aiconnect-chat variant="inline">` loaded from jsDelivr (`@tensorpass/aiconnect-elements`).
- **3 read-only MCP tools** (`readOnlyHint: true`, `openWorldHint: false`):
  | Tool | What it does |
  | --- | --- |
  | `search_rooms` | Filters rooms by `category`, `maxPriceUsd`, `guests`, or `amenity`. |
  | `get_surroundings` | Finds nearby attractions by `type` (`beach`, `temple`, `park`) or `maxDistanceKm`. |
  | `get_hotel_info` | Returns hotel heritage story, amenities, check-in/out policies, and contact info. |
- **MCP discovery:** Serves `/mcp/server-card`, `/.well-known/ai-catalog.json`, and `<link rel="mcp">`.
- **Site-key ready:** Set `TENSORPASS_SITE_KEY=tpk_...` to inject `data-site-key` into `index.html` and serve `/.well-known/tensorpass-site.txt` automatically.
- **Light & dark theming:** Header toggle overriding `--aic-*` CSS custom properties to match the coastal resort palette.
- **Origin protection:** Enforces MCP origin checks (403 for disallowed cross-origin callers, configurable via `ALLOWED_ORIGIN`).
- **Automated tests:** `node:test` unit + HTTP integration tests covering tools, validation, CORS, discovery, site-key verification, and static path safety.

## Quickstart

Requires **Node.js 20+**.

```bash
npm install
npm test
npm start
```

Open `http://localhost:4710`.

To try the concierge:
1. Install [AI Wallet](https://tensorpass.app/wallet) (Chrome/Edge/Brave/Opera/Firefox) and connect an AI account, **or** click **Sign in with OpenRouter** inside the chat widget.
2. Ask one of the suggested questions, such as *"Rooms under $130 for 2 guests"* or *"Attractions within 1.6 km"*.

## Optional Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4710` | Port for the HTTP and MCP server |
| `TENSORPASS_SITE_KEY` | *(empty)* | Public `tpk_...` site key for free answers, TensorPass sign-in, and Explore discovery |
| `ALLOWED_ORIGIN` | *(empty)* | Comma-separated origins allowed to call `/api/mcp` cross-origin (or `*`) |

## Project Files

| File | Responsibility |
| --- | --- |
| `index.html` | Landing page, `<aiconnect-chat>`, and MCP discovery `<link>` |
| `styles.css` | Responsive layout, coastal theme, and light/dark `--aic-*` overrides |
| `app.js` | Loads `/api/catalog`, handles room category filtering and theme toggle |
| `hotel.mjs` | Single source of truth for hotel data and the 3 MCP tool handlers |
| `server.mjs` | Static file server, `/api/catalog`, site-key injection, and stateless `/api/mcp` |
| `cors.mjs` | MCP origin check and CORS headers |
| `discovery.mjs` | `/mcp/server-card`, `/.well-known/ai-catalog.json`, and `/.well-known/tensorpass-site.txt` |
| `hotel.test.mjs` | Unit and HTTP integration tests using `node:test` |

## License

MIT
