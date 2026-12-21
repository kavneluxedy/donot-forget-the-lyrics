import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// GitHub Pages sert le site sous /<nom-du-dépôt>/
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? "/donot-forget-the-lyrics/" : "/",
  plugins: [react()],
  test: { environment: "node" },
});
