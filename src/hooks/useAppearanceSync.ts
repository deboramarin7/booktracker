import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";

/** Apariencia que se guarda en la cuenta para verla igual en todos los dispositivos. */
export interface Appearance {
  dark: boolean;
  accent: string;
  bg: string;
  titleStyle: string;
}

/** Guarda la apariencia en los datos del usuario (Supabase Auth). */
export async function saveAppearance(appearance: Appearance) {
  const { error } = await supabase.auth.updateUser({ data: { appearance } });
  if (error) console.warn("No se pudo guardar la apariencia en la cuenta:", error.message);
}

/**
 * Al entrar, aplica la apariencia guardada en la cuenta (si la hay), para que
 * el móvil y el ordenador se vean igual. Se aplica una vez por sesión de usuario.
 */
export function useAppearanceSync() {
  const { user } = useAuth();
  const { setDark, setCustomAccent, setCustomBg, setTitleStyle } = useTheme();
  const appliedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!user || appliedFor.current === user.id) return;
    appliedFor.current = user.id;
    const saved = user.user_metadata?.appearance as Partial<Appearance> | undefined;
    if (!saved) return;
    if (typeof saved.dark === "boolean") setDark(saved.dark);
    if (saved.accent) setCustomAccent(saved.accent);
    if (saved.bg) setCustomBg(saved.bg);
    if (saved.titleStyle) setTitleStyle(saved.titleStyle);
  }, [user, setDark, setCustomAccent, setCustomBg, setTitleStyle]);
}
