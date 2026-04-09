export type RunStatus = "draft" | "running" | "waiting_approval" | "paused" | "failed" | "completed"
export type AgentState = "idle" | "thinking" | "working" | "waiting" | "reviewing" | "done"

export type CastMember = {
  id: string
  name: string
  role: string
  color: string
  state: AgentState
}

export type Envelope = {
  runId: string
  taskId: string
  fromAgent: string
  toAgent: string
  intent: string
  goal: string
  constraints: string[]
  doneDefinition: string[]
  inputArtifacts: string[]
  priority: "normal" | "high"
  requiresHumanApproval: boolean
}

export type TimelineMessage = {
  id: string
  agentId: string
  visibleText: string
  at: string
  relatedTaskId: string
  relatedArtifactId?: string
  internalEnvelope: Envelope
}

export type RunTask = {
  id: string
  goal: string
  status: "queued" | "running" | "blocked" | "waiting_approval" | "failed" | "completed"
  assignedTo: string
}

export type EvidenceItem = {
  id: string
  sourceType: string
  sourceRef: string
  confidenceScore: number
}

export type RunDetail = {
  id: string
  isLocalOnly?: boolean
  title: string
  status: RunStatus
  updatedAt: string
  progress: number
  waitingApproval: boolean
  preview: string
  currentStage: string
  conditionText?: string
  cast: CastMember[]
  messages: TimelineMessage[]
  tasks: RunTask[]
  evidence: EvidenceItem[]
  eventLog: { id: string; eventType: string; summary: string; at: string }[]
  stateJson: Record<string, unknown>
}

export type HumanDecisionAction = "approve" | "conditional" | "reject" | "edit"

export type RunDebugResponse = {
  run?: Record<string, unknown>
  state: Record<string, unknown>
  events: Array<{
    id: string
    eventType: string
    payload: Record<string, unknown>
    createdAt: string
  }>
  approvals: Array<{
    id: string
    status: string
    stage: string
    comment: string | null
    decidedBy: string
    createdAt: string
  }>
  toolExecutions: Array<{
    id: string
    taskId: string
    toolName: string
    status: string
    createdAt: string
  }>
  queue?: {
    waiting: number
    active: number
    delayed: number
  }
  guardrails?: Array<{
    id: string
    ruleName: string
    severity: string
    detail: string
    createdAt: string
  }>
}
