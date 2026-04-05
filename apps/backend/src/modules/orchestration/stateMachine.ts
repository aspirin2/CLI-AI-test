import type { RunStatus, TaskStatus } from "@cli-ai-test/shared";

const runTransitions: Record<RunStatus, RunStatus[]> = {
  draft: ["running", "failed"],
  running: ["waiting_approval", "paused", "failed", "completed"],
  waiting_approval: ["running", "paused", "failed", "completed"],
  paused: ["running", "failed"],
  failed: ["running"],
  completed: []
};

const taskTransitions: Record<TaskStatus, TaskStatus[]> = {
  queued: ["running", "blocked", "failed"],
  running: ["waiting_approval", "blocked", "failed", "completed"],
  blocked: ["queued", "running", "failed"],
  waiting_approval: ["running", "failed", "completed"],
  failed: ["queued", "running"],
  completed: []
};

export function canTransitionRunStatus(from: RunStatus, to: RunStatus): boolean {
  return runTransitions[from].includes(to);
}

export function canTransitionTaskStatus(from: TaskStatus, to: TaskStatus): boolean {
  return taskTransitions[from].includes(to);
}

export function assertRunTransition(from: RunStatus, to: RunStatus): void {
  if (!canTransitionRunStatus(from, to)) {
    throw new Error(`Invalid run transition: ${from} -> ${to}`);
  }
}

export function assertTaskTransition(from: TaskStatus, to: TaskStatus): void {
  if (!canTransitionTaskStatus(from, to)) {
    throw new Error(`Invalid task transition: ${from} -> ${to}`);
  }
}
