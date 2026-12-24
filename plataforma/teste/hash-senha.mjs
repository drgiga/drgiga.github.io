// Gera o código guardado de uma senha (mesmo formato de plataforma/servidor/src/auth.ts). Uso: node hash-senha.mjs <senha>
import { pbkdf2Sync, randomBytes } from "node:crypto";
const sal = randomBytes(16);
console.log(`pbkdf2-sha256$100000$${sal.toString("base64")}$${pbkdf2Sync(process.argv[2], sal, 100_000, 32, "sha256").toString("base64")}`);
