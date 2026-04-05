import { describe, expect, it, vi, beforeEach } from "vitest";

const { addMock, createMock } = vi.hoisted(() => ({
  addMock: vi.fn(),
  createMock: vi.fn()
}));

vi.mock("../../queues/orchestratorQueue", () => ({
  orchestratorQueue: {
    add: addMock
  }
}));

vi.mock("../../lib/prisma", () => ({
  prisma: {
    eventLog: {
      create: createMock
    }
  }
}));

import { enqueueStageTransition } from "./orchestrator";

describe("enqueueStageTransition", () => {
  beforeEach(() => {
    addMock.mockReset();
    createMock.mockReset();
  });

  it("enqueues a stage transition and persists event log", async () => {
    addMock.mockResolvedValueOnce(undefined);
    createMock.mockResolvedValueOnce(undefined);

    await enqueueStageTransition("run_123", "intake", "akari");

    expect(addMock).toHaveBeenCalledTimes(1);
    expect(addMock).toHaveBeenCalledWith("stage-transition", {
      runId: "run_123",
      stage: "intake",
      actor: "akari",
      executorMode: "local_cli"
    });

    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith({
      data: {
        runId: "run_123",
        eventType: "orchestrator.stage.enqueued",
        payload: {
          stage: "intake",
          actor: "akari",
          executorMode: "local_cli",
          runId: "run_123",
          taskId: "stage:intake",
          agentId: "akari"
        }
      }
    });
  });
});
