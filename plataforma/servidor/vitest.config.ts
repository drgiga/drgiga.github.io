import { defineConfig } from "vitest/config";
export default defineConfig({ test: { setupFiles: ["./testes/sem-rede.ts"], testTimeout: 30_000 } });
