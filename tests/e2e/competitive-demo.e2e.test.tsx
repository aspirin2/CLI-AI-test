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

describe("E2E demo: competitor proposal run", () => {
  it("shows the seeded competitor comparison run on first render", () => {
    render(<HomePage />);

    expect(screen.getByRole("button", { name: /競合比較から提案骨子作成/ })).toBeInTheDocument();
    expect(screen.getByText(/根拠強度の低い箇所には注記/)).toBeInTheDocument();
  });
});
