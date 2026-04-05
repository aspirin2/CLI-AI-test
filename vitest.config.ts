import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: {
    alias: {
      "@/components": fileURLToPath(new URL("./apps/frontend/components", import.meta.url)),
      "@/lib": fileURLToPath(new URL("./apps/frontend/lib", import.meta.url))
    }
  },
  test: {
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
    include: [
      "packages/shared/src/**/*.unit.test.ts",
      "apps/backend/src/**/*.unit.test.ts",
      "apps/backend/src/**/*.integration.test.ts",
      "apps/frontend/**/*.unit.test.ts",
      "apps/frontend/**/*.unit.test.tsx",
      "tests/e2e/**/*.e2e.test.tsx"
    ]
  }
});
