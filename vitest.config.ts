import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "./src") },
      // Vite 8 mis-resolves zod 3.25's `export { z }` namespace re-export; use its CJS entry in tests.
      { find: /^zod$/, replacement: path.resolve(__dirname, "./node_modules/zod/index.cjs") },
    ],
  },
});
