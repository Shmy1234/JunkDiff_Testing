import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "apps/web/src"),
      "@junkdiff/shared": path.resolve(__dirname, "packages/shared/src/index.ts"),
      "@junkdiff/github": path.resolve(__dirname, "packages/github/src/index.ts"),
      "@junkdiff/reviewer": path.resolve(__dirname, "packages/reviewer/src/index.ts")
    }
  },
  test: {
    environment: "node",
    globals: true,
    setupFiles: ["./apps/web/src/test/setup.ts"],
    exclude: ["**/node_modules/**", "**/.node_modules*/**", "**/.next/**", "**/._*"]
  }
});
