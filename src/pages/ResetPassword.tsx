import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { translateAuthError } from "@/lib/authErrors";

/**
 * Página a la que lleva el enlace de «He olvidado mi contraseña».
 * Supabase abre una sesión temporal con el enlace; aquí se elige la contraseña nueva.
 */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "ok" | "expired">("checking");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session && !cancelled) setReady("ok");
    });
    (async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      if (code) await supabase.auth.exchangeCodeForSession(code).catch(() => undefined);
      // El enlace puede traer un error (caducado, ya usado…).
      const hashError = new URLSearchParams(url.hash.slice(1)).get("error_code") || url.searchParams.get("error_code");
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (data.session) setReady("ok");
      else if (hashError) setReady("expired");
      else window.setTimeout(() => { if (!cancelled) setReady((r) => (r === "checking" ? "expired" : r)); }, 2500);
    })();
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) { setError("La contraseña tiene que tener al menos 6 caracteres."); return; }
    if (password !== repeat) { setError("Las dos contraseñas no coinciden."); return; }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) { setError(translateAuthError(error.message)); return; }
    setDone(true);
    window.history.replaceState(null, "", "/auth/restablecer");
    window.setTimeout(() => navigate("/perfil", { replace: true }), 1800);
  };

  const field = "w-full px-4 py-2.5 rounded-xl text-white text-sm outline-none border border-white/10 focus:border-emerald-500/50 transition-colors";

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#020812" }}>
      <div className="fixed inset-0 pointer-events-none">
        <img src="/login.webp" alt="" className="w-full h-full object-cover" style={{ opacity: 0.85 }}
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
      </div>
      <div className="relative z-10 w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <img src="/favicon.svg" alt="" width={32} height={32} />
            <span className="text-white font-bold text-xl">Book Tracker</span>
          </div>
          <p className="text-white/50 text-sm">Tu diario lector</p>
        </div>
        <div className="rounded-3xl border border-white/10 p-6"
          style={{ background: "rgba(5,10,20,0.45)", backdropFilter: "blur(32px)", WebkitBackdropFilter: "blur(32px)" }}>
          <h2 className="text-white font-bold text-lg mb-6 text-center">Nueva contraseña</h2>

          {ready === "checking" && <p className="text-center text-sm text-white/60">Comprobando el enlace…</p>}

          {ready === "expired" && (
            <div className="space-y-4 text-center">
              <p className="text-sm text-white/70">El enlace ha caducado o ya se usó. Pide uno nuevo desde «¿Has olvidado tu contraseña?».</p>
              <button onClick={() => navigate("/auth", { replace: true })} className="w-full py-2.5 rounded-xl font-medium text-sm text-white" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                Volver a iniciar sesión
              </button>
            </div>
          )}

          {ready === "ok" && (done ? (
            <p aria-live="polite" className="text-center text-sm text-emerald-400">¡Listo! Tu contraseña se ha cambiado. Te llevamos a tu perfil…</p>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label htmlFor="new-password" className="text-white/60 text-xs mb-1 block">Contraseña nueva</label>
                <input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required
                  className={field} style={{ background: "rgba(255,255,255,0.06)", colorScheme: "dark" }} placeholder="Mínimo 6 caracteres" />
              </div>
              <div>
                <label htmlFor="repeat-password" className="text-white/60 text-xs mb-1 block">Repítela</label>
                <input id="repeat-password" type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} required
                  className={field} style={{ background: "rgba(255,255,255,0.06)", colorScheme: "dark" }} />
              </div>
              {error && <p role="alert" className="text-red-400 text-xs text-center">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl font-medium text-sm text-white transition-all hover:opacity-90 disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                {loading ? "..." : "Guardar contraseña"}
              </button>
            </form>
          ))}
        </div>
      </div>
    </div>
  );
}
