import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/** Preferencias de lectura que se usan como valores por defecto en la web. */
export interface ReadingPreferences {
  /** Formato al añadir un libro: "Físico", "Digital" o "Audiolibro". */
  defaultFormat: string;
  /** Vista de la Biblioteca al entrar. */
  defaultView: "covers" | "grid" | "spine";
  /** Objetivo de libros que se pone solo al empezar un año nuevo (0 = ninguno). */
  defaultGoal: number;
}

export const DEFAULT_PREFERENCES: ReadingPreferences = {
  defaultFormat: "Físico",
  defaultView: "covers",
  defaultGoal: 0,
};

export interface ProfileData {
  displayName: string;
  birthday: string;
  avatarUrl: string;
  /** Frase o lema lector. */
  motto: string;
  favoriteGenres: string[];
  preferences: ReadingPreferences;
}

/** Lee el perfil desde los datos del usuario de Supabase Auth. */
export function readProfileMeta(meta: Record<string, unknown> | undefined) {
  const m = meta || {};
  const prefs = (m.preferences as Partial<ReadingPreferences>) || {};
  return {
    motto: typeof m.motto === "string" ? m.motto : "",
    favoriteGenres: Array.isArray(m.favorite_genres) ? (m.favorite_genres as string[]) : [],
    preferences: { ...DEFAULT_PREFERENCES, ...prefs },
  };
}

/** Perfil completo a partir de los datos de la cuenta (sin esperar a nada). */
function buildProfile(meta: Record<string, unknown> | undefined): ProfileData {
  const m = (meta || {}) as Record<string, string | undefined>;
  let avatarUrl = "";
  if (m.avatar_path) {
    const { data } = supabase.storage.from("avatars").getPublicUrl(m.avatar_path);
    avatarUrl = data?.publicUrl ? data.publicUrl + "?t=" + (m.avatar_updated || "0") : "";
  }
  return {
    displayName: m.display_name || "",
    birthday: m.birthday || "",
    avatarUrl,
    ...readProfileMeta(meta),
  };
}

export function useProfile() {
  const { user } = useAuth();
  // Se rellena ya desde el primer momento: si empezara vacío, una ventana que
  // se abre de golpe (el perfil) podría guardar el nombre o la foto en blanco.
  const [profile, setProfile] = useState<ProfileData>(() => buildProfile(user?.user_metadata));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfile(buildProfile(user.user_metadata));
  }, [user]);

  const uploadAvatar = useCallback(async (base64Data: string): Promise<string | null> => {
    if (!user) return null;

    try {
      // Convert base64 to blob
      const res = await fetch(base64Data);
      const blob = await res.blob();

      const filePath = `${user.id}/avatar.jpg`;

      // Upload to Supabase Storage (upsert to overwrite)
      const { error } = await supabase.storage
        .from("avatars")
        .upload(filePath, blob, {
          cacheControl: "3600",
          upsert: true,
          contentType: "image/jpeg",
        });

      if (error) {
        console.error("Error uploading avatar:", error);
        return null;
      }

      return filePath;
    } catch (err) {
      console.error("Error uploading avatar:", err);
      return null;
    }
  }, [user]);

  const deleteAvatar = useCallback(async () => {
    if (!user) return;
    const filePath = `${user.id}/avatar.jpg`;
    await supabase.storage.from("avatars").remove([filePath]);
  }, [user]);

  const saveProfile = useCallback(async (data: Partial<ProfileData>) => {
    if (!user) return;
    setSaving(true);

    try {
      const updateData: Record<string, unknown> = {};

      if (data.displayName !== undefined) updateData.display_name = data.displayName;
      if (data.birthday !== undefined) updateData.birthday = data.birthday;
      if (data.motto !== undefined) updateData.motto = data.motto;
      if (data.favoriteGenres !== undefined) updateData.favorite_genres = data.favoriteGenres;
      if (data.preferences !== undefined) updateData.preferences = data.preferences;

      // Handle avatar upload/delete
      if (data.avatarUrl !== undefined) {
        if (data.avatarUrl) {
          // Upload new avatar
          const path = await uploadAvatar(data.avatarUrl);
          if (path) {
            updateData.avatar_path = path;
            updateData.avatar_updated = String(Date.now());
          }
        } else {
          // Remove avatar
          await deleteAvatar();
          updateData.avatar_path = "";
          updateData.avatar_updated = "";
        }
      }

      // Save metadata to Supabase Auth
      await supabase.auth.updateUser({ data: updateData });

      // Update local state
      let newAvatarUrl = profile.avatarUrl;
      if (data.avatarUrl !== undefined) {
        if (data.avatarUrl && updateData.avatar_path) {
          const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(String(updateData.avatar_path));
          newAvatarUrl = urlData?.publicUrl ? urlData.publicUrl + "?t=" + updateData.avatar_updated : "";
        } else {
          newAvatarUrl = "";
        }
      }

      setProfile((prev) => ({
        ...prev,
        displayName: data.displayName !== undefined ? data.displayName : prev.displayName,
        birthday: data.birthday !== undefined ? data.birthday : prev.birthday,
        motto: data.motto !== undefined ? data.motto : prev.motto,
        favoriteGenres: data.favoriteGenres !== undefined ? data.favoriteGenres : prev.favoriteGenres,
        preferences: data.preferences !== undefined ? data.preferences : prev.preferences,
        avatarUrl: newAvatarUrl,
      }));

      // Clean up old localStorage avatar if it exists
      localStorage.removeItem("booktracker-avatar-" + user.id);

    } catch (err) {
      console.error("Error saving profile:", err);
    } finally {
      setSaving(false);
    }
  }, [user, uploadAvatar, deleteAvatar, profile.avatarUrl]);

  return { profile, saveProfile, saving };
}
