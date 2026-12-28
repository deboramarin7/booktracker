import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AtSign } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeUsername, USERNAME_RE } from "@/hooks/useReaders";
import { translateAuthError } from "@/lib/authErrors";

export default function Auth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  // Modo «He olvidado mi contraseña»: solo se pide el email.
  const [forgot, setForgot] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  // null = sin comprobar, true/false = libre/cogido
  const [available, setAvailable] = useState<boolean | null>(null);
  const cleanUsername = normalizeUsername(username);
  const usernameValid = USERNAME_RE.test(cleanUsername);

  // Comprueba si el @usuario está libre mientras se escribe (con una pequeña espera).
  useEffect(() => {
    setAvailable(null);
    if (isLogin || !usernameValid) return;
    let cancelled = false;
    const t = window.setTimeout(async () => {
      const { data, error } = await (supabase as unknown as SupabaseClient).rpc("username_available", { p_username: cleanUsername });
      if (!cancelled && !error) setAvailable(data === true);
    }, 350);
    return () => { cancelled = true; window.clearTimeout(t); };
  }, [cleanUsername, usernameValid, isLogin]);
  const navigate = useNavigate();

  // Handle email confirmation callback
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && (hash.includes('access_token') || hash.includes('type=signup'))) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          window.history.replaceState(null, '', '/');
          navigate('/perfil', { replace: true });
        }
      });
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    if (forgot) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: "https://mybooktracker.net/auth/restablecer",
      });
      if (error) setError(translateAuthError(error.message));
      else setMessage("Si hay una cuenta con ese email, te hemos enviado un enlace para crear una contraseña nueva. Revisa también el spam.");
    } else if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(translateAuthError(error.message));
      else navigate("/perfil");
    } else {
      if (!usernameValid || available === false) {
        setError(available === false ? "Ese @usuario ya está cogido. Prueba con otro." : "Elige un @usuario válido.");
        setLoading(false);
        return;
      }
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: "https://mybooktracker.net/auth/callback",
          data: { username: cleanUsername },
        }
      });
      if (error) setError(translateAuthError(error.message));
      else setMessage("¡Revisa tu email para confirmar tu cuenta!");
    }
    setLoading(false);
  };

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
          style={{ background: "rgba(5,10,20,0.45)", backdropFilter: "blur(32px)", WebkitBackdropFilter: "blur(32px)", boxShadow: "0 8px 64px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)" }}>
          <h2 className="text-white font-bold text-lg mb-6 text-center">
            {forgot ? "Recuperar contraseña" : isLogin ? "Iniciar sesión" : "Crear cuenta"}
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="auth-email" className="text-white/60 text-xs mb-1 block">Email</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl text-white text-sm outline-none border border-white/10 focus:border-emerald-500/50 transition-colors"
                style={{ background: "rgba(255,255,255,0.06)", colorScheme: "dark" }}
                placeholder="tu@email.com"
              />
            </div>

            {forgot && <p className="-mt-2 text-center text-xs text-white/55">Escribe tu email y te mandamos un enlace para crear una contraseña nueva.</p>}

            {!isLogin && !forgot && (
              <div>
                <label htmlFor="auth-username" className="text-white/60 text-xs mb-1 block">Nombre de usuario</label>
                <div className="flex items-center gap-1.5 w-full px-4 py-2.5 rounded-xl border border-white/10 focus-within:border-emerald-500/50 transition-colors"
                  style={{ background: "rgba(255,255,255,0.06)" }}>
                  <AtSign className="h-4 w-4 text-white/40" />
                  <input
                    id="auth-username"
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={21}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="min-w-0 flex-1 bg-transparent text-white text-sm outline-none"
                    style={{ colorScheme: "dark" }}
                    placeholder="tu.usuario"
                  />
                </div>
                <p className="mt-1 text-[11px] text-white/45" aria-live="polite">
                  {!username
                    ? "Así te encontrarán otros lectores."
                    : !usernameValid
                    ? "De 3 a 20: minúsculas sin tildes, números, punto o guion bajo."
                    : available === null
                    ? "Comprobando…"
                    : available
                    ? <span className="text-emerald-400">@{cleanUsername} está libre</span>
                    : <span className="text-red-400">@{cleanUsername} ya está cogido</span>}
                </p>
              </div>
            )}

            {!forgot && <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="auth-password" className="text-white/60 text-xs block">Contraseña</label>
                {isLogin && (
                  <button type="button" onClick={() => { setForgot(true); setError(null); setMessage(null); }} className="text-[11px] text-emerald-400 hover:text-emerald-300">
                    ¿Has olvidado tu contraseña?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl text-white text-sm outline-none border border-white/10 focus:border-emerald-500/50 transition-colors"
                style={{ background: "rgba(255,255,255,0.06)", colorScheme: "dark" }}
                placeholder="Mínimo 6 caracteres"
              />
            </div>}

            {error && <p role="alert" className="text-red-400 text-xs text-center">{error}</p>}
            {message && <p aria-live="polite" className="text-emerald-400 text-xs text-center">{message}</p>}

            <button
              type="submit"
              disabled={loading || (!isLogin && (!usernameValid || available === false))}
              className="w-full py-2.5 rounded-xl font-medium text-sm text-white transition-all hover:opacity-90 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
            >
              {loading ? "..." : forgot ? "Enviarme el enlace" : isLogin ? "Entrar" : "Registrarme"}
            </button>
          </form>

          <p className="text-center text-white/40 text-xs mt-4">
            {forgot ? (
              <button onClick={() => { setForgot(false); setError(null); setMessage(null); }} className="text-emerald-400 hover:text-emerald-300 transition-colors">
                Volver a iniciar sesión
              </button>
            ) : <>
            {isLogin ? "¿No tienes cuenta?" : "¿Ya tienes cuenta?"}{" "}
            <button onClick={() => { setIsLogin(!isLogin); setError(null); setMessage(null); }}
              className="text-emerald-400 hover:text-emerald-300 transition-colors">
              {isLogin ? "Regístrate" : "Inicia sesión"}
            </button>
            </>}
          </p>
        </div>
      </div>
    </div>
  );
}
