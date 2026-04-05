import { env } from "../../config/env";
import type { AgentExecutor, ExecutorRequest, ExecutorResult } from "./types";

export class ApiExecutor implements AgentExecutor {
  public readonly mode = "api" as const;

  async execute(request: ExecutorRequest): Promise<ExecutorResult> {
    if (!env.API_EXECUTOR_URL) {
      throw new Error("API_EXECUTOR_URL is not configured");
    }

    const response = await fetch(env.API_EXECUTOR_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      throw new Error(`ApiExecutor failed with status ${response.status}`);
    }

    const payload = (await response.json()) as Partial<ExecutorResult>;
    if (
      typeof payload.visibleText !== "string" ||
      typeof payload.artifactTitle !== "string" ||
      typeof payload.artifactContent !== "string" ||
      !payload.metadata ||
      typeof payload.metadata !== "object" ||
      !payload.toolOutput ||
      typeof payload.toolOutput !== "object"
    ) {
      throw new Error("ApiExecutor response schema mismatch");
    }

    return {
      visibleText: payload.visibleText,
      artifactTitle: payload.artifactTitle,
      artifactContent: payload.artifactContent,
      metadata: payload.metadata as Record<string, unknown>,
      toolOutput: payload.toolOutput as Record<string, unknown>
    };
  }
}
