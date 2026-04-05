export type ExecutorMode = "local_cli" | "api";

export type ExecutorRequest = {
  runId: string;
  taskId: string;
  stage: string;
  actor: string;
  queueJobId?: string;
};

export type ExecutorResult = {
  visibleText: string;
  artifactTitle: string;
  artifactContent: string;
  metadata: Record<string, unknown>;
  toolOutput: Record<string, unknown>;
};

export interface AgentExecutor {
  readonly mode: ExecutorMode;
  execute(request: ExecutorRequest): Promise<ExecutorResult>;
}
