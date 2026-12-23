// CPF opcional no checkout (Fernando, 23/12). Nunca impede a venda: inválido ou ausente é ignorado.
import type { Env } from "./tipos";
import { soDigitos } from "./util";

export function cpfValido(v: unknown): string | null {
  const d = soDigitos(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return null;
  const dv = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i); return ((s * 10) % 11) % 10; };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]) ? d : null;
}

/** Guarda o CPF no cliente. Se já havia outro, o antigo fica e o novo vai para conferência. */
export async function guardarCpf(env: Env, clienteId: number, bruto: unknown) {
  const cpf = cpfValido(bruto);
  if (!cpf) return;
  try {
    await env.DB.prepare("UPDATE clientes SET cpf_outro=CASE WHEN cpf IS NOT NULL AND cpf<>?1 THEN ?1 ELSE cpf_outro END, cpf=COALESCE(cpf, ?1) WHERE id=?2").bind(cpf, clienteId).run();
  } catch { console.log("cpf: não foi possível guardar"); } // sem o erro no registro: ele poderia trazer o número
}
