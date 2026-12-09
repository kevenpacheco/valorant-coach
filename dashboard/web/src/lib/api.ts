import { t, tDynamic } from '@/i18n';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly fields: { path: string; code: string }[] = [],
  ) {
    super(code);
  }

  /** Message in the interface language. */
  get text() {
    return tDynamic(`errors.${this.code}`) ?? t('errors.unexpected', { code: this.code });
  }
}

export async function api<T = void>(method: string, url: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 429) throw new ApiError(429, 'rate_limited');
    throw new ApiError(response.status, data?.error?.code ?? `http_${response.status}`, data?.error?.fields);
  }
  return data as T;
}

export const errorText = (e: unknown) => (e instanceof ApiError ? e.text : t('errors.unexpected', { code: String(e) }));
