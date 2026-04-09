import type { RunDetail } from "@/lib/types";

export type BackendRun = {
  id: string;
  title: string;
  status: RunDetail["status"];
  currentStage?: string | null;
  updatedAt?: string;
  tasks?: Array<{ id: string; goal: string; status: RunDetail["tasks"][number]["status"]; assignedAgentId?: string }>;
  evidence?: Array<{ id: string; sourceType: string; sourceRef: string; confidenceScore: number }>;
  messages?: Array<{
    id: string;
    agentId: string;
    visibleText: string;
    relatedTaskId?: string | null;
    relatedArtifactId?: string | null;
    internalEnvelope: Record<string, unknown>;
    createdAt?: string;
  }>;
  events?: Array<{ id: string; eventType: string; payload: Record<string, unknown>; createdAt?: string }>;
};

const castCatalog = [
  { id: "akari", name: "灯", role: "Intake", color: "#E85D75" },
  { id: "tsuzuri", name: "綴", role: "Planner", color: "#F39C4A" },
  { id: "fukuro", name: "梟", role: "Researcher", color: "#2F80ED" },
  { id: "ren", name: "錬", role: "Tooling", color: "#8E44AD" },
  { id: "shiori", name: "栞", role: "Evidence", color: "#22A06B" },
  { id: "tsumugi", name: "紡", role: "Synthesis", color: "#0E7490" },
  { id: "kusabi", name: "楔", role: "Critic", color: "#C0392B" }
] as const;

export function toRunDetail(run: BackendRun): RunDetail {
  return {
    id: run.id,
    isLocalOnly: false,
    title: run.title,
    status: run.status,
    updatedAt: run.updatedAt ? new Date(run.updatedAt).toLocaleString("ja-JP") : "未更新",
    progress: Math.min(100, (run.tasks?.length ?? 0) === 0 ? 0 : Math.round(((run.tasks?.filter((task) => task.status === "completed").length ?? 0) / (run.tasks?.length ?? 1)) * 100)),
    waitingApproval: run.status === "waiting_approval",
    preview: run.messages?.[0]?.visibleText ?? "進行ログ待ち",
    currentStage: run.currentStage ?? "intake",
    cast: castCatalog.map((cast) => ({
      ...cast,
      state: run.tasks?.some((task) => task.assignedAgentId === cast.id && task.status === "running") ? "working" : "idle"
    })),
    messages: (run.messages ?? []).map((message) => ({
      id: message.id,
      agentId: message.agentId,
      visibleText: message.visibleText,
      at: message.createdAt ? new Date(message.createdAt).toLocaleTimeString("ja-JP") : "--:--",
      relatedTaskId: message.relatedTaskId ?? String(message.internalEnvelope.taskId ?? "unlinked"),
      relatedArtifactId: message.relatedArtifactId ?? undefined,
      internalEnvelope: message.internalEnvelope as RunDetail["messages"][number]["internalEnvelope"]
    })),
    tasks: (run.tasks ?? []).map((task) => ({
      id: task.id,
      goal: task.goal,
      status: task.status,
      assignedTo: task.assignedAgentId ?? "未割当"
    })),
    evidence: run.evidence ?? [],
    eventLog: (run.events ?? []).map((eventItem) => ({
      id: eventItem.id,
      eventType: eventItem.eventType,
      summary: JSON.stringify(eventItem.payload),
      at: eventItem.createdAt ? new Date(eventItem.createdAt).toLocaleTimeString("ja-JP") : "--:--"
    })),
    stateJson: {
      runId: run.id,
      stage: run.currentStage ?? "intake",
      status: run.status
    }
  };
}
