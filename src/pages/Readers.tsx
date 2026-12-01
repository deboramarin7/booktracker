import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AtSign, Check, Search, UserRound, Users, X } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { ReaderAvatar } from "@/components/ReaderAvatar";
import { FollowButton } from "@/components/FollowButton";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  acceptFollower, normalizeUsername, notifyReadersChanged, removeFollower, saveUsername, searchReaders,
  useMyReader, USERNAME_RE, type Connection, type ReaderSearchResult,
} from "@/hooks/useReaders";

export default function Readers() {
  const { userId, username, connections, available, reload } = useMyReader();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [tab, setTab] = useState<"following" | "followers">("following");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ReaderSearchResult[] | null>(null);

  // Búsqueda con una pequeña espera para no lanzar una consulta por cada letra.
  useEffect(() => {
    const q = query.trim();
    if (q.replace(/^@/, "").length < 2) { setResults(null); return; }
    const t = window.setTimeout(() => {
      searchReaders(q).then(setResults).catch(() => setResults([]));
    }, 300);
    return () => window.clearTimeout(t);
  }, [query]);

  const requests = connections.filter((c) => c.direction === "follower" && c.status === "pending");
  const followers = connections.filter((c) => c.direction === "follower" && c.status === "accepted");
  const following = connections.filter((c) => c.direction === "following");

  const run = async (action: () => Promise<void>, ok?: string) => {
    try {
      await action();
      if (ok) toast({ title: ok });
      notifyReadersChanged();
      reload();
    } catch (e) {
      toast({ title: "No se pudo completar", description: e instanceof Error ? e.message : "Inténtalo de nuevo.", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        hue={95}
        icon={Users}
        eyebrow="Lecturas compartidas"
        title="Lectores"
        description="Sigue a otras personas para ver los libros que han terminado y sus reseñas. Solo ven tus lecturas quienes tú aceptas."
      >
        {!available ? (
          <p className="rounded-2xl border border-dashed border-border/60 px-4 py-3 text-sm text-muted-foreground">
            Esta parte aún se está preparando. Vuelve a intentarlo en un rato.
          </p>
        ) : username === undefined ? null : !username ? (
          <UsernameForm userId={userId!} profile={profile} onSaved={reload} />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Link to={`/lectores/${username}`} className="inline-flex items-center gap-2 rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-sm transition-colors hover:border-primary/50">
                <ReaderAvatar src={profile.avatarUrl} name={profile.displayName || username} className="h-6 w-6 text-xs" />
                <span className="font-semibold">@{username}</span>
                <span className="text-xs text-muted-foreground">· ver mi perfil</span>
              </Link>
              <UsernameForm userId={userId!} profile={profile} current={username} onSaved={reload} compact />
            </div>
            <label className="flex h-12 max-w-2xl items-center gap-3 rounded-2xl border border-border/50 bg-background/60 px-4 transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20">
              <Search className="h-5 w-5 text-muted-foreground" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Busca por @usuario o nombre" aria-label="Buscar lectores"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              {query && <button type="button" onClick={() => setQuery("")} className="text-xs font-medium text-primary hover:underline">Limpiar</button>}
            </label>
          </div>
        )}
      </PageHeader>

      {available && username && (
        <>
          {results && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-semibold">Resultados</h2>
              {results.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border/60 px-4 py-6 text-center text-sm text-muted-foreground">No hay nadie con ese nombre o @usuario.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {results.map((r) => (
                    <ReaderRow key={r.userId} reader={r}>
                      <FollowButton myId={userId!} targetId={r.userId} name={r.displayName || `@${r.username}`} status={r.followStatus}
                        onChange={(s) => { setResults((prev) => prev?.map((x) => x.userId === r.userId ? { ...x, followStatus: s } : x) ?? null); reload(); }} />
                    </ReaderRow>
                  ))}
                </div>
              )}
            </section>
          )}

          {requests.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
                Solicitudes <span className="rounded-full bg-primary px-2 py-0.5 font-sans text-xs font-bold text-primary-foreground">{requests.length}</span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {requests.map((c) => (
                  <ReaderRow key={c.userId} reader={c} note="Quiere seguirte">
                    <div className="flex shrink-0 gap-1.5">
                      <button type="button" onClick={() => run(() => acceptFollower(userId!, c.userId), `Ahora ${c.displayName || "@" + c.username} ve tus lecturas`)}
                        className="inline-flex h-9 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                        <Check className="h-3.5 w-3.5" />Aceptar
                      </button>
                      <button type="button" onClick={() => run(() => removeFollower(userId!, c.userId))} aria-label={`Rechazar a ${c.username}`} title="Rechazar"
                        className="grid h-9 w-9 place-items-center rounded-xl border border-border/60 text-muted-foreground hover:border-destructive/40 hover:text-destructive">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </ReaderRow>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <div className="flex w-fit rounded-xl border border-border/50 bg-card p-1" role="tablist">
              {([["following", `Sigues · ${following.length}`], ["followers", `Te siguen · ${followers.length}`]] as const).map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                  className={cn("h-9 rounded-lg px-4 text-sm font-medium", tab === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {label}
                </button>
              ))}
            </div>
            {tab === "following" ? (
              following.length === 0 ? (
                <Empty text="Aún no sigues a nadie. Busca a tus amigas por su @usuario." />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {following.map((c) => (
                    <ReaderRow key={c.userId} reader={c} note={c.status === "pending" ? "Esperando que acepte" : undefined}>
                      <FollowButton myId={userId!} targetId={c.userId} name={c.displayName || `@${c.username}`} status={c.status} onChange={() => reload()} />
                    </ReaderRow>
                  ))}
                </div>
              )
            ) : followers.length === 0 ? (
              <Empty text="Todavía no te sigue nadie. Comparte tu @usuario para que te encuentren." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {followers.map((c) => <FollowerRow key={c.userId} c={c} onRemove={() => run(() => removeFollower(userId!, c.userId))} />)}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function FollowerRow({ c, onRemove }: { c: Connection; onRemove: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <ReaderRow reader={c}>
      <button type="button"
        onClick={() => { if (confirming) onRemove(); else { setConfirming(true); window.setTimeout(() => setConfirming(false), 3000); } }}
        className={cn("h-9 shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors",
          confirming ? "border-destructive/40 bg-destructive/10 text-destructive" : "border-border/60 text-muted-foreground hover:text-foreground")}>
        {confirming ? "¿Quitar?" : "Quitar"}
      </button>
    </ReaderRow>
  );
}

function ReaderRow({ reader, note, children }: { reader: { username: string; displayName: string; avatarUrl: string }; note?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border/40 bg-card p-3">
      <Link to={`/lectores/${reader.username}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl hover:opacity-90">
        <ReaderAvatar src={reader.avatarUrl} name={reader.displayName || reader.username} className="h-11 w-11 text-base" />
        <span className="min-w-0">
          <span className="block truncate font-display text-base font-semibold">{reader.displayName || `@${reader.username}`}</span>
          <span className="block truncate text-xs text-muted-foreground">@{reader.username}{note && ` · ${note}`}</span>
        </span>
      </Link>
      {children}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 px-6 py-10 text-center">
      <UserRound className="mx-auto h-8 w-8 text-muted-foreground/50" />
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function UsernameForm({ userId, profile, current, onSaved, compact }: {
  userId: string;
  profile: { displayName: string; avatarUrl: string; motto: string };
  current?: string;
  onSaved: () => void;
  compact?: boolean;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(!compact);
  const { user } = useAuth();
  const [value, setValue] = useState(current ?? (typeof user?.user_metadata?.username === "string" ? user.user_metadata.username : ""));
  const [saving, setSaving] = useState(false);
  const clean = normalizeUsername(value);
  const valid = USERNAME_RE.test(clean);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    try {
      await saveUsername(userId, clean, profile);
      toast({ title: current ? "@usuario cambiado" : "¡Listo!", description: `Ahora eres @${clean}.` });
      if (compact) setOpen(false);
      onSaved();
    } catch (err) {
      toast({ title: "No se pudo guardar", description: err instanceof Error ? err.message : "Inténtalo de nuevo.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (compact && !open) {
    return <button type="button" onClick={() => setOpen(true)} className="text-xs font-medium text-primary hover:underline">Cambiar @usuario</button>;
  }

  return (
    <form onSubmit={save} className={cn("space-y-2", !compact && "max-w-xl rounded-2xl border border-primary/25 bg-primary/5 p-4")}>
      {!compact && (
        <div>
          <p className="font-display text-lg font-semibold">Elige tu @usuario</p>
          <p className="text-sm text-muted-foreground">Es como te encontrarán. Saldrán también tu nombre, tu foto y tu frase del perfil. Tus libros solo los verá quien tú aceptes.</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-border/60 bg-background/60 px-3 focus-within:border-primary/60">
          <AtSign className="h-4 w-4 text-muted-foreground" />
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="tu.usuario" aria-label="@usuario" autoFocus={compact}
            maxLength={21} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        </label>
        <button type="submit" disabled={!valid || saving || clean === current}
          className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40">
          {saving ? "Guardando..." : current ? "Guardar" : "Crear mi perfil"}
        </button>
        {compact && <button type="button" onClick={() => { setOpen(false); setValue(current ?? ""); }} className="text-xs text-muted-foreground hover:text-foreground">Cancelar</button>}
      </div>
      {value && !valid && <p className="text-xs text-muted-foreground">De 3 a 20 caracteres: letras minúsculas sin tildes, números, punto o guion bajo.</p>}
    </form>
  );
}
