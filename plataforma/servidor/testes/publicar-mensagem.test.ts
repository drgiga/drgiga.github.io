// 22/12: o repositório da loja é público e o commit do painel levava o e-mail do login na mensagem.
import { it, expect } from "vitest";
import { quem } from "../src/publicar";
it("mensagem do commit da loja sem e-mail", () => {
  expect(quem("dono@exemplo.com")).toBe("login do painel");
  expect(quem("dono@exemplo.com (desfeito: não publicou)")).toBe("login do painel (desfeito: não publicou)");
  expect(quem("sistema (cadastro que ficou sem cupom)")).toBe("sistema (cadastro que ficou sem cupom)");
});
