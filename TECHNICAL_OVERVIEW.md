# Prothea Technical Overview

This document describes the main technologies in Prothea and how the browser client, Go server, PostgreSQL, Redis, and real-time features work together. For installation and local run instructions, see the [README](README.md) and [Docker guide](DOCKER.md).

## Technology Stack

| Area | Technologies | Responsibility in Prothea |
| --- | --- | --- |
| Web application | Next.js App Router, React, TypeScript | Routes and renders authentication, dashboard, chess, player profile, matchmaking, chat, and analysis pages |
| Styling and UI | Tailwind CSS, Radix UI/Base UI, shadcn components, Lucide | Styling, accessible UI primitives, reusable controls, and icons |
| Forms and validation | React Hook Form, Zod, `@hookform/resolvers` | Form state and client-side validation for user input |
| Client server-state | TanStack Query, Axios | API requests, caching, mutations, credential handling, and session-refresh retry flow |
| Client application state | Zustand | In-memory auth, chat, friends, matchmaking, rating, and feature state |
| Chessboard and client rules | `react-chessboard`, `chess.js` | Board interactions, position representation, and client-side chess utilities |
| Chess analysis | Stockfish 19, WebAssembly/browser worker | Local engine analysis in the browser; helper scripts copy engine assets into the frontend's public directory |
| API server | Go 1.26, Chi | HTTP routing, service composition, middleware, and background workers |
| Real-time messaging | Gorilla WebSocket, in-project WebSocket hub | Authenticated bidirectional events for game, matchmaking, chat, friends, and opening features |
| Chess and rating domain | `corentings/chess`, in-project Glicko-2 implementation | Server-side chess position/move validation and player rating calculations |
| Relational data | PostgreSQL 16, pgx, sqlc | Durable users, sessions, matches, moves, ratings, friends, conversations, and messages |
| Shared live state | Redis 7, go-redis, Redis Lua | Matchmaking queues, live match state, presence/disconnect tracking, and atomic token-bucket rate limits |
| Metrics | Prometheus Go client and `/metrics` | Exposes server metrics for Prometheus scraping; an optional Compose overlay can run Prometheus and Grafana |
| Packaging | Docker, Docker Compose | Multi-stage API/frontend images and a local stack including PostgreSQL and Redis |

## System Architecture

```text
┌───────────────────────────────────── Browser ─────────────────────────────────────┐
│ Next.js / React UI                                                                │
│  ├─ Axios HTTP requests and session cookies                                       │
│  ├─ WebSocket client for interactive events                                       │
│  └─ Stockfish WebAssembly worker for local analysis                               │
└───────────────────────────────┬────────────────────┬─────────────────────────────┘
                                │ HTTP               │ WebSocket /ws
                                ▼                    ▼
                    ┌────────────────────────────────────┐
                    │ Go API: Chi router + application    │
                    │ services + WebSocket hub/workers    │
                    └─────────────┬──────────────┬───────┘
                                  │              │
                                  ▼              ▼
                         PostgreSQL             Redis
                       durable records      queues/live state
```

The backend is organized by feature under `internal/`: authentication, game, matchmaking, chat, friends, ratings, and metrics. `cmd/server` loads configuration, wires dependencies, starts the HTTP server, WebSocket hub, matchmaking worker, and game timeout worker. Database schema and query source files are in `sql/schema` and `sql/queries`; generated Go query code is in `internal/database`.

## Integration and Data Flow

### HTTP and authentication

The frontend uses `NEXT_PUBLIC_API_BASE_URL` as the API base URL. Its Axios client sends credentials and attaches the current Bearer access token when available. For protected requests that return `401`, the client coordinates a session refresh and retries the original and queued requests. The refresh client is isolated from the regular Axios interceptor to avoid recursively refreshing a failed refresh request.

The API exposes registration, login, refresh, and logout under `/auth`. Auth middleware protects player, friend, chat, match, matchmaking, and WebSocket routes. The `CORS_ALLOWED_ORIGINS` setting controls allowed browser origins and is also checked when upgrading `/ws`. The frontend API base URL is embedded during its build, so configure it for the browser's reachable API address before building the image.

### WebSocket event flow

Once authenticated, the frontend connects to `/ws`. The Go hub associates the connection with a user and dispatches inbound messages to registered event handlers. Messages use JSON with a `type` and `payload`; server-created events also include an ID and UTC timestamp. Feature event definitions live under `internal/websocket` and the frontend feature event modules.

The socket carries operations that benefit from immediate delivery: game moves and outcomes, presence changes, matchmaking notifications, chat messages, friend events, and opening lookup/analysis responses. REST remains responsible for ordinary request/response operations such as profiles, match history, and conversation retrieval. On disconnect, the client reconnects and game/presence workers coordinate recovery through Redis-backed state.

### Matchmaking and games

The HTTP matchmaking endpoints enqueue or dequeue a player. Redis-backed queues and Lua scripts support atomic queue operations. A Go background worker processes compatible players and starts matches. During a game, the server validates actions and coordinates game state, timers, disconnects, and broadcasts. Persisted match data and moves are stored in PostgreSQL; Redis holds live state used to coordinate active play.

### Persistence and state ownership

PostgreSQL stores durable application records. SQL schemas are under `sql/schema`, query definitions are under `sql/queries`, and `sqlc.yaml` configures generation of typed Go database access code. The Compose database image applies schema scripts only when initializing an empty data volume.

Redis is used for shared, short-lived or coordination-heavy data, including matchmaking queues, active game state, presence/disconnect state, and rate-limiter buckets. Redis is configured with append-only persistence in the Compose stack. Treat PostgreSQL as the durable record store and Redis as the coordination/state layer for live workflows.

### Chess analysis

Stockfish runs in the browser through its WebAssembly worker assets. The frontend script `scripts/copy-stockfish.mjs` runs during install, development startup, and production build to make those assets available to the app. This keeps interactive analysis close to the user and outside the API's request path. Server-side game actions still go through backend validation.

## HTTP API Surface

The main routes registered in `cmd/server/router.go` are:

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register` | Create an account |
| `POST` | `/auth/login` | Start a session |
| `POST` | `/auth/refresh` | Refresh the access session |
| `POST` | `/auth/logout` | End an authenticated session |
| `GET` | `/profile` | Current player's profile |
| `GET` | `/players/search` | Search players |
| `GET` | `/players/{username}` | View a player's profile |
| `POST`, `DELETE` | `/matchmaking/enqueue`, `/matchmaking/dequeue` | Join or leave matchmaking |
| `GET` | `/matches/{matchId}` | Fetch match details |
| `GET` | `/matches/{matchId}/moves` | Fetch a match's moves |
| `GET`, `POST` | `/friends`, `/friends/requests...` | List friends and manage friend requests |
| `GET`, `POST` | `/chat/conversations...` | List conversations, members/messages, or create a direct conversation |
| `GET` | `/ws` | Authenticated WebSocket connection |
| `GET` | `/healthz` | Liveness check |
| `GET` | `/readyz` | PostgreSQL and Redis readiness check |
| `GET` | `/metrics` | Prometheus metrics endpoint |

Protected endpoints require authentication. Refer to `internal/endpoints` for precise request and response structures. WebSocket event names and payloads are defined in the backend and frontend event modules.

## Observability and Runtime

The API includes request logging, request IDs, security headers, origin checks, and Redis-backed rate limiting. `/healthz` indicates that the HTTP process is alive; `/readyz` checks PostgreSQL and Redis; `/metrics` exposes Prometheus metrics. The optional observability Compose overlay provisions Prometheus and Grafana when its files are present.

The API Dockerfile uses a Go build stage and a small Alpine runtime image, running as a non-root user. The frontend container uses Node.js 22 and builds the Next.js production app. Compose connects the services on an internal network, gates API startup on PostgreSQL/Redis health, and gates frontend startup on API readiness.

## Source Map

```text
cmd/server/                    Entrypoint, dependency wiring, config, and routes
internal/auth/                 Tokens, password hashing, and auth helpers
internal/endpoints/            HTTP handlers and middleware integration
internal/game/                 Game rules, state, and game workers
internal/matchmaking/          Queue operations and matchmaking worker
internal/websocket/            Hub, client lifecycle, dispatcher, and events
internal/chat/                  Chat services
internal/friends/               Friend services and events
internal/elo/                   Glicko-2 rating implementation and persistence
internal/openings/              Opening data and lookup/indexing
internal/metrics/               Prometheus metrics and middleware
sql/schema/                     PostgreSQL schema initialization files
sql/queries/                    SQL query sources for sqlc
internal/database/              Generated query code and database models
Chess frontend/prothea/src/     Next.js routes, UI, API clients, stores, and hooks
```

## Operational Notes

- Updating SQL initialization files does not update an existing Compose PostgreSQL volume; manage schema changes for existing data with an appropriate migration process.
- Keep API and WebSocket origin configuration aligned with the browser origin, and set `NEXT_PUBLIC_API_BASE_URL` to an address reachable from the user's browser.
- For HTTPS deployments behind a reverse proxy, preserve the original scheme in `X-Forwarded-Proto` so the server can apply HTTPS security headers.
- Replace all example credentials and secrets before exposing services beyond local development.
