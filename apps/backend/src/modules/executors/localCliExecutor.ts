import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { env } from "../../config/env";
import type { AgentExecutor, ExecutorRequest, ExecutorResult } from "./types";

const execFileAsync = promisify(execFile);

export class LocalCliExecutor implements AgentExecutor {
  public readonly mode = "local_cli" as const;

  async execute(request: ExecutorRequest): Promise<ExecutorResult> {
    const configuredBin = env.LOCAL_CLI_EXECUTOR_BIN?.trim();
    if (!configuredBin) {
      return this.buildFallbackResult(request, "mock-local-execution");
    }

    try {
      const { stdout } = await execFileAsync(configuredBin, [JSON.stringify(request)], {
        timeout: env.LOCAL_CLI_EXECUTOR_TIMEOUT_MS
      });

      const parsed = parseStructuredStdout(stdout);
      if (parsed) {
        return parsed;
      }

      return this.buildFallbackResult(request, String(stdout).trim() || "local-cli-executed");
    } catch (error) {
      const reason = error instanceof Error ? error.message : "local-cli-execution-failed";
      return this.buildFallbackResult(request, reason);
    }
  }

  private buildFallbackResult(request: ExecutorRequest, note: string): ExecutorResult {
    return {
      visibleText: `実行担当(${request.actor})が ${request.stage} をローカル経路で処理した。`,
      artifactTitle: `${request.stage} result`,
      artifactContent: JSON.stringify(
        {
          runId: request.runId,
          stage: request.stage,
          actor: request.actor,
          note
        },
        null,
        2
      ),
      metadata: {
        executorMode: this.mode,
        note
      },
      toolOutput: {
        executorMode: this.mode,
        note
      }
    };
  }
}

function parseStructuredStdout(stdout: string): ExecutorResult | null {
  try {
    const parsed = JSON.parse(stdout) as Partial<ExecutorResult>;
    if (
      typeof parsed.visibleText === "string" &&
      typeof parsed.artifactTitle === "string" &&
      typeof parsed.artifactContent === "string" &&
      parsed.metadata &&
      typeof parsed.metadata === "object" &&
      parsed.toolOutput &&
      typeof parsed.toolOutput === "object"
    ) {
      return {
        visibleText: parsed.visibleText,
        artifactTitle: parsed.artifactTitle,
        artifactContent: parsed.artifactContent,
        metadata: parsed.metadata as Record<string, unknown>,
        toolOutput: parsed.toolOutput as Record<string, unknown>
      };
    }
  } catch {
    return null;
  }

  return null;
}
