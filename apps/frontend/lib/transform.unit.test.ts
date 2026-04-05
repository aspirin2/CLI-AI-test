import { describe, expect, it } from "vitest";

import { toRunDetail } from "./transform";

describe("toRunDetail", () => {
  it("maps backend run payload into cast-aware UI state", () => {
    const detail = toRunDetail({
      id: "run_1",
      title: "demo",
      status: "running",
      currentStage: "research",
      updatedAt: "2026-04-04T10:00:00.000Z",
      tasks: [
        { id: "task_1", goal: "調査", status: "running", assignedAgentId: "fukuro" },
        { id: "task_2", goal: "統合", status: "completed", assignedAgentId: "tsumugi" }
      ],
      messages: [
        {
          id: "msg_1",
          agentId: "fukuro",
          visibleText: "出典を確認中。",
          internalEnvelope: { taskId: "task_1" },
          createdAt: "2026-04-04T10:01:00.000Z"
        }
      ]
    });

    expect(detail.cast.find((member) => member.id === "fukuro")?.state).toBe("working");
    expect(detail.messages[0]?.relatedTaskId).toBe("task_1");
    expect(detail.progress).toBe(50);
  });
});
