import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

// Las tablas y funciones de «Lectores» aún no están en los tipos generados.
const db = supabase as unknown as SupabaseClient;

export type FollowStatus = "pending" | "accepted" | null;

export interface ReaderSummary {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
}

export interface ReaderSearchResult extends ReaderSummary {
  followStatus: FollowStatus;
}

export interface ReaderDetail extends ReaderSummary {
  motto: string;
  booksCount: number;
  followersCount: number;
  followingCount: number;
  followStatus: FollowStatus;
  followsMe: FollowStatus;
  isSelf: boolean;
}

export interface Connection extends ReaderSummary {
  direction: "following" | "follower";
  status: "pending" | "accepted";
  createdAt: string;
}

export interface ReaderBook {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  rating: number;
  endDate: string | null;
  saga: string | null;
  sagaOrder: string | null;
  genre: string;
  review: string | null;
}

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
const summary = (r: Row): ReaderSummary => ({
  userId: str(r.user_id),
  username: str(r.username),
  displayName: str(r.display_name),
  avatarUrl: str(r.avatar_url),
});

/** Formato válido del @usuario: 3-20 letras minúsculas, números, punto o guion bajo. */
export const USERNAME_RE = /^[a-z0-9._]{3,20}$/;
export const normalizeUsername = (value: string) => value.trim().replace(/^@/, "").toLowerCase();

export async function searchReaders(q: string): Promise<ReaderSearchResult[]> {
  const { data, error } = await db.rpc("search_readers", { q });
  if (error) throw error;
  return ((data as Row[]) ?? []).map((r) => ({ ...summary(r), followStatus: (r.follow_status as FollowStatus) ?? null }));
}

export async function getReader(username: string): Promise<ReaderDetail | null> {
  const { data, error } = await db.rpc("reader_by_username", { p_username: username });
  if (error) throw error;
  const r = (data as Row[] | null)?.[0];
  if (!r) return null;
  return {
    ...summary(r),
    motto: str(r.motto),
    booksCount: Number(r.books_count) || 0,
    followersCount: Number(r.followers_count) || 0,
    followingCount: Number(r.following_count) || 0,
    followStatus: (r.follow_status as FollowStatus) ?? null,
    followsMe: (r.follows_me as FollowStatus) ?? null,
    isSelf: r.is_self === true,
  };
}

export async function getReaderBooks(userId: string): Promise<ReaderBook[]> {
  const { data, error } = await db.rpc("reader_books", { p_user: userId });
  if (error) throw error;
  return ((data as Row[]) ?? []).map((r) => ({
    id: str(r.id),
    title: str(r.title),
    author: str(r.author),
    coverUrl: str(r.cover_url),
    rating: Number(r.rating) || 0,
    endDate: (r.end_date as string | null) ?? null,
    saga: (r.saga as string | null) ?? null,
    sagaOrder: (r.saga_order as string | null) ?? null,
    genre: str(r.genre),
    review: (r.review as string | null) ?? null,
  }));
}

export async function requestFollow(myId: string, targetId: string) {
  const { error } = await db.from("follows").insert({ follower_id: myId, following_id: targetId, status: "pending" });
  if (error) throw error;
}

/** Deja de seguir o cancela una solicitud enviada. */
export async function unfollow(myId: string, targetId: string) {
  const { error } = await db.from("follows").delete().eq("follower_id", myId).eq("following_id", targetId);
  if (error) throw error;
}

export async function acceptFollower(myId: string, followerId: string) {
  const { error } = await db.from("follows").update({ status: "accepted" }).eq("follower_id", followerId).eq("following_id", myId);
  if (error) throw error;
}

/** Rechaza una solicitud o quita a alguien de tus seguidores. */
export async function removeFollower(myId: string, followerId: string) {
  const { error } = await db.from("follows").delete().eq("follower_id", followerId).eq("following_id", myId);
  if (error) throw error;
}

/** Tu perfil de lector (@usuario) y tus conexiones. */
export function useMyReader() {
  const { user } = useAuth();
  const [username, setUsername] = useState<string | null | undefined>(undefined);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [available, setAvailable] = useState(true);

  const reload = useCallback(async () => {
    if (!user) return;
    const [{ data: me, error: meError }, { data: conns, error: connError }] = await Promise.all([
      db.from("reader_profiles").select("username").eq("user_id", user.id).maybeSingle(),
      db.rpc("my_connections"),
    ]);
    if (meError || connError) {
      // La SQL de «Lectores» aún no se ha ejecutado en Supabase.
      setAvailable(false);
      setUsername(null);
      return;
    }
    setAvailable(true);
    setUsername((me as Row | null)?.username as string ?? null);
    setConnections(((conns as Row[]) ?? []).map((r) => ({
      ...summary(r),
      direction: r.direction as Connection["direction"],
      status: r.status as Connection["status"],
      createdAt: str(r.created_at),
    })));
  }, [user]);

  useEffect(() => { reload(); }, [reload]);
  // Si en otra parte de la web cambia algo (aceptar, seguir…), se recarga.
  useEffect(() => {
    window.addEventListener("readers-changed", reload);
    return () => window.removeEventListener("readers-changed", reload);
  }, [reload]);

  return { userId: user?.id ?? null, username, connections, available, reload };
}

/** Tu @usuario actual (o null si aún no tienes). */
export async function getMyUsername(userId: string): Promise<string | null> {
  const { data, error } = await db.from("reader_profiles").select("username").eq("user_id", userId).maybeSingle();
  if (error) return null;
  return ((data as Row | null)?.username as string) ?? null;
}

/** ¿Está libre este @usuario? */
export async function isUsernameAvailable(username: string): Promise<boolean | null> {
  const { data, error } = await db.rpc("username_available", { p_username: username });
  return error ? null : data === true;
}

/** Crea o cambia tu @usuario, con tu nombre, foto y frase actuales. */
export async function saveUsername(userId: string, username: string, profile: { displayName: string; avatarUrl: string; motto: string }) {
  const { error } = await db.from("reader_profiles").upsert({
    user_id: userId,
    username,
    display_name: profile.displayName,
    avatar_url: profile.avatarUrl.split("?")[0],
    motto: profile.motto,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    if (error.code === "23505") throw new Error("Ese @usuario ya está cogido. Prueba con otro.");
    throw error;
  }
}

/** Mantiene nombre, foto y frase del perfil de lector al día con tu perfil (datos de la cuenta). */
export function useReaderProfileSync() {
  const { user } = useAuth();
  const meta = (user?.user_metadata ?? {}) as Row;
  const displayName = str(meta.display_name);
  const motto = str(meta.motto);
  const avatarPath = str(meta.avatar_path);
  useEffect(() => {
    if (!user) return;
    const avatar = avatarPath ? supabase.storage.from("avatars").getPublicUrl(avatarPath).data.publicUrl : "";
    db.from("reader_profiles")
      .update({ display_name: displayName, avatar_url: avatar, motto, updated_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .setHeader("x-bt-no-queue", "1") // sin conexión no hace falta guardarlo para luego: se repite en cada visita
      .then(() => undefined, () => undefined);
  }, [user, displayName, motto, avatarPath]);
}

/** Número de solicitudes para seguirte pendientes de responder. */
export function usePendingRequests() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = () => db.from("follows").select("follower_id", { count: "exact", head: true })
      .eq("following_id", user.id).eq("status", "pending")
      .then(({ count: c, error }) => { if (!cancelled && !error) setCount(c ?? 0); });
    load();
    const t = window.setInterval(load, 60_000);
    window.addEventListener("readers-changed", load);
    return () => { cancelled = true; window.clearInterval(t); window.removeEventListener("readers-changed", load); };
  }, [user]);
  return count;
}

export const notifyReadersChanged = () => window.dispatchEvent(new Event("readers-changed"));
