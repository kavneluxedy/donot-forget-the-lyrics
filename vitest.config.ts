import { defineConfig } from "vitest/config";

// Config de test séparée : pas besoin du plugin React pour la logique pure.
export default defineConfig({ test: { environment: "node", include: ["src/**/*.test.ts"] } });
