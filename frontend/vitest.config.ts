import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

const nm = path.resolve(__dirname, "node_modules");

export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      allow: [path.resolve(__dirname, "..")],
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: [path.resolve(__dirname, "./vitest.setup.ts")],
    include: ["../tests/frontend/**/*.test.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
      "@testing-library/react": path.resolve(nm, "@testing-library/react"),
      react: path.resolve(nm, "react"),
      "react-dom": path.resolve(nm, "react-dom"),
      "lucide-react": path.resolve(nm, "lucide-react"),
      recharts: path.resolve(nm, "recharts"),
    },
  },
});
