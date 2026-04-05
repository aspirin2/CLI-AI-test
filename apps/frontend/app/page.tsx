"use client"

import React from "react"
import { useEffect, useMemo, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { createRunApi, fetchRunApi, fetchRunDebugApi, fetchRunsApi, humanDecisionApi, subscribeToRunStream } from "@/lib/api"
import { runSamples } from "@/lib/mock-data"
import { toRunDetail } from "@/lib/transform"
import type { HumanDecisionAction, RunDebugResponse, RunDetail, RunStatus, TimelineMessage } from "@/lib/types"
import { cn } from "@/lib/utils"

type InspectorTab = "tasks" | "evidence" | "approval" | "debug"

const statusLabel: Record<RunStatus, string> = {
  draft: "下書き",
  running: "実行中",
  waiting_approval: "承認待ち",
  paused: "停止",
  failed: "失敗",
  completed: "完了",
}

function statusVariant(status: RunStatus): "secondary" | "warning" | "danger" | "success" | "outline" {
  if (status === "running") return "secondary"
  if (status === "waiting_approval") return "warning"
  if (status === "failed") return "danger"
  if (status === "completed") return "success"
  return "outline"
}

export default function HomePage() {
  const [runs, setRuns] = useState<RunDetail[]>(runSamples)
  const [selectedRunId, setSelectedRunId] = useState(runs[0]?.id ?? "")
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(runs[0]?.messages[0]?.id ?? null)
  const [newTitle, setNewTitle] = useState("")
  const [newPrompt, setNewPrompt] = useState("")
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("tasks")
  const [approvalComment, setApprovalComment] = useState("")
  const [backendDebug, setBackendDebug] = useState<RunDebugResponse | null>(null)
  const [debugError, setDebugError] = useState<string | null>(null)

  const selectedRun = useMemo(
    () => runs.find((run) => run.id === selectedRunId) ?? runs[0],
    [runs, selectedRunId],
  )

  const selectedMessage: TimelineMessage | undefined = useMemo(
    () => selectedRun?.messages.find((message) => message.id === selectedMessageId) ?? selectedRun?.messages[0],
    [selectedRun, selectedMessageId],
  )

  const isPersistedRun = selectedRun ? !selectedRun.id.startsWith("run_") : false
  const executionModeHint = "AI本体は backend 経由で local executor（CLI/tmux/file-queue）を実行。無料ツール API は補助として利用。"

  useEffect(() => {
    fetchRunsApi()
      .then((apiRuns) => {
        if (!apiRuns.length) return

        const mappedRuns = apiRuns.map((run) => toRunDetail(run))
        setRuns((prev) => {
          const localOnly = prev.filter((run) => run.id.startsWith("run_"))
          return [...localOnly, ...mappedRuns]
        })
        setSelectedRunId((current) => current || mappedRuns[0]?.id || "")
      })
      .catch(() => {
        // Offline/local fallback keeps sample runs visible.
      })
  }, [])

  useEffect(() => {
    if (!selectedRun || !isPersistedRun) {
      return
    }

    fetchRunApi(selectedRun.id)
      .then((run) => {
        const mapped = toRunDetail(run)
        setRuns((prev) => prev.map((item) => (item.id === selectedRun.id ? mapped : item)))
        setSelectedMessageId((current) => current ?? mapped.messages[0]?.id ?? null)
      })
      .catch(() => {
        // The page keeps the last known state if the API is temporarily unavailable.
      })
  }, [isPersistedRun, selectedRun?.id])

  useEffect(() => {
    if (!selectedRun || !isPersistedRun) {
      setBackendDebug(null)
      setDebugError(null)
      return
    }

    fetchRunDebugApi(selectedRun.id)
      .then((debug) => {
        setBackendDebug(debug)
        setDebugError(null)
      })
      .catch((error) => {
        setBackendDebug(null)
        setDebugError(error instanceof Error ? error.message : "debug fetch failed")
      })
  }, [selectedRun, isPersistedRun])

  useEffect(() => {
    if (!selectedRun || !isPersistedRun) {
      return
    }

    return subscribeToRunStream(selectedRun.id, async () => {
      try {
        const [run, debug] = await Promise.all([fetchRunApi(selectedRun.id), fetchRunDebugApi(selectedRun.id)])
        const mapped = toRunDetail(run)
        setRuns((prev) => prev.map((item) => (item.id === selectedRun.id ? mapped : item)))
        setBackendDebug(debug)
        setDebugError(null)
      } catch (error) {
        setDebugError(error instanceof Error ? error.message : "stream refresh failed")
      }
    })
  }, [isPersistedRun, selectedRun?.id])

  async function createRun() {
    if (!newTitle.trim() || !newPrompt.trim()) return

    const createdAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })

    try {
      const created = await createRunApi({
        title: newTitle.trim(),
        userPrompt: newPrompt.trim(),
      })

      const newRun: RunDetail = {
        id: created.id,
        title: created.title,
        status: "draft",
        updatedAt: `2026-03-29 ${createdAt}`,
        progress: 0,
        waitingApproval: false,
        preview: "Run を作成しました。開始ボタンで Intake に進みます。",
        currentStage: "Intake",
        cast: selectedRun.cast.map((member) => ({ ...member, state: "idle" })),
        messages: [],
        tasks: [],
        evidence: [],
        eventLog: [
          {
            id: `evt_${Date.now()}`,
            eventType: "RUN_CREATED",
            summary: `run created via API (${newPrompt.slice(0, 20)}...)`,
            at: createdAt,
          },
        ],
        stateJson: {
          status: created.status,
          stage: "intake",
          queueDepth: 0,
        },
      }

      setRuns((prev) => [newRun, ...prev])
      setSelectedRunId(newRun.id)
      setSelectedMessageId(null)
      setNewTitle("")
      setNewPrompt("")
      setInspectorTab("tasks")
      return
    } catch {
      // API unavailable: fallback to local draft generation for offline demo.
    }

    const newRun: RunDetail = {
      id: `run_${Date.now()}`,
      title: newTitle.trim(),
      status: "draft",
      updatedAt: `2026-03-29 ${createdAt}`,
      progress: 0,
      waitingApproval: false,
      preview: "Run を作成しました。開始ボタンで Intake に進みます。",
      currentStage: "Intake",
      cast: selectedRun.cast.map((member) => ({ ...member, state: "idle" })),
      messages: [],
      tasks: [],
      evidence: [],
      eventLog: [
        {
          id: `evt_${Date.now()}`,
          eventType: "RUN_CREATED",
          summary: `run created from input prompt (${newPrompt.slice(0, 20)}...)`,
          at: createdAt,
        },
      ],
      stateJson: {
        status: "draft",
        stage: "intake",
        queueDepth: 0,
      },
    }

    setRuns((prev) => [newRun, ...prev])
    setSelectedRunId(newRun.id)
    setSelectedMessageId(null)
    setNewTitle("")
    setNewPrompt("")
    setInspectorTab("tasks")
  }

  async function applyHumanDecision(action: HumanDecisionAction) {
    if (!selectedRun) return

    if (isPersistedRun) {
      try {
        const result = await humanDecisionApi({
          runId: selectedRun.id,
          action,
          comment: approvalComment || undefined,
          proposal: action === "edit" ? approvalComment || "成果物ドラフトの項目3を編集提案" : undefined,
        })

        setRuns((prev) =>
          prev.map((run) =>
            run.id === selectedRun.id
              ? {
                  ...run,
                  status: result.status as RunStatus,
                  waitingApproval: result.status === "waiting_approval",
                  currentStage: result.currentStage,
                  conditionText: result.comment ?? run.conditionText,
                }
              : run,
          ),
        )

        const latestDebug = await fetchRunDebugApi(selectedRun.id)
        setBackendDebug(latestDebug)
        setDebugError(null)
        return
      } catch {
        setDebugError("approval API の呼び出しに失敗。ローカル模擬遷移へフォールバックします。")
      }
    }

    setRuns((prev) =>
      prev.map((run) => {
        if (run.id !== selectedRun.id) return run

        if (action === "approve") {
          return {
            ...run,
            status: "running",
            waitingApproval: false,
            currentStage: "Finalize",
            conditionText: undefined,
          }
        }

        if (action === "conditional") {
          return {
            ...run,
            status: "waiting_approval",
            waitingApproval: true,
            conditionText: approvalComment || "要件を補足して再提出",
          }
        }

        if (action === "edit") {
          return {
            ...run,
            status: "paused",
            waitingApproval: false,
            currentStage: "Dispatch",
            conditionText: approvalComment || "編集提案あり。再提出待ち",
          }
        }

        return {
          ...run,
          status: "paused",
          waitingApproval: false,
          currentStage: "Dispatch",
        }
      }),
    )
  }

  if (!selectedRun) {
    return <main className="p-6 text-foreground">Run がありません。</main>
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="ambient-layer" aria-hidden />

      <div className="relative z-10 mx-auto max-w-[1600px] p-4 md:p-6">
        <header className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Multi Agent Orchestration UI</p>
            <h1 className="text-3xl font-semibold tracking-tight">Run Control Center</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              内部は構造化 payload、表示はキャラクター会話。AI本体はローカル executor 実行、外部 API は補助として扱います。
            </p>
          </div>
          <Badge variant="outline" className="w-fit border-cyan-400/40 bg-cyan-400/10 text-cyan-100">
            Desktop First / Mobile Fallback
          </Badge>
        </header>

        <section className="mb-6 grid gap-4 xl:grid-cols-[1.2fr_2fr]">
          <Card className="border-white/15 bg-slate-950/45 backdrop-blur">
            <CardHeader>
              <CardTitle>新しい Run</CardTitle>
              <CardDescription>依頼を投入すると Draft Run を作成します。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="Run タイトル" />
              <Textarea
                value={newPrompt}
                onChange={(event) => setNewPrompt(event.target.value)}
                placeholder="依頼内容（例: 競合比較から提案骨子を作成）"
                className="min-h-[96px]"
              />
              <Button onClick={createRun} className="w-full md:w-auto">
                新しい Run を作成
              </Button>
            </CardContent>
          </Card>

          <Card className="border-white/15 bg-slate-950/45 backdrop-blur">
            <CardHeader>
              <CardTitle>Run 一覧 / 実行方式</CardTitle>
              <CardDescription>進捗確認と実行方式の前提を同時に把握できます。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-md border border-cyan-300/25 bg-cyan-500/10 p-3 text-xs text-cyan-50/90">
                {executionModeHint}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
              {runs.map((run) => (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => {
                    setSelectedRunId(run.id)
                    setSelectedMessageId(run.messages[0]?.id ?? null)
                  }}
                  className={cn(
                    "rounded-lg border p-3 text-left transition hover:-translate-y-0.5",
                    run.id === selectedRun.id
                      ? "border-cyan-400/60 bg-cyan-500/10"
                      : "border-white/10 bg-slate-900/50 hover:border-white/30",
                  )}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="line-clamp-1 text-sm font-medium">{run.title}</p>
                    <Badge variant={statusVariant(run.status)}>{statusLabel[run.status]}</Badge>
                  </div>
                  <p className="mb-2 line-clamp-2 text-xs text-muted-foreground">{run.preview}</p>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>更新: {run.updatedAt}</span>
                    <span>{run.progress}%</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-cyan-400" style={{ width: `${run.progress}%` }} />
                  </div>
                </button>
              ))}
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)_360px]">
          <Card className="border-white/15 bg-slate-950/45 backdrop-blur">
            <CardHeader>
              <CardTitle>Cast</CardTitle>
              <CardDescription>各キャラの現在状態</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {selectedRun.cast.map((member) => (
                <div key={member.id} className="rounded-md border border-white/10 bg-slate-900/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold" style={{ color: member.color }}>
                      {member.name}
                    </p>
                    <Badge variant="outline">{member.state}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{member.role}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-white/15 bg-slate-950/45 backdrop-blur">
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{selectedRun.title}</CardTitle>
                <Badge variant={statusVariant(selectedRun.status)}>{statusLabel[selectedRun.status]}</Badge>
                {selectedRun.waitingApproval ? <Badge variant="warning">承認待ち</Badge> : null}
              </div>
              <CardDescription>
                Stage: {selectedRun.currentStage} / 会話は internal envelope 要約。実行は local executor 起点。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedRun.messages.length === 0 ? (
                <div className="rounded-md border border-dashed border-white/20 p-6 text-sm text-muted-foreground">
                  まだ会話はありません。Run を start すると timeline が流れます。
                </div>
              ) : (
                selectedRun.messages.map((message, index) => {
                  const speaker = selectedRun.cast.find((member) => member.id === message.agentId)
                  return (
                    <button
                      key={message.id}
                      type="button"
                      onClick={() => {
                        setSelectedMessageId(message.id)
                        setInspectorTab("debug")
                      }}
                      className={cn(
                        "w-full rounded-lg border p-3 text-left transition",
                        selectedMessage?.id === message.id
                          ? "border-cyan-300/70 bg-cyan-500/10"
                          : "border-white/10 bg-slate-900/55 hover:border-white/25",
                      )}
                      style={{ animationDelay: `${index * 90}ms` }}
                    >
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-semibold" style={{ color: speaker?.color ?? "#fff" }}>
                          {speaker?.name}
                        </span>
                        <span className="text-muted-foreground">{message.at}</span>
                      </div>
                      <p className="text-sm leading-relaxed">{message.visibleText}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                        <span>task: {message.relatedTaskId}</span>
                        {message.relatedArtifactId ? <span>artifact: {message.relatedArtifactId}</span> : null}
                      </div>
                    </button>
                  )
                })
              )}
            </CardContent>
          </Card>

          <Card className="border-white/15 bg-slate-950/45 backdrop-blur">
            <CardHeader>
              <CardTitle>Inspector</CardTitle>
              <CardDescription>承認・差し戻し・状態JSON・イベント追跡</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-4 gap-1 rounded-md border border-white/10 p-1 text-xs">
                {(["tasks", "evidence", "approval", "debug"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setInspectorTab(tab)}
                    className={cn(
                      "rounded px-2 py-1.5 transition",
                      inspectorTab === tab ? "bg-cyan-500/20 text-cyan-200" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {inspectorTab === "tasks" && (
                <div className="space-y-2">
                  {selectedRun.tasks.map((task) => (
                    <div key={task.id} className="rounded-md border border-white/10 bg-slate-900/60 p-2.5 text-xs">
                      <p className="font-medium text-foreground">{task.goal}</p>
                      <div className="mt-1 flex items-center justify-between text-muted-foreground">
                        <span>{task.assignedTo}</span>
                        <span>{task.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {inspectorTab === "evidence" && (
                <div className="space-y-2 text-xs">
                  {selectedRun.evidence.map((item) => (
                    <div key={item.id} className="rounded-md border border-white/10 bg-slate-900/60 p-2.5">
                      <p className="font-medium text-foreground">{item.sourceRef}</p>
                      <div className="mt-1 flex items-center justify-between text-muted-foreground">
                        <span>{item.sourceType}</span>
                        <span>confidence {item.confidenceScore.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {inspectorTab === "approval" && (
                <div className="space-y-3 text-xs">
                  <div className="rounded-md border border-amber-300/30 bg-amber-300/10 p-3">
                    <p className="font-semibold text-amber-100">Human Gate</p>
                    <p className="mt-1 text-amber-50/90">
                      {selectedRun.conditionText ?? "承認コメントを入力し、承認/条件付き承認/差し戻しを実行"}
                    </p>
                  </div>
                  <Textarea
                    placeholder="承認コメント"
                    value={approvalComment}
                    onChange={(event) => setApprovalComment(event.target.value)}
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <Button variant="default" onClick={() => applyHumanDecision("approve")}>承認</Button>
                    <Button variant="secondary" onClick={() => applyHumanDecision("conditional")}>条件付き承認</Button>
                    <Button variant="destructive" onClick={() => applyHumanDecision("reject")}>差し戻し</Button>
                  </div>
                  <Button variant="outline" className="w-full" onClick={() => applyHumanDecision("edit")}>
                    一部編集提案
                  </Button>
                  <p className="text-[11px] text-muted-foreground">
                    {isPersistedRun
                      ? "UI操作は backend API へ送信し、AI本体ジョブは local executor で進行"
                      : "サンプルRunはローカル模擬遷移（executor 起動なし）"}
                  </p>
                  {debugError ? (
                    <div className="rounded-md border border-red-300/30 bg-red-500/10 p-2 text-[11px] text-red-100">
                      {debugError}
                    </div>
                  ) : null}
                </div>
              )}

              {inspectorTab === "debug" && (
                <div className="space-y-3">
                  <div className="rounded-md border border-white/10 bg-slate-900/70 p-3">
                    <p className="mb-1 text-xs font-medium">Event Log</p>
                    <div className="space-y-1.5 text-[11px] text-muted-foreground">
                      {(backendDebug?.events ?? selectedRun.eventLog).map((evt) => (
                        <p key={evt.id}>
                          {"createdAt" in evt ? new Date(evt.createdAt).toLocaleTimeString("ja-JP") : evt.at} / {evt.eventType} /
                          {"summary" in evt ? evt.summary : JSON.stringify(evt.payload)}
                        </p>
                      ))}
                    </div>
                  </div>

                  {selectedMessage ? (
                    <div className="rounded-md border border-cyan-300/20 bg-cyan-500/10 p-3">
                      <p className="mb-1 text-xs font-medium text-cyan-100">Selected Message Envelope</p>
                      <pre className="max-h-[240px] overflow-auto text-[10px] leading-relaxed text-cyan-50/90">
                        {JSON.stringify(selectedMessage.internalEnvelope, null, 2)}
                      </pre>
                    </div>
                  ) : null}

                  <div className="rounded-md border border-white/10 bg-slate-900/70 p-3">
                    <p className="mb-1 text-xs font-medium">Run State JSON</p>
                    <pre className="max-h-[220px] overflow-auto text-[10px] leading-relaxed text-muted-foreground">
                      {JSON.stringify(backendDebug?.state ?? selectedRun.stateJson, null, 2)}
                    </pre>
                  </div>

                  <div className="rounded-md border border-cyan-300/20 bg-cyan-500/10 p-3">
                    <p className="mb-1 text-xs font-medium text-cyan-100">Structured Logs (runId/taskId/agentId)</p>
                    <pre className="max-h-[200px] overflow-auto text-[10px] leading-relaxed text-cyan-50/90">
                      {JSON.stringify(
                        (backendDebug?.events ?? [])
                          .map((evt) => evt.payload)
                          .filter((payload) => payload.runId || payload.taskId || payload.agentId),
                        null,
                        2,
                      )}
                    </pre>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  )
}
