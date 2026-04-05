# API Memo

Base URL: `http://localhost:4000/api`

## Health

- `GET /health`
  - PostgreSQL `SELECT 1`
  - Redis `PING`

## Runs

- `GET /runs`
- `POST /runs`
  - body: `{ title, userPrompt, normalizedIntent? }`
- `GET /runs/:id`
- `POST /runs/:id/start`
- `POST /runs/:id/retry`

## Human Gate

- `POST /runs/:id/approve`
- `POST /runs/:id/conditional-approve`
- `POST /runs/:id/reject`
- `POST /runs/:id/edit-proposal`
  - body: `{ stage?, comment?, proposal?, decidedBy? }`

## Run Inspection

- `GET /runs/:id/messages`
- `GET /runs/:id/tasks`
- `GET /runs/:id/artifacts`
- `GET /runs/:id/evidence`
- `GET /runs/:id/events`
- `GET /runs/:id/state`
- `GET /runs/:id/debug`
  - returns `run + state + approvals + events + toolExecutions + guardrails + queue`
- `GET /runs/:id/stream`
  - SSE
  - emits `snapshot`, `run.created`, `run.started`, `run.retried`, `human_gate.*`

## Observability Rules

- `events[].payload` は `runId`, `taskId`, `agentId` を保持する
- `debug.guardrails` で重大違反の追跡ができる
- `stream` は keepalive comment を送る
