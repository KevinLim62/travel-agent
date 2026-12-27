# Travel agent

Phase 1 flight price collector. NestJS schedules sampled SerpApi Google Flights searches, appends every observation to PostgreSQL, and exposes route and search-status APIs. Statistics, Telegram alerts, the AI agent, and the dashboard are later phases.

## Run locally

Requires Node.js 22.

```bash
docker compose up -d
cp .env.example .env
pnpm install
pnpm start:dev
```

Migrations, including the initial KUL/PEN routes, run when the app starts.

## Production

Build and start with Node.js 22:

```bash
pnpm install
pnpm build
pnpm start
```

The process listens on `0.0.0.0:$PORT` (default `3000`) and shuts down cleanly on `SIGTERM`. `GET /health` is the readiness and liveness probe.

A container image is defined in `Dockerfile`. Northflank can also build the repo with the Node.js buildpack: `pnpm-lock.yaml` selects pnpm, `build` compiles the app, and `start` runs `node dist/main`.

Provision PostgreSQL and Redis in the same project as the service. Map the addon connection strings onto `DATABASE_URL` and `REDIS_URL`. Remote Postgres hosts enable TLS automatically; you can also set `sslmode=require` on the URL or `DATABASE_SSL=true`. Use a `rediss://` URL when Redis TLS is enabled. Set `SERPAPI_API_KEY` and a strong `API_KEY` as runtime secrets. Keep one always-on replica so the 08:00 and 20:00 search schedule and the BullMQ worker stay running.

Searches are enqueued at 08:00 and 20:00 `Asia/Kuala_Lumpur`. Each run samples departure dates from month 3 through month 12 every 14 days, and trip lengths of 7 and 14 days. `MAX_SEARCHES_PER_RUN` (default 100) stops a run once that many jobs are queued. A new batch is skipped while earlier search jobs are still waiting or running.

Round-trip prices come from the first Google Flights response. The return leg is not requested in this phase, so stored airlines, stops, and duration describe the outbound segments. `departure_token` is kept on the price row for a later enrichment step. `search_url` is a Google Flights search link. `booking_url` is stored only when SerpApi actually returns one.

## API

Every route except `GET /health` requires the `x-api-key` header.

- `GET|POST /destinations`, `PATCH|DELETE /destinations/:id`
- `GET|POST /airports`, `PATCH|DELETE /airports/:id`
- `GET|POST /flight-routes`, `PATCH|DELETE /flight-routes/:id`
- `POST /flight-routes/:id/search` enqueues that route, still subject to the run cap
- `POST /jobs/flight-search/run` enqueues a full batch
- `GET /flight-search/executions`
- `GET /flight-search/prices`
- `GET /flight-search/stats`
- `GET /health`

Failed searches are stored with status `failed` and retried three times. An empty Google Flights result is status `empty` and is not retried. Prices are insert-only.
