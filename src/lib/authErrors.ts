/** Traduce los mensajes de error de Supabase Auth, que llegan en inglés. */
const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, "El email o la contraseña no son correctos."],
  [/email not confirmed/i, "Aún no has confirmado tu email. Revisa tu bandeja de entrada (y el spam)."],
  [/user already registered|already been registered/i, "Ya hay una cuenta con ese email. Prueba a iniciar sesión."],
  [/password should be at least (\d+)/i, "La contraseña tiene que tener al menos $1 caracteres."],
  [/new password should be different/i, "La nueva contraseña tiene que ser distinta de la anterior."],
  [/weak password|password is too weak/i, "Esa contraseña es demasiado fácil. Prueba con una más larga o con números y símbolos."],
  [/unable to validate email|invalid email|email address .* is invalid/i, "Ese email no parece válido."],
  [/for security purposes, you can only request this after (\d+) seconds?/i, "Por seguridad, espera $1 segundos antes de volver a intentarlo."],
  [/rate limit|too many requests/i, "Demasiados intentos seguidos. Espera unos minutos y vuelve a probar."],
  [/signups? not allowed|signup is disabled/i, "Ahora mismo no se pueden crear cuentas nuevas."],
  [/auth session missing|jwt expired|token has expired|otp_expired|link is invalid or has expired/i, "El enlace ha caducado o ya se usó. Pide uno nuevo."],
  [/failed to fetch|network/i, "No hay conexión. Comprueba tu internet y vuelve a intentarlo."],
];

export function translateAuthError(message?: string | null): string {
  if (!message) return "Algo ha ido mal. Inténtalo de nuevo.";
  for (const [re, es] of MESSAGES) {
    const m = message.match(re);
    if (m) return es.replace("$1", m[1] ?? "");
  }
  return "Algo ha ido mal. Inténtalo de nuevo.";
}
