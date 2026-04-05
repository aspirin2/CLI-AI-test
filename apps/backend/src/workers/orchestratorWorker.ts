import { Job, Worker } from "bullmq";
import type { Prisma } from "@prisma/client";
import { ORCHESTRATOR_QUEUE_NAME, OrchestratorJob } from "../queues/orchestratorQueue";
import { redisConnection } from "../lib/redis";
import { prisma } from "../lib/prisma";
import { resolveExecutor } from "../modules/executors/registry";

export function startOrchestratorWorker(): Worker<OrchestratorJob> {
  const worker = new Worker<OrchestratorJob>(
    ORCHESTRATOR_QUEUE_NAME,
    async (job: Job<OrchestratorJob>) => {
      const taskId = `stage:${job.data.stage}`;
      const executor = resolveExecutor(job.data.executorMode);

      console.info("[orchestrator.worker.execute]", {
        runId: job.data.runId,
        taskId,
        agentId: job.data.actor,
        queueJobId: job.id,
        executorMode: executor.mode
      });

      const execution = await executor.execute({
        runId: job.data.runId,
        taskId,
        stage: job.data.stage,
        actor: job.data.actor,
        queueJobId: job.id?.toString()
      });

      // Normalize executor output into domain records instead of coupling UI/state to raw executor payloads.
      await prisma.$transaction(async (tx) => {
        await tx.agent.upsert({
          where: { id: job.data.actor },
          update: {},
          create: {
            id: job.data.actor,
            name: job.data.actor,
            role: "runtime_executor",
            personaStyle: "system-generated"
          }
        });

        const artifact = await tx.artifact.create({
          data: {
            runId: job.data.runId,
            type: "executor_output",
            title: execution.artifactTitle,
            content: execution.artifactContent,
            metadata: {
              stage: job.data.stage,
              taskId,
              executorMode: executor.mode,
              ...execution.metadata
            },
            createdByAgentId: job.data.actor
          }
        });

        await tx.message.create({
          data: {
            runId: job.data.runId,
            agentId: job.data.actor,
            relatedTaskId: taskId,
            relatedArtifactId: artifact.id,
            visibleText: execution.visibleText,
            internalEnvelope: {
              runId: job.data.runId,
              taskId,
              fromAgent: "orchestrator",
              toAgent: job.data.actor,
              intent: "execute_stage",
              stage: job.data.stage,
              executorMode: executor.mode
            }
          }
        });

        await tx.toolExecution.create({
          data: {
            runId: job.data.runId,
            taskId,
            toolName: `executor:${executor.mode}`,
            input: {
              runId: job.data.runId,
              stage: job.data.stage,
              actor: job.data.actor,
              queueJobId: job.id?.toString(),
              executorMode: executor.mode
            },
            output: execution.toolOutput as Prisma.InputJsonValue,
            status: "completed"
          }
        });

        await tx.eventLog.create({
          data: {
            runId: job.data.runId,
            eventType: "orchestrator.job.executed",
            payload: {
              runId: job.data.runId,
              taskId,
              agentId: job.data.actor,
              stage: job.data.stage,
              actor: job.data.actor,
              queueJobId: job.id,
              executorMode: executor.mode
            }
          }
        });
      });

      return {
        processed: true
      };
    },
    {
      connection: redisConnection
    }
  );

  worker.on("failed", (job: Job<OrchestratorJob> | undefined, error: Error) => {
    console.error("orchestrator-worker failed", {
      runId: job?.data.runId,
      taskId: job ? `stage:${job.data.stage}` : undefined,
      agentId: job?.data.actor,
      queueJobId: job?.id,
      executorMode: job?.data.executorMode,
      error: error.message
    });
  });

  return worker;
}
