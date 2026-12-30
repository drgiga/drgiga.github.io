export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  // variáveis (wrangler.toml)
  SITE_URL: string;               // endereço que o cliente vê (links, volta do pagamento)
  SITE_ARQUIVOS?: string;         // de onde o servidor lê os arquivos publicados da loja (dados.json, cep, descrições); vazio = SITE_URL
  TESTE_URL?: string; // loja de teste (plataforma/teste); vazio = o painel não mostra o botão
  ALLOWED_ORIGINS: string;
  ASAAS_ENV: string;              // sandbox | producao
  PAGAMENTO_ONLINE: string;       // desligado | ligado
  OLIST_V3?: string;              // "ligado" = a conexão do aplicativo (v3) passa a valer; senão fica só em teste (23/12)
  CANCELAR_OLIST?: string;        // "ligado" libera o cancelamento no Olist (src/cancelar-olist.ts); o botão do painel ainda precisa ser ligado
  PEDIDOS_OLIST?: string;         // "ligado" libera o envio dos pedidos do site ao Olist (src/olist-envio.ts); o botão do painel ainda precisa ser ligado
  OLIST_ESCRITA: string;          // desligado | ligado (enviar ajuste de estoque e promoção ao Olist)
  PUBLICAR_SITE: string;          // desligado | ligado (gravar dados.json no GitHub)
  GITHUB_REPO: string;            // ex.: drgiga/drgiga.github.io
  GITHUB_BRANCH: string;
  OLIST_REDIRECT_URI: string;
  // segredos (wrangler secret put / painel Cloudflare) — NUNCA no código
  SETUP_TOKEN?: string;
  CHAVE_CRIPTO?: string;
  ASAAS_API_KEY?: string;
  ASAAS_WEBHOOK_TOKEN?: string;
  ASAAS_API_KEY_PRODUCAO?: string;       // chave NOVA da conta REAL do Asaas (a do Vendizap não é tocada), usada com ASAAS_ENV=producao
  ASAAS_WEBHOOK_TOKEN_PRODUCAO?: string; // senha do aviso de pagamento da conta REAL
  INFINITEPAY_API_KEY?: string;   // chave da InfinitePay (inchk_...), segredo
  MERCADOPAGO_ACCESS_TOKEN?: string;    // Mercado Pago: Access Token de produção (segredo)
  MERCADOPAGO_PUBLIC_KEY?: string;      // Mercado Pago: Public Key (vai para a loja mostrar os campos do cartão)
  MERCADOPAGO_WEBHOOK_SECRET?: string;  // Mercado Pago: assinatura secreta dos avisos (Webhooks)
  INFINITEPAY_HANDLE?: string;    // InfiniteTag da loja, sem o $
  OLIST_CLIENT_ID?: string;
  OLIST_CLIENT_SECRET?: string;
  OLIST_WEBHOOK_SEGREDO?: string;
  OLIST_TOKEN?: string;            // token da API v2 do Olist (só leitura do estoque no nosso código)
  GITHUB_TOKEN?: string;
  AMBIENTE?: string;               // "teste" só no ambiente de teste (plataforma/teste)
  // e-mail automático (src/email.ts): os dois só existem com o domínio da loja ligado
  EMAIL?: { send(m: { to: string; from: string | { email: string; name: string }; subject: string; html: string; text: string; headers?: Record<string, string> }): Promise<unknown> };
  EMAIL_REMETENTE?: string;        // ex.: avisos@dominio-da-loja.com.br
}
export type Raw = any;
