# Prothea

Prothea is a real-time online chess application. It combines a browser-based chess workspace with a Go API and WebSocket server. Players can register and sign in, play live matches, queue for matchmaking, review games and openings, analyze positions, manage friends, and chat.

## Features

- Account registration, login, refreshable sessions, and logout
- Live chess matches with move validation, clocks, resignations, draw offers, and reconnect/presence handling
- Matchmaking with supported time controls
- Player profiles, ratings, recent matches, and player search
- Friend requests and online status
- Direct conversations and real-time chat
- Opening lookup and game analysis with Stockfish in the browser
- HTTP health/readiness checks and Prometheus metrics

## Documentation

- [Technical Overview](TECHNICAL_OVERVIEW.md): technology stack, architecture, data flows, API, and integration details.
- [Docker Guide](DOCKER.md): local container setup and optional observability stack.

## Run Locally with Docker Compose

Requirements: Docker Engine with the Compose plugin.

```sh
cp .env.example .env
```

Set local values for the passwords and `JWT_SECRET` in `.env`, then start the stack:

```sh
docker compose up --build
```

Open the frontend at [http://localhost:3000](http://localhost:3000). The API listens at [http://localhost:8080](http://localhost:8080); PostgreSQL and Redis are also exposed on their configured local ports. Compose waits for healthy database and cache services before starting the API and waits for API readiness before starting the frontend.

The PostgreSQL container initializes a **new** database volume using files in `sql/schema`. Initialization scripts run only when the data volume is first created. To discard local database/cache data and initialize from scratch, remove the Compose volumes with `docker compose down -v`.

### Optional observability stack

If the observability Compose overlay is present in your checkout, start it with:

```sh
docker compose -f compose.yaml -f deploy/observability/docker-compose.yml --profile observability up --build
```

Prometheus is exposed on port `9090` and Grafana on port `3001`. Configure `GRAFANA_USER` and `GRAFANA_PASSWORD` before exposing Grafana beyond a local machine. The API exposes `/metrics` for Prometheus, `/healthz` for liveness, and `/readyz` for PostgreSQL/Redis readiness.

## Run Components Without Docker

For local development with separate services, provide PostgreSQL and Redis, apply the SQL files in `sql/schema` in order to an empty database, and configure the API environment described below.

```sh
# API, from the repository root
go run ./cmd/server

# Frontend, from Chess frontend/prothea
npm ci
npm run dev
```

The frontend scripts also support `npm run build`, `npm run start`, and `npm run lint`. The Go module targets Go `1.26.0`; the frontend package targets Node.js 22 in its container image.

## Configuration

The Compose stack reads `.env`. `.env.example` lists the project’s local defaults; replace example secrets before use outside an isolated local environment.

| Variable | Used by | Description |
| --- | --- | --- |
| `POSTGRES_DB` | Compose / API | Database name |
| `POSTGRES_USER` | Compose / API | Database user |
| `POSTGRES_PASSWORD` | Compose / API | Database password |
| `DATABASE_URL` | API | PostgreSQL connection URL; Compose builds this from the PostgreSQL variables |
| `REDIS_URL` | API | Redis connection URL; Compose points the API to the Redis service |
| `JWT_SECRET` | API | Secret used to sign/verify access tokens; use a long, random value |
| `PORT` | API | HTTP listen port (defaults to `8080`) |
| `API_PORT`, `FRONTEND_PORT`, `POSTGRES_PORT`, `REDIS_PORT` | Compose | Host ports mapped to the services |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend build | Public browser-visible base URL for API and WebSocket connections |
| `CORS_ALLOWED_ORIGINS` | API | Comma-separated allowed HTTP browser origins |
| `APP_ENV` | API | Application environment label |
| `PROMETHEUS_PORT`, `GRAFANA_PORT`, `GRAFANA_USER`, `GRAFANA_PASSWORD` | Optional observability overlay | Monitoring ports and Grafana login configuration |

For non-Compose API runs, set `DATABASE_URL`, `REDIS_URL`, and `JWT_SECRET` directly. The server loads a `.env` file from its working directory when present.

## License

No license file is currently included in this repository. Add one before redistributing the project if you need to define reuse terms.
