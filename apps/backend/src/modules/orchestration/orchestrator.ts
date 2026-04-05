import { orchestratorQueue } from "../../queues/orchestratorQueue";
import { prisma } from "../../lib/prisma";
import type { ExecutorMode } from "../executors/types";

// Orchestrator only dispatches execution requests; model execution is handled by executor implementations.
export async function enqueueStageTransition(
  runId: string,
  stage: string,
  actor: string,
  executorMode: ExecutorMode = "local_cli"
): Promise<void> {
  const taskId = `stage:${stage}`;

  await orchestratorQueue.add("stage-transition", {
    runId,
    stage,
    actor,
    executorMode
  });

  console.info("[orchestrator.enqueue]", {
    runId,
    taskId,
    agentId: actor,
    stage,
    executorMode
  });

  await prisma.eventLog.create({
    data: {
      runId,
      eventType: "orchestrator.stage.enqueued",
      payload: {
        runId,
        taskId,
        agentId: actor,
        stage,
        actor,
        executorMode
      }
    }
  });
}
