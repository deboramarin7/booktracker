import React, { useState, useEffect, createContext, useContext } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import { clearOfflineData } from "@/lib/offline";

/** Sin conexión, Supabase no puede renovar la sesión y la da por vacía, pero la deja guardada.
 *  En ese caso se usa la guardada para seguir viendo tus datos; al volver internet se renueva sola. */
function storedSession(): Session | null {
  try {
    const key = Object.keys(localStorage).find((k) => /^sb-.*-auth-token$/.test(k));
    const s = key ? JSON.parse(localStorage.getItem(key) || "null") : null;
    return s?.user && s?.refresh_token ? (s as Session) : null;
  } catch { return null; }
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  signOut: async () => {},
});

/** Supabase entrega un objeto «user» nuevo en cada aviso (al cargar, al renovar la sesión…).
 *  Si es la misma persona con los mismos datos, se conserva el anterior para no recargar todo varias veces. */
const sameUser = (a: User | null, b: User | null) =>
  a === b || (!!a && !!b && a.id === b.id && a.updated_at === b.updated_at && a.email === b.email
    && JSON.stringify(a.user_metadata) === JSON.stringify(b.user_metadata));

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apply = (session: Session | null, signedOut = false) => {
      const s = session ?? (signedOut ? null : storedSession());
      setSession(s);
      setUser((prev) => (sameUser(prev, s?.user ?? null) ? prev : s?.user ?? null));
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { apply(null); return; }
      setSession(session);
      setUser((prev) => (sameUser(prev, session?.user ?? null) ? prev : session?.user ?? null));
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") clearOfflineData();
      apply(session, event === "SIGNED_OUT");
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    clearOfflineData();
    // Por si no había conexión y Supabase no pudo avisar: se borra la sesión guardada igualmente.
    try { Object.keys(localStorage).filter((k) => /^sb-.*-auth-token$/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch { /* nada */ }
    setSession(null); setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
