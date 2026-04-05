import Fastify from "fastify";
import { beforeEach, describe, expect, it, vi } from "vitest";

const serviceMocks = vi.hoisted(() => ({
  listRuns: vi.fn(),
  createRun: vi.fn(),
  startRun: vi.fn(),
  retryRun: vi.fn(),
  approveRun: vi.fn(),
  conditionalApproveRun: vi.fn(),
  rejectRun: vi.fn(),
  proposeRunEdit: vi.fn(),
  getRunById: vi.fn(),
  getRunState: vi.fn(),
  getRunEvents: vi.fn(),
  getRunMessages: vi.fn(),
  getRunTasks: vi.fn(),
  getRunArtifacts: vi.fn(),
  getRunEvidence: vi.fn(),
  getRunDebug: vi.fn()
}));

vi.mock("../modules/runs/service", () => serviceMocks);

import { runsRoutes } from "./runs";

describe("runsRoutes", () => {
  beforeEach(() => {
    Object.values(serviceMocks).forEach((mockFn) => mockFn.mockReset());
  });

  it("returns run list", async () => {
    serviceMocks.listRuns.mockResolvedValueOnce([{ id: "run_1", title: "demo" }]);

    const app = Fastify();
    await app.register(runsRoutes, { prefix: "/api" });

    const response = await app.inject({ method: "GET", url: "/api/runs" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([{ id: "run_1", title: "demo" }]);

    await app.close();
  });

  it("creates run with validated payload", async () => {
    serviceMocks.createRun.mockResolvedValueOnce({ id: "run_2", title: "new run" });

    const app = Fastify();
    await app.register(runsRoutes, { prefix: "/api" });

    const response = await app.inject({
      method: "POST",
      url: "/api/runs",
      payload: {
        title: "new run",
        userPrompt: "競合比較"
      }
    });

    expect(response.statusCode).toBe(201);
    expect(serviceMocks.createRun).toHaveBeenCalledWith({
      title: "new run",
      userPrompt: "競合比較"
    });

    await app.close();
  });

  it("starts run for valid run id", async () => {
    serviceMocks.startRun.mockResolvedValueOnce({ id: "run_3", status: "running" });

    const app = Fastify();
    await app.register(runsRoutes, { prefix: "/api" });

    const response = await app.inject({ method: "POST", url: "/api/runs/run_3/start" });

    expect(response.statusCode).toBe(200);
    expect(serviceMocks.startRun).toHaveBeenCalledWith("run_3");

    await app.close();
  });

  it("returns run detail for valid run id", async () => {
    serviceMocks.getRunById.mockResolvedValueOnce({ id: "run_4", title: "detail" });

    const app = Fastify();
    await app.register(runsRoutes, { prefix: "/api" });

    const response = await app.inject({ method: "GET", url: "/api/runs/run_4" });

    expect(response.statusCode).toBe(200);
    expect(serviceMocks.getRunById).toHaveBeenCalledWith("run_4");

    await app.close();
  });

  it("retries run for valid run id", async () => {
    serviceMocks.retryRun.mockResolvedValueOnce({ id: "run_4", status: "running" });

    const app = Fastify();
    await app.register(runsRoutes, { prefix: "/api" });

    const response = await app.inject({ method: "POST", url: "/api/runs/run_4/retry" });

    expect(response.statusCode).toBe(200);
    expect(serviceMocks.retryRun).toHaveBeenCalledWith("run_4");

    await app.close();
  });

  it("rejects invalid create payload", async () => {
    const app = Fastify();
    await app.register(runsRoutes, { prefix: "/api" });

    const response = await app.inject({
      method: "POST",
      url: "/api/runs",
      payload: {
        title: "",
        userPrompt: ""
      }
    });

    expect(response.statusCode).toBeGreaterThanOrEqual(400);
    expect(serviceMocks.createRun).not.toHaveBeenCalled();

    await app.close();
  });
});
