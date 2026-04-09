# CLI-AI-test

キャラクター型マルチエージェント・オーケストレーションWebアプリです。
会話 UI、Fastify API、Prisma/PostgreSQL、BullMQ/Redis、Human Gate、Debug View、SSE 更新、seed/demo をローカルで動かせます。

## Monorepo Layout

```txt
apps/
  frontend/  # Next.js App Router
  backend/   # Fastify + Prisma + BullMQ
packages/
  shared/    # 共通型・Envelope schema
docs/
  architecture.md
  api.md
docker-compose.yml
```

## Setup

1. `.env` を作成

```bash
cp .env.example .env
```

2. 依存インストール

```bash
npm install
```

3. Prisma クライアント生成

```bash
npm run db:generate
```

4. DB 起動（Postgres / Redis）

```bash
docker compose up -d postgres redis
```

5. マイグレーション + seed

```bash
npm run db:migrate
npm run db:seed
```

6. 開発起動

```bash
npm run dev
```

## Docker Compose (all services)

```bash
docker compose up
```

サービス:
- frontend: http://localhost:3000
- backend: http://localhost:4000
- postgres: localhost:5432
- redis: localhost:6379

## Backend Executor Model

- 既定実行経路は `LocalCliExecutor`（`apps/backend/src/modules/executors/localCliExecutor.ts`）。
- `ApiExecutor` は任意実装で、`API_EXECUTOR_URL` を設定した時のみ利用する。
- orchestrator / queue / worker の責務は LLM 直呼びではなく、executor への投入と結果の状態反映に限定している。
- executor 結果は `Artifact` / `Message` / `ToolExecution` / `EventLog` に正規化保存する。
- 無料/低コストの周辺ツールAPI（検索・GitHub・Notion等）は executor 境界の外で扱い、AI本体ローカル実行境界と分離する。

## API Quick Checks

```bash
# health
curl http://localhost:4000/api/health

# run create
curl -X POST http://localhost:4000/api/runs \
  -H 'content-type: application/json' \
  -d '{"title":"demo","userPrompt":"競合比較を開始"}'

# runs list
curl http://localhost:4000/api/runs
```

## Seed Data (cmd_308d)

`apps/backend/prisma/seed.ts` は下記3ユースケースを再投入する seed を実装しています。

1. 競合比較から提案骨子作成
2. 議事録から論点整理とタスク化
3. 障害一次報告

seed 実行コマンド:

```bash
npm run db:seed
```

seed 入力データ:
- `data/demo/initial-runs.json`: Run/Task/Artifact/Message/Event/Approval の初期データ
- `data/sample/use-cases.json`: 根拠に流し込む mock source データ
- `data/capture/screenshot-seed.json`: 画面キャプチャ用の推奨表示順と注目パネル

## Test Suites

要件確認用として、以下 3 系統を整えています。

- unit: orchestrator ロジック / frontend UI happy path（コンポーネント）
- integration: Fastify `runs` API ルート（inject）
- E2E: 3 つの sample run 表示 + Run 作成 happy path

実行コマンド:

```bash
# build
npm run build

# typecheck
npm run typecheck

# unit
npm run test:unit

# integration
npm run test:integration

# unit + integration
npm test

# e2e
npm run test:e2e
```

運用ルール:
- SKIP が 1 件でもあれば未完了扱い（done 判定しない）
- E2E は `tests/e2e` のフロー検証を実行し、UI入力→API呼び出し→Run反映を一連で確認

## Backend Scope

- Fastify API server
- Prisma schema (Run/Task/Artifact/Evidence/Approval/EventLog など)
- BullMQ queue + orchestrator worker entry
- Seed script (7 agents + sample run/task)
- Docker Compose foundation for frontend/backend/postgres/redis

## Approval / Debug Verification

### Human Gate API

```bash
# 1) run作成
RUN_ID=$(curl -s -X POST http://localhost:4000/api/runs \
  -H 'content-type: application/json' \
  -d '{"title":"approval test","userPrompt":"承認遷移の確認"}' | jq -r '.id')

# 2) 承認
curl -s -X POST "http://localhost:4000/api/runs/${RUN_ID}/approve" \
  -H 'content-type: application/json' \
  -d '{"stage":"human_gate","comment":"そのまま確定","decidedBy":"主"}'

# 3) 条件付き承認
curl -s -X POST "http://localhost:4000/api/runs/${RUN_ID}/conditional-approve" \
  -H 'content-type: application/json' \
  -d '{"stage":"human_gate","comment":"章3に責任者を追記","decidedBy":"主"}'

# 4) 差し戻し
curl -s -X POST "http://localhost:4000/api/runs/${RUN_ID}/reject" \
  -H 'content-type: application/json' \
  -d '{"stage":"human_gate","comment":"根拠不足","decidedBy":"主"}'

# 5) 編集提案
curl -s -X POST "http://localhost:4000/api/runs/${RUN_ID}/edit-proposal" \
  -H 'content-type: application/json' \
  -d '{"stage":"human_gate","proposal":"結論節を先頭へ移動","decidedBy":"主"}'
```

### Debug / Observability

```bash
# run state
curl -s "http://localhost:4000/api/runs/${RUN_ID}/state" | jq

# event log
curl -s "http://localhost:4000/api/runs/${RUN_ID}/events" | jq

# debug aggregate (run + state + approvals + events + tool executions + guardrails)
curl -s "http://localhost:4000/api/runs/${RUN_ID}/debug" | jq

# SSE stream
curl -N "http://localhost:4000/api/runs/${RUN_ID}/stream"
```

`/debug` の `events[].payload` は `runId/taskId/agentId` を持つ構造化ログ形式で、`apps/frontend` の Debug タブにも同じ情報を表示する。

## API Coverage

- `GET /api/runs`
- `POST /api/runs`
- `GET /api/runs/:id`
- `POST /api/runs/:id/start`
- `POST /api/runs/:id/approve`
- `POST /api/runs/:id/conditional-approve`
- `POST /api/runs/:id/reject`
- `POST /api/runs/:id/edit-proposal`
- `POST /api/runs/:id/retry`
- `GET /api/runs/:id/messages`
- `GET /api/runs/:id/tasks`
- `GET /api/runs/:id/artifacts`
- `GET /api/runs/:id/evidence`
- `GET /api/runs/:id/events`
- `GET /api/runs/:id/state`
- `GET /api/runs/:id/debug`
- `GET /api/runs/:id/stream`

## Assumptions and Decisions

- `requirements.md` の厳密な `apps/frontend` `apps/backend` `packages/shared` 構成を正本とし、旧 root 直下 `frontend/backend` は撤去した。
- 初期版のリアルタイム更新は WebSocket ではなく SSE を採用した。Fastify 側の実装が軽く、Run 単位の event stream に十分だからである。
- BullMQ は `run-orchestrator` queue の入口と worker を実装し、ステージ遷移ロジックはイベント駆動で拡張可能な構造にしている。
- AI 本体の実行経路は API 直呼びを主経路にせず、Local CLI executor / tmux executor / file-queue executor を優先する。OpenAI / Anthropic 等の API プロバイダは差し替え可能な任意実装として扱う。
- 無料または低コストの周辺ツール（検索、GitHub、Notion、Slack 等）は API 利用を維持し、「AI 本体はローカル実行」「周辺ツールは API」のハイブリッド境界を運用前提とする。
- backend の orchestrator / queue / worker は executor 抽象境界を通して実行投入し、結果集約と状態反映のみを責務にする。
- frontend は `apps/frontend` にて Human Gate 操作を API 経由で実行し、本番では Next.js `/api` プロキシ経由で backend へ接続する。
- DB マイグレーション SQL ファイルは `npm run db:migrate` 実行時に生成される運用とした。
- Vercel は本番配備先として採用（Next.js との親和性・Preview Deploy・frontend/backend を同一プロジェクト内で運用しやすい）。一方 Supabase は本初期版では不採用とし、要件で固定された PostgreSQL + Redis + Prisma に集中して実装・検証・障害切り分け経路を単純化した。
- cmd 完了判定前に、家老による更新済み `requirements.md` との最終要件照合（file:line 付き evidence_table 検証）を必須ゲートとして運用する。

### デプロイ構成②（本番推奨）

- Frontend: Vercel（Next.js App Router。`vercel.json` を参照）
- Database: Supabase（PostgreSQL 互換。Prisma schema 変更不要。`DATABASE_URL` を Supabase の接続文字列に変更）
- Backend + Worker + Redis: Railway または Render
  - `railway.json` / `render.yaml` / `Procfile` を参照
  - Redis は Railway Redis plugin または Render Redis を利用
- 理由: backend は BullMQ Worker + Redis の常駐プロセス前提のため Vercel 単独は非適合（cmd_311 調査結果）

### セットアップ手順（構成②）

1. Supabase でプロジェクト作成 → `DATABASE_URL` を取得
2. Railway または Render でプロジェクト作成 → backend サービス + Redis を設定
3. Vercel でプロジェクト作成 → `apps/frontend` を指定、`BACKEND_API_BASE_URL` に backend の `/api` URL を設定
4. 各サービスの環境変数に `.env.example` の値を設定
5. backend: `prisma migrate deploy` を実行してスキーマを反映
6. 各サービスにデプロイして frontend-backend 疎通を確認

### Frontend の API 接続ルール

- 開発時の既定値は `http://localhost:4000/api`
- 本番時の既定値は同一オリジン `/api`
- Vercel 本番では `apps/frontend/app/api/[...path]/route.ts` が `BACKEND_API_BASE_URL` へプロキシする
- `NEXT_PUBLIC_API_BASE_URL` は旧方式の直叩き用であり、通常は不要

## Verification Commands (Executed)

- `npm run build`
- `npm run typecheck`
- `docker compose config`
- `npm test`
- `npm run test:e2e`
