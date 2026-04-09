// @vitest-environment jsdom

import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  cleanup();
});

vi.mock("@/lib/api", () => ({
  API_BASE: "https://backend.example.com/api",
  API_BASE_FROM_ENV: true,
  API_BASE_IS_LOCALHOST: false,
  fetchRunsApi: vi.fn().mockResolvedValue([]),
  fetchRunApi: vi.fn().mockResolvedValue(null),
  createRunApi: vi.fn().mockResolvedValue({
    id: "run_ui_happy_path",
    title: "UI Happy Path Test",
    status: "draft"
  }),
  startRunApi: vi.fn().mockResolvedValue({
    id: "run_ui_happy_path",
    title: "UI Happy Path Test",
    status: "running",
    currentStage: "intake"
  }),
  humanDecisionApi: vi.fn().mockResolvedValue({}),
  fetchRunDebugApi: vi.fn().mockResolvedValue({
    run: {},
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

    fireEvent.change(screen.getByPlaceholderText("例: 競合比較から提案骨子を作成"), {
      target: { value: "UI Happy Path Test" }
    });

    fireEvent.change(screen.getByPlaceholderText("依頼の背景、やってほしいこと、重視したい点を入力"), {
      target: { value: "競合比較を開始し、承認待ちまで進める" }
    });

    fireEvent.click(screen.getByRole("button", { name: "実行を作成" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /UI Happy Path Test/ })).toBeInTheDocument();
      expect(screen.getByText("実行を作成しました。開始すると次へ進みます。")).toBeInTheDocument();
      expect(screen.getAllByText("下書き").length).toBeGreaterThan(0);
    });
  });

  it("shows start button for persisted draft and starts the run", async () => {
    const { createRunApi, startRunApi, fetchRunApi, fetchRunDebugApi } = await import("@/lib/api");

    vi.mocked(fetchRunApi)
      .mockResolvedValueOnce({
        id: "run_ui_happy_path",
        title: "UI Happy Path Test",
        status: "draft",
        currentStage: "intake",
        tasks: [],
        evidence: [],
        messages: [],
        events: [],
      })
      .mockResolvedValue({
        id: "run_ui_happy_path",
        title: "UI Happy Path Test",
        status: "running",
        currentStage: "intake",
        tasks: [],
        evidence: [],
        messages: [],
        events: [],
      });

    vi.mocked(fetchRunDebugApi).mockResolvedValue({
      run: {},
      state: { status: "running", stage: "intake" },
      events: [],
      approvals: [],
      toolExecutions: [],
      queue: { waiting: 0, active: 1, delayed: 0 },
      guardrails: [],
    });

    render(<HomePage />);

    fireEvent.change(screen.getByPlaceholderText("例: 競合比較から提案骨子を作成"), {
      target: { value: "UI Happy Path Test" }
    });

    fireEvent.change(screen.getByPlaceholderText("依頼の背景、やってほしいこと、重視したい点を入力"), {
      target: { value: "競合比較を開始し、承認待ちまで進める" }
    });

    fireEvent.click(screen.getByRole("button", { name: "実行を作成" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "実行を開始" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "実行を開始" }));

    await waitFor(() => {
      expect(startRunApi).toHaveBeenCalledWith("run_ui_happy_path");
      expect(createRunApi).toHaveBeenCalled();
      expect(screen.getAllByText("実行中").length).toBeGreaterThan(0);
    });
  });
});
