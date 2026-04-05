import type { Prisma } from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { publishRunEvent } from "../../lib/runEvents";
import { enqueueStageTransition } from "../orchestration/orchestrator";
import { assertRunTransition } from "../orchestration/stateMachine";

const runInclude = {
  tasks: {
    orderBy: {
      createdAt: "asc"
    }
  },
  artifacts: {
    orderBy: {
      createdAt: "asc"
    }
  },
  evidence: {
    orderBy: {
      createdAt: "asc"
    }
  },
  messages: {
    orderBy: {
      createdAt: "asc"
    }
  },
  events: {
    orderBy: {
      createdAt: "asc"
    }
  },
  approvals: {
    orderBy: {
      createdAt: "desc"
    }
  },
  toolExecutions: {
    orderBy: {
      createdAt: "desc"
    }
  },
  guardrails: {
    orderBy: {
      createdAt: "desc"
    }
  }
} satisfies Prisma.RunInclude;

type HumanDecisionInput = {
  runId: string;
  stage: string;
  comment?: string;
  decidedBy: string;
  proposal?: string;
};

type HumanDecisionResult = {
  runId: string;
  status: string;
  currentStage: string;
  approvalStatus: string;
  comment?: string;
};

export async function listRuns() {
  return prisma.run.findMany({
    orderBy: {
      updatedAt: "desc"
    }
  });
}

export async function getRunById(runId: string) {
  return prisma.run.findUnique({
    where: { id: runId },
    include: runInclude
  });
}

export async function getRunMessages(runId: string) {
  return prisma.message.findMany({
    where: { runId },
    orderBy: { createdAt: "asc" }
  });
}

export async function getRunTasks(runId: string) {
  return prisma.task.findMany({
    where: { runId },
    orderBy: { createdAt: "asc" }
  });
}

export async function getRunArtifacts(runId: string) {
  return prisma.artifact.findMany({
    where: { runId },
    orderBy: { createdAt: "asc" }
  });
}

export async function getRunEvidence(runId: string) {
  return prisma.evidence.findMany({
    where: { runId },
    orderBy: { createdAt: "asc" }
  });
}

export async function createRun(input: { title: string; userPrompt: string; normalizedIntent?: string }) {
  const run = await prisma.$transaction(async (tx) => {
    const created = await tx.run.create({
      data: {
        title: input.title,
        userPrompt: input.userPrompt,
        normalizedIntent: input.normalizedIntent,
        status: "draft",
        currentStage: "intake"
      }
    });

    await tx.eventLog.create({
      data: {
        runId: created.id,
        eventType: "run.created",
        payload: {
          runId: created.id,
          agentId: "akari",
          taskId: "run:create",
          title: created.title
        }
      }
    });

    return created;
  });

  publishRunEvent(run.id, "run.created", {
    runId: run.id,
    status: run.status,
    stage: run.currentStage
  });

  return run;
}

export async function startRun(runId: string) {
  const existing = await prisma.run.findUniqueOrThrow({
    where: { id: runId }
  });
  assertRunTransition(existing.status, "running");

  const run = await prisma.run.update({
    where: { id: runId },
    data: {
      status: "running",
      currentStage: "intake"
    }
  });

  await enqueueStageTransition(run.id, "intake", "akari");
  publishRunEvent(run.id, "run.started", {
    runId: run.id,
    status: run.status,
    stage: run.currentStage
  });

  return run;
}

async function applyHumanDecision(
  input: HumanDecisionInput & {
    approvalStatus: string;
    nextRunStatus: "running" | "paused";
    nextStage: string;
    eventType: string;
    enqueue?: { stage: string; actor: string };
    metadata?: Record<string, unknown>;
  }
): Promise<HumanDecisionResult> {
  console.info("[human-gate.decision]", {
    runId: input.runId,
    taskId: `human_gate:${input.stage}`,
    agentId: input.decidedBy,
    approvalStatus: input.approvalStatus
  });

  const current = await prisma.run.findUniqueOrThrow({
    where: { id: input.runId }
  });
  assertRunTransition(current.status, input.nextRunStatus);

  const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const run = await tx.run.update({
      where: { id: input.runId },
      data: {
        status: input.nextRunStatus,
        currentStage: input.nextStage
      }
    });

    await tx.approval.create({
      data: {
        runId: input.runId,
        stage: input.stage,
        status: input.approvalStatus,
        comment: input.comment ?? input.proposal,
        decidedBy: input.decidedBy
      }
    });

    await tx.eventLog.create({
      data: {
        runId: input.runId,
        eventType: input.eventType,
        payload: {
          runId: input.runId,
          taskId: `human_gate:${input.stage}`,
          agentId: input.decidedBy,
          comment: input.comment ?? null,
          proposal: input.proposal ?? null,
          ...(input.metadata ?? {})
        }
      }
    });

    return run;
  });

  if (input.enqueue) {
    await enqueueStageTransition(input.runId, input.enqueue.stage, input.enqueue.actor);
  }

  publishRunEvent(input.runId, input.eventType, {
    runId: input.runId,
    status: updated.status,
    stage: updated.currentStage,
    approvalStatus: input.approvalStatus,
    comment: input.comment ?? input.proposal ?? null
  });

  return {
    runId: updated.id,
    status: updated.status,
    currentStage: updated.currentStage,
    approvalStatus: input.approvalStatus,
    comment: input.comment ?? input.proposal
  };
}

export async function approveRun(input: HumanDecisionInput): Promise<HumanDecisionResult> {
  return applyHumanDecision({
    ...input,
    approvalStatus: "approved",
    nextRunStatus: "running",
    nextStage: "finalize",
    eventType: "human_gate.approved",
    enqueue: {
      stage: "finalize",
      actor: input.decidedBy
    }
  });
}

export async function conditionalApproveRun(input: HumanDecisionInput): Promise<HumanDecisionResult> {
  return applyHumanDecision({
    ...input,
    approvalStatus: "conditional_approved",
    nextRunStatus: "running",
    nextStage: "dispatch",
    eventType: "human_gate.conditional_approved",
    enqueue: {
      stage: "dispatch",
      actor: input.decidedBy
    },
    metadata: {
      condition: input.comment ?? ""
    }
  });
}

export async function rejectRun(input: HumanDecisionInput): Promise<HumanDecisionResult> {
  return applyHumanDecision({
    ...input,
    approvalStatus: "rejected",
    nextRunStatus: "paused",
    nextStage: "dispatch",
    eventType: "human_gate.rejected"
  });
}

export async function proposeRunEdit(input: HumanDecisionInput): Promise<HumanDecisionResult> {
  return applyHumanDecision({
    ...input,
    approvalStatus: "edit_proposed",
    nextRunStatus: "paused",
    nextStage: "dispatch",
    eventType: "human_gate.edit_proposed",
    metadata: {
      editProposal: input.proposal ?? ""
    }
  });
}

export async function retryRun(runId: string) {
  const current = await prisma.run.findUniqueOrThrow({
    where: { id: runId }
  });
  assertRunTransition(current.status, "running");

  const run = await prisma.run.update({
    where: { id: runId },
    data: {
      status: "running"
    }
  });

  await enqueueStageTransition(run.id, run.currentStage, "tsuzuri");

  await prisma.eventLog.create({
    data: {
      runId: run.id,
      eventType: "run.retried",
      payload: {
        runId: run.id,
        taskId: `retry:${run.currentStage}`,
        agentId: "tsuzuri",
        stage: run.currentStage
      }
    }
  });

  publishRunEvent(run.id, "run.retried", {
    runId: run.id,
    status: run.status,
    stage: run.currentStage
  });

  return run;
}

export async function getRunState(runId: string) {
  const run = await prisma.run.findUnique({
    where: { id: runId }
  });

  if (!run) {
    return null;
  }

  const [taskCounts, approvalCount, guardrailCount] = await Promise.all([
    prisma.task.groupBy({
      by: ["status"],
      where: { runId },
      _count: { status: true }
    }),
    prisma.approval.count({ where: { runId } }),
    prisma.guardrailViolation.count({ where: { runId } })
  ]);

  return {
    runId: run.id,
    status: run.status,
    stage: run.currentStage,
    updatedAt: run.updatedAt.toISOString(),
    approvalCount,
    guardrailCount,
    taskCounts: taskCounts.reduce<Record<string, number>>(
      (accumulator: Record<string, number>, row: { status: string; _count: { status: number } }) => {
        accumulator[row.status] = row._count.status;
        return accumulator;
      },
      {}
    )
  };
}

export async function getRunEvents(runId: string) {
  return prisma.eventLog.findMany({
    where: { runId },
    orderBy: { createdAt: "asc" },
    take: 200
  });
}

export async function getRunDebug(runId: string) {
  const [run, state, events, approvals, toolExecutions, guardrails] = await Promise.all([
    getRunById(runId),
    getRunState(runId),
    getRunEvents(runId),
    prisma.approval.findMany({
      where: { runId },
      orderBy: { createdAt: "desc" },
      take: 20
    }),
    prisma.toolExecution.findMany({
      where: { runId },
      orderBy: { createdAt: "desc" },
      take: 50
    }),
    prisma.guardrailViolation.findMany({
      where: { runId },
      orderBy: { createdAt: "desc" },
      take: 20
    })
  ]);

  if (!state || !run) {
    return null;
  }

  return {
    run,
    state,
    approvals,
    events,
    toolExecutions,
    guardrails,
    queue: {
      waiting: 0,
      active: 0,
      delayed: 0
    }
  };
}
