# Architecture

## Monorepo

```txt
apps/
  frontend/   # Next.js App Router + Tailwind + shadcn/ui-style components
  backend/    # Fastify + Prisma + BullMQ
packages/
  shared/     # domain types + envelope schema + shared utilities
data/         # sample inputs and demo seed data
docs/         # architecture / api / seed notes
```

## Runtime

- Frontend: Next.js App Router
- Backend: Fastify
- DB: PostgreSQL via Prisma
- Queue: BullMQ + Redis
- Stream: SSE (`/api/runs/:id/stream`)

## AI Execution Boundary

- Orchestrator は task 発行と状態反映を担当し、AI 本体の実行は Local CLI executor / tmux executor / file-queue executor を優先する。
- OpenAI / Anthropic などの API provider は optional adapter として扱い、主経路の必須条件にしない。
- 検索や GitHub などの低コスト周辺ツールは API 利用を維持し、ハイブリッド構成（AI 本体ローカル実行 + 周辺ツール API）を前提にする。

## Current Flow

1. `POST /api/runs` で Run を作成
2. `POST /api/runs/:id/start` または `retry` で orchestration queue へ enqueue
3. BullMQ worker が executor (`LocalCliExecutor` 既定 / `ApiExecutor` 任意) に投入
4. executor 出力を `Artifact` / `Message` / `ToolExecution` / `EventLog` へ正規化保存
5. Human Gate API が approval / conditional / reject / edit proposal を記録
6. Frontend は Run detail + debug API を取得し、SSE で更新を反映

## Executor Boundary

- AI本体の主経路は `apps/backend/src/modules/executors/localCliExecutor.ts`。
- `ApiExecutor` は `API_EXECUTOR_URL` が設定された時のみ利用する任意実装。
- orchestrator / queue / worker の責務は「LLM直呼び」ではなく、executor への投入、状態反映、結果集約に限定する。
- 検索や外部SaaS連携などの無料/低コストツール API は executor 境界の外側で扱う。

## Guardrails

- state machine で run/task transition を制限
- guardrail check helper で evidence不足 / 断定 / 未承認 finalize を検知
- debug endpoint で guardrail violations を可視化

## Extensibility

- LLM provider abstraction は backend modules 配下へ追加しやすい構成
- stream payload を WebSocket へ差し替えても route 境界は維持可能
- tools / prompt registry / approval policy を shared schema で増設可能

## Release Gate

- cmd 完了報告前に、家老が `requirements.md` 正本との最終照合を実施する。
- 判定には criterion ごとの `file:line` を含む evidence_table を必須とし、証拠欠落時は完了にしない。
