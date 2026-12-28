/** Supabase de mentira para los tests: guarda las tablas en memoria, nunca toca datos reales. */
type Row = Record<string, unknown>;

export const USER_ID = "usuaria-1";

export function createFakeSupabase() {
  const tables: Record<string, Row[]> = {};
  const calls: { table: string; action: string; payload?: unknown }[] = [];
  let failNext: string | null = null;
  let nextId = 1;

  function from(table: string) {
    let action = "select";
    let payload: Row | Row[] | undefined;
    let single = false;
    const filters: ((r: Row) => boolean)[] = [];

    const run = () => {
      calls.push({ table, action, payload });
      if (failNext) {
        const message = failNext;
        failNext = null;
        return { data: null, error: { message } };
      }
      const rows = (tables[table] ??= []);
      const matches = (r: Row) => filters.every((f) => f(r));
      let data: Row[];
      if (action === "insert") {
        data = [payload!].flat().map((r) => ({ id: `id-${nextId++}`, added_at: "2026-01-01T00:00:00Z", ...r }));
        rows.push(...data);
      } else if (action === "update") {
        data = rows.filter(matches);
        data.forEach((r) => Object.assign(r, payload));
      } else if (action === "delete") {
        data = rows.filter(matches);
        tables[table] = rows.filter((r) => !matches(r));
      } else {
        data = rows.filter(matches);
      }
      const copy = data.map((r) => ({ ...r }));
      return { data: single ? copy[0] ?? null : copy, error: null };
    };

    const query = {
      select: () => query,
      insert: (p: Row | Row[]) => { action = "insert"; payload = p; return query; },
      update: (p: Row) => { action = "update"; payload = p; return query; },
      delete: () => { action = "delete"; return query; },
      eq: (c: string, v: unknown) => { filters.push((r) => r[c] === v); return query; },
      ilike: (c: string, v: string) => { filters.push((r) => String(r[c]).toLowerCase() === v.toLowerCase()); return query; },
      order: () => query,
      single: () => { single = true; return query; },
      then: (ok: (v: unknown) => unknown, ko?: (e: unknown) => unknown) => Promise.resolve().then(run).then(ok, ko),
    };
    return query;
  }

  const session = { user: { id: USER_ID } };
  const channel = { on: () => channel, subscribe: () => channel };

  return {
    client: {
      from,
      auth: {
        getSession: async () => ({ data: { session } }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      },
      channel: () => channel,
      removeChannel: () => {},
      functions: { invoke: async () => ({ data: { books: [{ coverUrl: "https://ejemplo.com/portada.jpg" }] }, error: null }) },
    },
    tables,
    calls,
    failNextWith: (message: string) => { failNext = message; },
    reset: () => {
      Object.keys(tables).forEach((k) => delete tables[k]);
      calls.length = 0;
      failNext = null;
      nextId = 1;
    },
  };
}
