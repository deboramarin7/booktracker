import React, { useState, useEffect, createContext, useContext } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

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
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser((prev) => (sameUser(prev, session?.user ?? null) ? prev : session?.user ?? null));
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser((prev) => (sameUser(prev, session?.user ?? null) ? prev : session?.user ?? null));
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
