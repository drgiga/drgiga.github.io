import { QueryClient } from "@tanstack/react-query";

// Substitui o @hatch/space-sdk do Muse no site estático.
export const spaceQueryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60_000, refetchOnWindowFocus: false, retry: 1 },
  },
});

export function setFailureNoticeText(_fn: () => string): void {}

export async function fileToBase64(file: File): Promise<{ dataBase64: string; mimeType: string }> {
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]!);
  return { dataBase64: btoa(bin), mimeType: file.type };
}

export type ApiRequest<_A = unknown, _K = unknown> = any;
export type ApiResponse<_A = unknown, _K = unknown> = any;

// Campos de formulário (o Muse gera name/required/maxLength a partir
// das actions). Aqui basta o name: a validação em português é do app.
export function actionFields<_T = unknown>(): any {
  return new Proxy(
    {},
    {
      get: (_t, action: string) =>
        new Proxy({}, { get: (_t2, field: string) => ({ name: field }) }),
    },
  );
}
