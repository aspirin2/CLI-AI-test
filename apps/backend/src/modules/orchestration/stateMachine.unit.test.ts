import { describe, expect, it } from "vitest";

import { assertRunTransition, assertTaskTransition, canTransitionRunStatus } from "./stateMachine";

describe("stateMachine", () => {
  it("allows valid run transitions", () => {
    expect(canTransitionRunStatus("draft", "running")).toBe(true);
    expect(() => assertRunTransition("running", "waiting_approval")).not.toThrow();
  });

  it("rejects invalid run transitions", () => {
    expect(() => assertRunTransition("completed", "running")).toThrow("Invalid run transition");
  });

  it("rejects invalid task transitions", () => {
    expect(() => assertTaskTransition("completed", "running")).toThrow("Invalid task transition");
  });
});
