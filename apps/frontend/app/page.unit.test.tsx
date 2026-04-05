// @vitest-environment jsdom

import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  fetchRunsApi: vi.fn().mockResolvedValue([]),
  fetchRunApi: vi.fn().mockResolvedValue(null),
  createRunApi: vi.fn().mockResolvedValue({
    id: "run_ui_happy_path",
    title: "UI Happy Path Test",
    status: "draft"
  }),
  humanDecisionApi: vi.fn().mockResolvedValue({}),
  fetchRunDebugApi: vi.fn().mockResolvedValue({
    run: null,
    state: {},
    tasks: [],
    events: [],
    queue: {
      waiting: 0,
      active: 0,
      delayed: 0
    }
  }),
  subscribeToRunStream: vi.fn(() => () => {})
}));

import HomePage from "./page";

describe("HomePage", () => {
  it("creates a run from intake form and renders it in run list", async () => {
    render(<HomePage />);

    fireEvent.change(screen.getByPlaceholderText("Run タイトル"), {
      target: { value: "UI Happy Path Test" }
    });

    fireEvent.change(screen.getByPlaceholderText("依頼内容（例: 競合比較から提案骨子を作成）"), {
      target: { value: "競合比較を開始し、承認待ちまで進める" }
    });

    fireEvent.click(screen.getByRole("button", { name: "新しい Run を作成" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /UI Happy Path Test/ })).toBeInTheDocument();
      expect(screen.getByText("Run を作成しました。開始ボタンで Intake に進みます。")).toBeInTheDocument();
      expect(screen.getAllByText("下書き").length).toBeGreaterThan(0);
    });
  });
});
