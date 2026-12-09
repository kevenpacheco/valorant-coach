import { ptBR } from './pt-BR.ts';

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

export type MessageKey = Leaves<typeof ptBR>;

const messages: unknown = ptBR;

function lookup(key: string): string | undefined {
  let node = messages;
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

export function format(template: string, params: Record<string, unknown> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = params[name];
    if (value === undefined || value === null) return '—';
    return Array.isArray(value) ? value.join(', ') : String(value);
  });
}

export function t(key: MessageKey, params?: Record<string, unknown>): string {
  return format(lookup(key) ?? key, params);
}

/** For keys that come from the API (error and diagnostic codes): unknown ones return undefined. */
export function tDynamic(key: string, params?: Record<string, unknown>): string | undefined {
  const template = lookup(key);
  return template === undefined ? undefined : format(template, params);
}
