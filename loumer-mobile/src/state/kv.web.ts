/* No browser, o mesmo armário fica no localStorage (para testar o protótipo). */

export function kvGet<T>(key: string, fallback: T): T {
  try {
    const v = globalThis.localStorage?.getItem(`loumer:${key}`);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function kvSet(key: string, value: unknown) {
  try {
    globalThis.localStorage?.setItem(`loumer:${key}`, JSON.stringify(value));
  } catch {
    // Sem espaço ou modo privado: fica só em memória até fechar.
  }
}
