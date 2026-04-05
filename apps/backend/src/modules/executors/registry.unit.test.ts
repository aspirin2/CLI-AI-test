import { beforeEach, describe, expect, it, vi } from "vitest";

describe("resolveExecutor", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.stubEnv("DATABASE_URL", "postgresql://localhost:5432/test");
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
  });

  it("uses local executor by default", async () => {
    vi.stubEnv("DEFAULT_EXECUTOR_MODE", "local_cli");
    const { resolveExecutor } = await import("./registry");

    const executor = resolveExecutor();
    expect(executor.mode).toBe("local_cli");
  });

  it("uses api executor when explicitly requested", async () => {
    vi.stubEnv("DEFAULT_EXECUTOR_MODE", "local_cli");
    const { resolveExecutor } = await import("./registry");

    const executor = resolveExecutor("api");
    expect(executor.mode).toBe("api");
  });
});
