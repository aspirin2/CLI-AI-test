import { Queue } from "bullmq";
import { redisConnection } from "../lib/redis";
import type { ExecutorMode } from "../modules/executors/types";

export type OrchestratorJob = {
  runId: string;
  stage: string;
  actor: string;
  executorMode?: ExecutorMode;
};

export const ORCHESTRATOR_QUEUE_NAME = "run-orchestrator";

export const orchestratorQueue = new Queue<OrchestratorJob>(ORCHESTRATOR_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    removeOnComplete: true,
    backoff: {
      type: "exponential",
      delay: 1000
    }
  }
});
