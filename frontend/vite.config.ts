import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import legacy from "@vitejs/plugin-legacy";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: "/myapp/",
  server: {
    host: "::",
    port: 8080,
    headers: {
      // Allow Range requests for PMTiles
      "Access-Control-Allow-Headers": "Range",
    },
  },
  plugins: [
    react(),
    legacy({
      targets: ["edge >= 86", "chrome >= 86", "firefox >= 78", "safari >= 13"],
    }),
    mode === "development" && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    css: false,
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
}));
