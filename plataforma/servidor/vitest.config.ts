import { defineConfig } from "vitest/config";
// expect.poll: 10 s (no GitHub Actions, com os testes do navegador em paralelo, o login com PBKDF2 passou de 1 s e o teste falhou à toa)
export default defineConfig({ test: { setupFiles: ["./testes/sem-rede.ts"], testTimeout: 60_000, hookTimeout: 60_000, expect: { poll: { timeout: 10_000 } } } });
