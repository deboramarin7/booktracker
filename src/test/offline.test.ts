import { describe, it, expect, beforeEach, vi } from "vitest";
import { createOfflineFetch, flushQueue, initOffline, getOfflineState, clearOfflineData } from "@/lib/offline";

const URL_LIST = "https://x.supabase.co/rest/v1/books?select=*&user_id=eq.u1&order=added_at.desc";
const URL_ONE = "https://x.supabase.co/rest/v1/books?id=eq.b1&user_id=eq.u1&select=*";
const json = (v: unknown) => new Response(JSON.stringify(v), { status: 200, headers: { "Content-Type": "application/json" } });
const down = () => Promise.reject(new TypeError("Failed to fetch"));

beforeEach(() => { localStorage.clear(); });

describe("modo sin conexión", () => {
  it("guarda las lecturas y las devuelve si no hay internet", async () => {
    let online = true;
    const base = vi.fn((_: RequestInfo | URL) => (online ? Promise.resolve(json([{ id: "b1", user_id: "u1", title: "A", pages_read: 10 }])) : down()));
    const f = createOfflineFetch(base as unknown as typeof fetch);
    await (await f(URL_LIST, { method: "GET" })).json();
    online = false;
    const res = await f(URL_LIST, { method: "GET" });
    expect(await res.json()).toEqual([{ id: "b1", user_id: "u1", title: "A", pages_read: 10 }]);
    expect(getOfflineState().online).toBe(false);
  });

  it("un cambio sin conexión se guarda en la cola, se ve al momento y se envía al volver", async () => {
    let online = true;
    const sent: { url: string; init: RequestInit }[] = [];
    const base = vi.fn((url: string, init?: RequestInit) => {
      if (!online) return down();
      if ((init?.method || "GET") === "GET") return Promise.resolve(json([{ id: "b1", user_id: "u1", title: "A", pages_read: 10 }]));
      sent.push({ url, init: init! });
      return Promise.resolve(new Response(null, { status: 204 }));
    });
    const f = createOfflineFetch(base as unknown as typeof fetch);
    await f(URL_LIST, { method: "GET" });
    online = false;

    // Apuntar la página 50
    const res = await f(URL_ONE, { method: "PATCH", body: JSON.stringify({ pages_read: 50 }), headers: { Prefer: "return=representation", Accept: "application/vnd.pgrst.object+json" } });
    expect(await res.json()).toMatchObject({ id: "b1", title: "A", pages_read: 50 });
    // Al recargar sin conexión ya sale la página 50
    expect(await (await f(URL_LIST, { method: "GET" })).json()).toEqual([{ id: "b1", user_id: "u1", title: "A", pages_read: 50 }]);

    // Añadir un libro: recibe su id ya
    const add = await f("https://x.supabase.co/rest/v1/books?select=*", { method: "POST", body: JSON.stringify({ user_id: "u1", title: "Nuevo" }), headers: { Prefer: "return=representation", Accept: "application/vnd.pgrst.object+json" } });
    const nuevo = await add.json();
    expect(nuevo.id).toMatch(/[0-9a-f-]{36}/);
    expect((await (await f(URL_LIST, { method: "GET" })).json()).map((b: { title: string }) => b.title)).toEqual(["Nuevo", "A"]);
    expect(getOfflineState().pending).toBe(2);

    // Vuelve internet
    online = true;
    const synced = vi.fn();
    window.addEventListener("bt-synced", synced);
    initOffline({ headers: async () => ({ apikey: "k", Authorization: "Bearer nuevo" }), fetch: base as unknown as typeof fetch });
    await flushQueue();
    expect(sent.map((s) => s.init.method)).toEqual(["PATCH", "POST"]);
    expect((sent[0].init.headers as Record<string, string>).Authorization).toBe("Bearer nuevo");
    expect(JSON.parse(sent[1].init.body as string)).toMatchObject({ id: nuevo.id, title: "Nuevo" });
    expect(getOfflineState().pending).toBe(0);
    expect(synced).toHaveBeenCalled();
  });

  it("al cerrar sesión no quedan datos", async () => {
    const f = createOfflineFetch((() => Promise.resolve(json([{ id: "x" }]))) as unknown as typeof fetch);
    await f(URL_LIST, { method: "GET" });
    expect(Object.keys(localStorage).some((k) => k.startsWith("bt-off:"))).toBe(true);
    clearOfflineData();
    expect(Object.keys(localStorage).some((k) => k.startsWith("bt-off"))).toBe(false);
  });
});
