import { QueryClient } from "@tanstack/react-query";

// Substitui o @hatch/space-sdk do Muse no site estático.
export const spaceQueryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60_000, refetchOnWindowFocus: false, retry: 1 },
  },
});

export function setFailureNoticeText(_fn: () => string): void {}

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
