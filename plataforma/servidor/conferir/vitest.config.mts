// Só para o workflow "conferir": roda conferir/*.conf.ts (fora do npm test).
import { defineConfig } from "vitest/config";
import { resolve } from "node:path";
export default defineConfig({ root: resolve(import.meta.dirname, ".."), test: { include: ["conferir/*.conf.ts"], setupFiles: ["./testes/sem-rede.ts"], testTimeout: 120_000 } });
