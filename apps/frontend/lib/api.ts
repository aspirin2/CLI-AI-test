import type { HumanDecisionAction, RunDebugResponse } from "@/lib/types"
import type { BackendRun } from "@/lib/transform"

const rawApiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim()
const fallbackApiBase = process.env.NODE_ENV === "development" ? "http://localhost:4000/api" : "/api"

export const API_BASE = (rawApiBase && rawApiBase.length > 0 ? rawApiBase : fallbackApiBase).replace(/\/$/, "")
export const API_BASE_FROM_ENV = Boolean(rawApiBase && rawApiBase.length > 0)
export const API_BASE_IS_LOCALHOST = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(API_BASE)

type CreateRunInput = {
  title: string
  userPrompt: string
}

export async function createRunApi(input: CreateRunInput): Promise<{ id: string; title: string; status: string }> {
  const response = await fetch(`${API_BASE}/runs`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(`create run failed: ${response.status}`)
  }

  return response.json()
}

export async function startRunApi(runId: string): Promise<{ id: string; title: string; status: string; currentStage?: string }> {
  const response = await fetch(`${API_BASE}/runs/${runId}/start`, {
    method: "POST",
    headers: { "content-type": "application/json" },
  })

  if (!response.ok) {
    throw new Error(`start run failed: ${response.status}`)
  }

  return response.json()
}

export async function fetchRunsApi(): Promise<BackendRun[]> {
  const response = await fetch(`${API_BASE}/runs`, {
    method: "GET",
    cache: "no-store",
  })

  if (!response.ok) {
    throw new Error(`list runs failed: ${response.status}`)
  }

  return response.json()
}

export async function fetchRunApi(runId: string): Promise<BackendRun> {
  const response = await fetch(`${API_BASE}/runs/${runId}`, {
    method: "GET",
    cache: "no-store",
  })

  if (!response.ok) {
    throw new Error(`fetch run failed: ${response.status}`)
  }

  return response.json()
}

export async function humanDecisionApi(args: {
  runId: string
  action: HumanDecisionAction
  stage?: string
  comment?: string
  proposal?: string
  decidedBy?: string
}) {
  const path =
    args.action === "approve"
      ? "approve"
      : args.action === "conditional"
        ? "conditional-approve"
        : args.action === "reject"
          ? "reject"
          : "edit-proposal"

  const response = await fetch(`${API_BASE}/runs/${args.runId}/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      stage: args.stage ?? "human_gate",
      comment: args.comment,
      proposal: args.proposal,
      decidedBy: args.decidedBy ?? "主",
    }),
  })

  if (!response.ok) {
    throw new Error(`human decision failed: ${response.status}`)
  }

  return response.json()
}

export async function fetchRunDebugApi(runId: string): Promise<RunDebugResponse> {
  const response = await fetch(`${API_BASE}/runs/${runId}/debug`, {
    method: "GET",
    cache: "no-store",
  })

  if (!response.ok) {
    throw new Error(`debug fetch failed: ${response.status}`)
  }

  return response.json()
}

export function subscribeToRunStream(runId: string, onEvent: () => void): () => void {
  const eventSource = new EventSource(`${API_BASE}/runs/${runId}/stream`)

  const handler = () => onEvent()
  eventSource.addEventListener("snapshot", handler)
  eventSource.addEventListener("run.created", handler)
  eventSource.addEventListener("run.started", handler)
  eventSource.addEventListener("run.retried", handler)
  eventSource.addEventListener("human_gate.approved", handler)
  eventSource.addEventListener("human_gate.conditional_approved", handler)
  eventSource.addEventListener("human_gate.rejected", handler)
  eventSource.addEventListener("human_gate.edit_proposed", handler)

  return () => {
    eventSource.close()
  }
}
