import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The browser calls /api/... and Vite forwards it to the agent server, so no CORS setup is needed.
// The slash matters: /api also matches the module /api.ts and the page stays blank.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: { "/api/": "http://localhost:8787" } },
});
