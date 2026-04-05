// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  fetchRunsApi: vi.fn().mockResolvedValue([]),
  fetchRunApi: vi.fn().mockResolvedValue(null),
  createRunApi: vi.fn(),
  humanDecisionApi: vi.fn(),
  fetchRunDebugApi: vi.fn().mockResolvedValue({ state: {}, events: [], approvals: [], toolExecutions: [] }),
  subscribeToRunStream: vi.fn(() => () => {})
}));

import HomePage from "../../apps/frontend/app/page";

describe("E2E demo: minutes to tasks run", () => {
  it("shows waiting approval state for the meeting-minutes sample", () => {
    render(<HomePage />);

    expect(screen.getByRole("button", { name: /議事録から論点整理とタスク化/ })).toBeInTheDocument();
    expect(screen.getAllByText("承認待ち").length).toBeGreaterThan(0);
  });
});
