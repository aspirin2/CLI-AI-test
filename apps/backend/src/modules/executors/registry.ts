import { env } from "../../config/env";
import { ApiExecutor } from "./apiExecutor";
import { LocalCliExecutor } from "./localCliExecutor";
import type { AgentExecutor, ExecutorMode } from "./types";

const localCliExecutor = new LocalCliExecutor();
const apiExecutor = new ApiExecutor();

export function resolveExecutor(mode?: ExecutorMode): AgentExecutor {
  const selectedMode = mode ?? env.DEFAULT_EXECUTOR_MODE;
  if (selectedMode === "api") {
    return apiExecutor;
  }

  return localCliExecutor;
}
