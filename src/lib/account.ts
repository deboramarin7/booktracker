import { supabase } from "@/integrations/supabase/client";

/** Tablas con datos del usuario que entran en la descarga. */
const USER_TABLES = [
  "books",
  "wishlist",
  "book_rereads",
  "active_rereads",
  "collections",
  "reading_goals",
  "monthly_goals",
  "reading_habits",
  "book_of_year_selections",
  "shelf_orders",
  "custom_achievements",
] as const;

/** Descarga un archivo JSON con todos los datos del usuario. */
export async function downloadMyData(userId: string, extra: Record<string, unknown>) {
  const data: Record<string, unknown> = { exportedAt: new Date().toISOString(), ...extra };

  for (const table of USER_TABLES) {
    const { data: rows, error } = await supabase.from(table).select("*").eq("user_id", userId);
    if (error) throw new Error(`No se pudo leer ${table}: ${error.message}`);
    data[table] = rows ?? [];
  }

  // collection_books no tiene user_id: se filtra por las colecciones del usuario.
  const collectionIds = ((data.collections as { id: string }[]) ?? []).map((c) => c.id);
  if (collectionIds.length) {
    const { data: links, error } = await supabase.from("collection_books").select("*").in("collection_id", collectionIds);
    if (error) throw new Error(`No se pudo leer collection_books: ${error.message}`);
    data.collection_books = links ?? [];
  } else {
    data.collection_books = [];
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `mybooktracker-mis-datos-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Elimina la cuenta y todos sus datos. Borra primero la foto de perfil
 * (Storage) y después llama a la función delete_my_account de la base de
 * datos, que borra las filas del usuario y el propio usuario.
 * Devuelve un mensaje de error o null si todo fue bien.
 */
export async function deleteMyAccount(userId: string): Promise<string | null> {
  await supabase.storage.from("avatars").remove([`${userId}/avatar.jpg`]);
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return error.message;
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith("book-tracker") || key.startsWith("booktracker"))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    /* sin almacenamiento local que limpiar */
  }
  return null;
}
