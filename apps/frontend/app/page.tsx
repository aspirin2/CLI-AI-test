"use client"

import React from "react"
import { useEffect, useMemo, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  API_BASE,
  API_BASE_FROM_ENV,
  API_BASE_IS_LOCALHOST,
  createRunApi,
  fetchRunApi,
  fetchRunDebugApi,
  fetchRunsApi,
  humanDecisionApi,
  startRunApi,
  subscribeToRunStream,
} from "@/lib/api"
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
  const fallbackCast: RunDetail["cast"] = []
  const [runs, setRuns] = useState<RunDetail[]>([])
  const [selectedRunId, setSelectedRunId] = useState(runs[0]?.id ?? "")
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(runs[0]?.messages[0]?.id ?? null)
  const [newTitle, setNewTitle] = useState("")
  const [newPrompt, setNewPrompt] = useState("")
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("tasks")
  const [approvalComment, setApprovalComment] = useState("")
  const [backendDebug, setBackendDebug] = useState<RunDebugResponse | null>(null)
  const [debugError, setDebugError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isCreatingRun, setIsCreatingRun] = useState(false)
  const [isStartingRun, setIsStartingRun] = useState(false)

  const selectedRun = useMemo(
    () => runs.find((run) => run.id === selectedRunId) ?? runs[0],
    [runs, selectedRunId],
  )

  const selectedMessage: TimelineMessage | undefined = useMemo(
    () => selectedRun?.messages.find((message) => message.id === selectedMessageId) ?? selectedRun?.messages[0],
    [selectedRun, selectedMessageId],
  )

  const isPersistedRun = selectedRun ? !selectedRun.isLocalOnly : false
  const hostedApiMisconfigured =
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1" &&
    !API_BASE_FROM_ENV &&
    API_BASE_IS_LOCALHOST

  useEffect(() => {
    fetchRunsApi()
      .then((apiRuns) => {
        const mappedRuns = apiRuns.map((run) => toRunDetail(run))
        setApiError(null)
        if (!mappedRuns.length) {
          setRuns([])
          return
        }
        setRuns(mappedRuns)
        setSelectedRunId((current) => current || mappedRuns[0]?.id || "")
      })
      .catch((error) => {
        if (hostedApiMisconfigured) {
          setApiError("接続先が未設定です。")
          return
        }
        setApiError(error instanceof Error ? "一覧を読み込めませんでした。" : "一覧の取得に失敗しました。")
      })
  }, [hostedApiMisconfigured])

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
        setDebugError(error instanceof Error ? "詳細を読み込めませんでした。" : "詳細の取得に失敗しました。")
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
        setDebugError(error instanceof Error ? "更新に失敗しました。" : "更新を反映できませんでした。")
      }
    })
  }, [isPersistedRun, selectedRun?.id])

  async function createRun() {
    if (!newTitle.trim() || !newPrompt.trim()) return

    const createdAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    setActionError(null)
    setIsCreatingRun(true)

    try {
      const created = await createRunApi({
        title: newTitle.trim(),
        userPrompt: newPrompt.trim(),
      })

      const newRun: RunDetail = {
        id: created.id,
        isLocalOnly: false,
        title: created.title,
        status: "draft",
        updatedAt: `2026-03-29 ${createdAt}`,
        progress: 0,
        waitingApproval: false,
        preview: "実行を作成しました。開始すると次へ進みます。",
        currentStage: "Intake",
        cast: (selectedRun?.cast ?? fallbackCast).map((member) => ({ ...member, state: "idle" })),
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
      setApiError(null)
      return
    } catch (error) {
      setActionError(error instanceof Error ? "実行を作成できませんでした。" : "実行の作成に失敗しました。")
      return
    } finally {
      setIsCreatingRun(false)
    }
  }

  async function startSelectedRun() {
    if (!selectedRun) return

    setActionError(null)
    setIsStartingRun(true)

    try {
      await startRunApi(selectedRun.id)
      const [run, debug] = await Promise.all([fetchRunApi(selectedRun.id), fetchRunDebugApi(selectedRun.id)])
      const mapped = toRunDetail(run)
      setRuns((prev) => prev.map((item) => (item.id === selectedRun.id ? mapped : item)))
      setBackendDebug(debug)
      setDebugError(null)
      setApiError(null)
    } catch (error) {
      setActionError(error instanceof Error ? "実行を開始できませんでした。" : "実行の開始に失敗しました。")
    } finally {
      setIsStartingRun(false)
    }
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
        setDebugError("承認の反映に失敗しました。")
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

  return (
    <main className="relative min-h-screen overflow-hidden bg-[hsl(var(--background))] text-foreground">
      <div className="paper-layer" aria-hidden />
      <div className="paper-grid absolute inset-0 opacity-60" aria-hidden />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 rounded-2xl border border-slate-200 bg-white/85 p-5 shadow-sm backdrop-blur">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.24em] text-slate-500">マルチエージェント実行画面</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">実行管理</h1>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                実行の作成、開始、承認、進捗確認をひとつにまとめた画面です。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">日本語UI</Badge>
              <Badge variant="secondary">見やすさ優先</Badge>
              <Badge variant="outline">{runs.length} 件</Badge>
            </div>
          </div>
        </header>

        <section className="mb-6 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <Card>
            <CardHeader>
              <CardTitle>新しい実行</CardTitle>
              <CardDescription>件名と内容を入れて作成します。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700" htmlFor="run-title">
                  件名
                </label>
                <Input
                  id="run-title"
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  placeholder="例: 競合比較から提案骨子を作成"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700" htmlFor="run-prompt">
                  内容
                </label>
                <Textarea
                  id="run-prompt"
                  value={newPrompt}
                  onChange={(event) => setNewPrompt(event.target.value)}
                  placeholder="依頼の背景、やってほしいこと、重視したい点を入力"
                  className="min-h-[120px]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={createRun} disabled={isCreatingRun}>
                  {isCreatingRun ? "作成中..." : "実行を作成"}
                </Button>
                {actionError ? <p className="text-sm text-rose-700">{actionError}</p> : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>実行一覧</CardTitle>
              <CardDescription>作成済みの実行を選んで進捗を確認します。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {apiError ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  {apiError}
                </div>
              ) : null}
              {runs.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-600">
                  まだ実行がありません。左のフォームから作成してください。
                </div>
              ) : (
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
                        "rounded-xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300",
                        run.id === selectedRun?.id ? "border-slate-400 ring-1 ring-slate-200" : "border-slate-200",
                      )}
                    >
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="line-clamp-1 text-sm font-semibold text-slate-900">{run.title}</p>
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">{run.preview}</p>
                        </div>
                        <Badge variant={statusVariant(run.status)}>{statusLabel[run.status]}</Badge>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>{run.updatedAt}</span>
                        <span>{run.progress}%</span>
                      </div>
                      <div className="mt-2 h-1.5 rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-slate-700" style={{ width: `${run.progress}%` }} />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)_360px]">
          <Card>
            <CardHeader>
              <CardTitle>担当エージェント</CardTitle>
              <CardDescription>現在の担当状況です。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {(selectedRun?.cast ?? fallbackCast).length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-600">
                  まだ担当情報がありません。
                </div>
              ) : (
                (selectedRun?.cast ?? fallbackCast).map((member) => (
                  <div key={member.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: member.color }} />
                        <p className="text-sm font-semibold text-slate-900">{member.name}</p>
                      </div>
                      <Badge variant="outline">{member.state}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{member.role}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{selectedRun?.title ?? "実行未選択"}</CardTitle>
                {selectedRun ? <Badge variant={statusVariant(selectedRun.status)}>{statusLabel[selectedRun.status]}</Badge> : null}
                {selectedRun?.waitingApproval ? <Badge variant="warning">承認待ち</Badge> : null}
                {selectedRun && selectedRun.status === "draft" ? (
                  <Button size="sm" onClick={startSelectedRun} disabled={isStartingRun || !isPersistedRun}>
                    {isStartingRun ? "開始中..." : "実行を開始"}
                  </Button>
                ) : null}
              </div>
              <CardDescription>現在工程: {selectedRun?.currentStage ?? "-"}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!selectedRun ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
                  左側から実行を選ぶか、新しい実行を作成してください。
                </div>
              ) : selectedRun.messages.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
                  まだ会話はありません。開始すると進行状況がここに表示されます。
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
                        "w-full rounded-xl border p-4 text-left transition hover:border-slate-300",
                        selectedMessage?.id === message.id ? "border-slate-400 bg-slate-50" : "border-slate-200 bg-white",
                      )}
                      style={{ animationDelay: `${index * 90}ms` }}
                    >
                      <div className="mb-2 flex items-center justify-between gap-3 text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">{speaker?.name ?? "担当"}</span>
                        <span>{message.at}</span>
                      </div>
                      <p className="text-sm leading-7 text-slate-800">{message.visibleText}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500">
                        <span>タスク: {message.relatedTaskId}</span>
                        {message.relatedArtifactId ? <span>成果物: {message.relatedArtifactId}</span> : null}
                      </div>
                    </button>
                  )
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>詳細</CardTitle>
              <CardDescription>タスク、根拠、承認、内部状態を確認します。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
                {(["tasks", "evidence", "approval", "debug"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setInspectorTab(tab)}
                    className={cn(
                      "rounded-lg px-2 py-1.5 font-medium transition",
                      inspectorTab === tab
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-900",
                    )}
                  >
                    {tab === "tasks" ? "タスク" : tab === "evidence" ? "根拠" : tab === "approval" ? "承認" : "状態"}
                  </button>
                ))}
              </div>

              {inspectorTab === "tasks" && (
                <div className="space-y-2">
                  {(selectedRun?.tasks ?? []).length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-600">
                      タスクはまだありません。
                    </div>
                  ) : (
                    (selectedRun?.tasks ?? []).map((task) => (
                      <div key={task.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
                        <p className="font-medium text-slate-900">{task.goal}</p>
                        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                          <span>{task.assignedTo}</span>
                          <span>{task.status}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {inspectorTab === "evidence" && (
                <div className="space-y-2">
                  {(selectedRun?.evidence ?? []).length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-600">
                      根拠はまだありません。
                    </div>
                  ) : (
                    (selectedRun?.evidence ?? []).map((item) => (
                      <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
                        <p className="font-medium text-slate-900">{item.sourceRef}</p>
                        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                          <span>{item.sourceType}</span>
                          <span>信頼度 {item.confidenceScore.toFixed(2)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {inspectorTab === "approval" && (
                <div className="space-y-3 text-sm">
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                    <p className="font-semibold">承認待ち</p>
                    <p className="mt-1 text-sm leading-6">{selectedRun?.conditionText ?? "コメントを入れて承認操作を行えます。"}</p>
                  </div>
                  <Textarea
                    placeholder="承認コメント"
                    value={approvalComment}
                    onChange={(event) => setApprovalComment(event.target.value)}
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <Button variant="default" onClick={() => applyHumanDecision("approve")}>
                      承認
                    </Button>
                    <Button variant="secondary" onClick={() => applyHumanDecision("conditional")}>
                      条件付き承認
                    </Button>
                    <Button variant="destructive" onClick={() => applyHumanDecision("reject")}>
                      差し戻し
                    </Button>
                  </div>
                  <Button variant="outline" className="w-full" onClick={() => applyHumanDecision("edit")}>
                    一部編集提案
                  </Button>
                  {debugError ? (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-sm text-rose-700">
                      {debugError}
                    </div>
                  ) : null}
                </div>
              )}

              {inspectorTab === "debug" && (
                <div className="space-y-3">
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500">イベント履歴</p>
                    <div className="space-y-1.5 text-xs leading-5 text-slate-600">
                      {(backendDebug?.events ?? selectedRun?.eventLog ?? []).map((evt) => (
                        <p key={evt.id}>
                          {"createdAt" in evt ? new Date(evt.createdAt).toLocaleTimeString("ja-JP") : evt.at} / {evt.eventType} /
                          {"summary" in evt ? evt.summary : JSON.stringify(evt.payload)}
                        </p>
                      ))}
                    </div>
                  </div>

                  {selectedMessage ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500">選択中メッセージ</p>
                      <pre className="max-h-[240px] overflow-auto text-[11px] leading-relaxed text-slate-700">
                        {JSON.stringify(selectedMessage.internalEnvelope, null, 2)}
                      </pre>
                    </div>
                  ) : null}

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500">状態情報</p>
                    <pre className="max-h-[220px] overflow-auto text-[11px] leading-relaxed text-slate-600">
                      {JSON.stringify(backendDebug?.state ?? selectedRun?.stateJson ?? {}, null, 2)}
                    </pre>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500">構造化ログ</p>
                    <pre className="max-h-[200px] overflow-auto text-[11px] leading-relaxed text-slate-700">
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
