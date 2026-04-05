// @vitest-environment jsdom

import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import HomePage from "../../apps/frontend/app/page";

describe("E2E: run creation happy path", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates run via API layer and shows it on run list", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.endsWith("/runs")) {
        return {
          ok: true,
          json: async () => ({
            id: "run_e2e_01",
            title: "E2E Happy Path Run",
            status: "draft"
          })
        } as Response;
      }

      return {
        ok: true,
        json: async () => ({})
      } as Response;
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<HomePage />);

    fireEvent.change(screen.getByPlaceholderText("Run タイトル"), {
      target: { value: "E2E Happy Path Run" }
    });

    fireEvent.change(screen.getByPlaceholderText("依頼内容（例: 競合比較から提案骨子を作成）"), {
      target: { value: "競合比較を開始し、承認ゲートまで進める" }
    });

    fireEvent.click(screen.getByRole("button", { name: "新しい Run を作成" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
      expect(screen.getByRole("button", { name: /E2E Happy Path Run/ })).toBeInTheDocument();
      expect(screen.getByText("Run を作成しました。開始ボタンで Intake に進みます。")).toBeInTheDocument();
    });
  });
});
