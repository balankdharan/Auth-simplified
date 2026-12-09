import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Where the Express API runs. In Docker this is the backend container.
const API_TARGET = process.env.API_TARGET || "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  server: {
    host: process.env.HOST || "localhost",
    proxy: {
      // same-origin cookies in dev: frontend calls /api/*, vite forwards to Express
      "/api": API_TARGET,
    },
  },
});
