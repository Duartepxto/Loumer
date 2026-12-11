import { db } from "../../recording";

/*
 * Pequeno armário de chave → valor no telemóvel (tabela kv do loumer.db).
 * Guarda as bikes e os detalhes de cada volta (nome, descrição, bike) em JSON.
 */
db.execSync("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)");

export function kvGet<T>(key: string, fallback: T): T {
  try {
    const row = db.getFirstSync<{ v: string }>("SELECT v FROM kv WHERE k = ?", key);
    return row ? (JSON.parse(row.v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function kvSet(key: string, value: unknown) {
  db.runSync("INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", key, JSON.stringify(value));
}
