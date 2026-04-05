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

describe("E2E demo: incident first report run", () => {
  it("shows the seeded incident reporting run and debug inspector shell", () => {
    render(<HomePage />);

    expect(screen.getByRole("button", { name: /障害一次報告/ })).toBeInTheDocument();
    expect(screen.getByText("Inspector")).toBeInTheDocument();
  });
});
