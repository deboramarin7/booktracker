/**
 * Modo sin conexión.
 *
 * Todas las consultas a la base de datos pasan por aquí (es el «fetch» del cliente de Supabase):
 *  - Lecturas (GET): se guarda una copia de cada respuesta. Si no hay internet, se devuelve la copia.
 *  - Cambios (POST/PATCH/DELETE): si no hay internet, se guardan en una cola, se aplican a las copias
 *    (para que la app los vea al momento y tras recargar) y se envían solos al volver la conexión.
 *
 * Solo afecta a las tablas (/rest/v1/). Buscar libros, subir fotos o iniciar sesión siguen
 * necesitando internet.
 */

const CACHE_PREFIX = "bt-off:";
const QUEUE_KEY = "bt-off-queue";
const REST = "/rest/v1/";
/** Tablas con id automático: al crear una fila sin conexión se le pone ya su id definitivo. */
const UUID_TABLES = new Set(["books", "wishlist", "book_rereads", "active_rereads", "reading_sessions", "custom_achievements", "book_of_year_selections"]);
const NOT_FILTERS = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

interface Queued {
  id: string;
  url: string;
  method: string;
  body?: string;
  prefer?: string;
  at: number;
}

interface Cached {
  body: string;
  status: number;
  range?: string | null;
}

export interface OfflineState {
  online: boolean;
  pending: number;
  syncing: boolean;
}

type Row = Record<string, unknown>;
type Fetch = typeof fetch;

// ─── Estado y avisos ──────────────────────────────────────────────────────────

let netDown = false;
let syncing = false;
const listeners = new Set<(s: OfflineState) => void>();

function isOnline() {
  return !netDown && (typeof navigator === "undefined" || navigator.onLine !== false);
}

export function getOfflineState(): OfflineState {
  return { online: isOnline(), pending: readQueue().length, syncing };
}

function emit() {
  const state = getOfflineState();
  listeners.forEach((fn) => fn(state));
}

export function subscribeOffline(fn: (s: OfflineState) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

function setNetDown(value: boolean) {
  if (netDown !== value) { netDown = value; emit(); }
}

// ─── Almacenamiento ───────────────────────────────────────────────────────────

function store(): Storage | null {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
}

function readQueue(): Queued[] {
  try { return JSON.parse(store()?.getItem(QUEUE_KEY) || "[]"); } catch { return []; }
}

function writeQueue(q: Queued[]) {
  try {
    if (q.length) store()?.setItem(QUEUE_KEY, JSON.stringify(q));
    else store()?.removeItem(QUEUE_KEY);
  } catch { /* sin espacio */ }
  emit();
}

function cacheKey(url: string, accept: string | null) {
  return CACHE_PREFIX + (accept?.includes("vnd.pgrst.object") ? "1|" : "n|") + url;
}

function saveCache(key: string, value: Cached) {
  const s = store();
  if (!s) return;
  try { s.setItem(key, JSON.stringify(value)); } catch {
    // Sin espacio: se borran las copias más antiguas y se reintenta una vez.
    Object.keys(s).filter((k) => k.startsWith(CACHE_PREFIX)).slice(0, 20).forEach((k) => s.removeItem(k));
    try { s.setItem(key, JSON.stringify(value)); } catch { /* da igual */ }
  }
}

function readCache(key: string): Cached | null {
  try { return JSON.parse(store()?.getItem(key) || "null"); } catch { return null; }
}

/** Al cerrar sesión: se borran las copias y la cola (en un móvil compartido no deben quedar datos). */
export function clearOfflineData() {
  const s = store();
  if (!s) return;
  Object.keys(s).filter((k) => k.startsWith(CACHE_PREFIX) || k === QUEUE_KEY).forEach((k) => s.removeItem(k));
  emit();
}

// ─── Utilidades de URL y filas ────────────────────────────────────────────────

function parse(url: string): { table: string; filters: [string, string][] } | null {
  try {
    const u = new URL(url);
    const i = u.pathname.indexOf(REST);
    if (i < 0) return null;
    const table = u.pathname.slice(i + REST.length);
    if (!table || table.startsWith("rpc/")) return null;
    const filters: [string, string][] = [];
    u.searchParams.forEach((value, key) => {
      if (NOT_FILTERS.has(key)) return;
      const m = value.match(/^eq\.(.*)$/);
      if (m) filters.push([key, m[1]]);
    });
    return { table, filters };
  } catch { return null; }
}

const matches = (row: Row, filters: [string, string][]) => filters.every(([k, v]) => String(row[k]) === v);

function parseBody(body?: string): Row[] {
  if (!body) return [];
  try { const v = JSON.parse(body); return Array.isArray(v) ? v : [v]; } catch { return []; }
}

function headerOf(init: RequestInit | undefined, name: string): string | null {
  const h = init?.headers;
  if (!h) return null;
  if (h instanceof Headers) return h.get(name);
  if (Array.isArray(h)) return h.find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1] ?? null;
  const rec = h as Record<string, string>;
  const k = Object.keys(rec).find((x) => x.toLowerCase() === name.toLowerCase());
  return k ? rec[k] : null;
}

/** Aplica un cambio a todas las copias guardadas de esa tabla y devuelve las filas resultantes. */
function applyToCache(table: string, method: string, filters: [string, string][], rows: Row[], upsert: boolean): Row[] {
  const s = store();
  const result: Row[] = [];
  const seen = new Set<string>();
  if (method === "PATCH" && rows[0]) {
    // Filas afectadas: las que cumplan el filtro en cualquier copia.
    const patch = rows[0];
    if (s) Object.keys(s).filter((k) => k.startsWith(CACHE_PREFIX)).forEach((k) => {
      const info = parse(k.slice(CACHE_PREFIX.length + 2));
      if (info?.table !== table) return;
      const c = readCache(k);
      if (!c) return;
      let data: unknown;
      try { data = JSON.parse(c.body); } catch { return; }
      const list: Row[] = Array.isArray(data) ? data : data && typeof data === "object" ? [data as Row] : [];
      let changed = false;
      const next = list.map((row) => {
        if (!matches(row, filters)) return row;
        changed = true;
        const merged = { ...row, ...patch };
        const id = String(merged.id ?? JSON.stringify(filters));
        if (!seen.has(id)) { seen.add(id); result.push(merged); }
        return merged;
      });
      if (changed) saveCache(k, { ...c, body: JSON.stringify(Array.isArray(data) ? next : next[0]) });
    });
    if (!result.length) result.push({ ...Object.fromEntries(filters), ...patch });
    return result;
  }

  if (s) Object.keys(s).filter((k) => k.startsWith(CACHE_PREFIX + "n|")).forEach((k) => {
    const info = parse(k.slice(CACHE_PREFIX.length + 2));
    if (info?.table !== table) return;
    const c = readCache(k);
    if (!c) return;
    let list: Row[];
    try { const d = JSON.parse(c.body); if (!Array.isArray(d)) return; list = d; } catch { return; }
    let next = list;
    if (method === "DELETE") next = list.filter((row) => !matches(row, filters));
    if (method === "POST") {
      // Solo se añade a las listas cuyos filtros cumple la fila nueva (p. ej. del mismo usuario).
      const fitting = rows.filter((r) => matches(r, info.filters));
      const ids = new Set(fitting.map((r) => String(r.id)));
      next = upsert ? [...fitting, ...list.filter((r) => !ids.has(String(r.id)))] : [...fitting, ...list];
    }
    if (next !== list) saveCache(k, { ...c, body: JSON.stringify(next) });
  });
  return method === "POST" ? rows : [];
}

function respond(rows: Row[], accept: string | null, prefer: string | null, method: string): Response {
  const headers = { "Content-Type": "application/json" };
  if (method === "DELETE" || !prefer?.includes("return=representation")) return new Response(null, { status: 204 });
  if (accept?.includes("vnd.pgrst.object")) return new Response(JSON.stringify(rows[0] ?? {}), { status: 200, headers });
  return new Response(JSON.stringify(rows), { status: 200, headers });
}

// ─── El fetch del cliente ─────────────────────────────────────────────────────

const isNetworkError = (e: unknown) => e instanceof TypeError || (e instanceof DOMException && e.name !== "AbortError");

export function createOfflineFetch(base: Fetch = (input, init) => fetch(input, init)): Fetch {
  return async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = (init?.method || (typeof input === "object" && "method" in input ? input.method : "GET")).toUpperCase();
    const info = parse(url);
    if (!info) return base(input, init);

    const accept = headerOf(init, "Accept");

    if (method === "GET" || method === "HEAD") {
      const key = cacheKey(url, accept) + (method === "HEAD" ? "|head" : "");
      const fromCache = () => {
        const c = readCache(key);
        if (!c) return null;
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (c.range) headers["Content-Range"] = c.range;
        return new Response(method === "HEAD" ? null : c.body, { status: c.status, headers });
      };
      if (!isOnline()) {
        const cached = fromCache();
        if (cached) return cached;
      }
      try {
        const res = await base(input, init);
        setNetDown(false);
        if (res.ok) {
          const body = method === "HEAD" ? "" : await res.clone().text();
          saveCache(key, { body, status: res.status, range: res.headers.get("Content-Range") });
        }
        return res;
      } catch (e) {
        if (!isNetworkError(e)) throw e;
        setNetDown(true);
        const cached = fromCache();
        if (cached) return cached;
        throw e;
      }
    }

    // Cambios. Los marcados con «x-bt-no-queue» (sincronizaciones automáticas) no se guardan para luego.
    if (headerOf(init, "x-bt-no-queue")) {
      // Se quita antes de enviarla: Supabase no acepta cabeceras desconocidas.
      const headers = new Headers(init?.headers);
      headers.delete("x-bt-no-queue");
      return base(input, { ...init, headers });
    }
    const prefer = headerOf(init, "Prefer");
    const queue = (): Response => {
      let body = typeof init?.body === "string" ? init.body : undefined;
      const upsert = !!prefer?.includes("resolution=");
      let rows = parseBody(body);
      if (method === "POST" && !upsert && UUID_TABLES.has(info.table)) {
        rows = rows.map((r) => (r.id ? r : { id: crypto.randomUUID(), ...r }));
        body = JSON.stringify(rows.length === 1 && !body?.trim().startsWith("[") ? rows[0] : rows);
      }
      writeQueue([...readQueue(), { id: crypto.randomUUID(), url, method, body, prefer: prefer || undefined, at: Date.now() }]);
      const out = applyToCache(info.table, method, info.filters, rows, upsert);
      return respond(method === "POST" && rows.some((r) => !r.created_at) ? out.map((r) => ({ created_at: new Date().toISOString(), ...r })) : out, accept, prefer, method);
    };

    // Si ya hay cambios esperando, este va detrás para respetar el orden.
    if (!isOnline() || readQueue().length) return queue();
    try {
      const res = await base(input, init);
      setNetDown(false);
      return res;
    } catch (e) {
      if (!isNetworkError(e)) throw e;
      setNetDown(true);
      return queue();
    }
  };
}

// ─── Enviar la cola ───────────────────────────────────────────────────────────

let getHeaders: (() => Promise<Record<string, string>>) | null = null;
let baseFetch: Fetch = (input, init) => fetch(input, init);
let onFailed: ((n: number) => void) | null = null;

export async function flushQueue(): Promise<void> {
  if (syncing || !getHeaders || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
  let q = readQueue();
  if (!q.length) return;
  syncing = true; emit();
  let failed = 0;
  let sent = 0;
  try {
    const headers = await getHeaders();
    while (q.length) {
      const item = q[0];
      let res: Response;
      try {
        res = await baseFetch(item.url, {
          method: item.method,
          headers: { ...headers, "Content-Type": "application/json", Prefer: (item.prefer || "").split(",").filter((p) => !p.includes("return=")).concat("return=minimal").join(",") },
          body: item.body,
        });
      } catch {
        setNetDown(true);
        break; // sigue sin conexión: se reintenta más tarde
      }
      setNetDown(false);
      // 409 = ya existía (se llegó a guardar antes de cortarse la conexión).
      if (!res.ok && res.status !== 409) failed++;
      else sent++;
      q = readQueue().filter((x) => x.id !== item.id);
      writeQueue(q);
    }
  } finally {
    syncing = false; emit();
  }
  if (failed && onFailed) onFailed(failed);
  if (sent && typeof window !== "undefined") window.dispatchEvent(new Event("bt-synced"));
}

/** Se llama una vez al crear el cliente de Supabase. */
export function initOffline(opts: { headers: () => Promise<Record<string, string>>; fetch?: Fetch; onFailed?: (n: number) => void }) {
  getHeaders = opts.headers;
  if (opts.fetch) baseFetch = opts.fetch;
  if (opts.onFailed) onFailed = opts.onFailed;
  if (typeof window === "undefined") return;
  window.addEventListener("online", () => { setNetDown(false); flushQueue(); });
  window.addEventListener("offline", emit);
  setTimeout(flushQueue, 2000);
  setInterval(() => { if (readQueue().length) flushQueue(); }, 30000);
}

export function setOfflineFailureHandler(fn: (n: number) => void) {
  onFailed = fn;
}
