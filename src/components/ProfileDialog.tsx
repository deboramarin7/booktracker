import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlignJustify, BookHeart, Upload, BookOpen, Calendar, Camera, Check, Download, Image as ImageIcon, KeyRound, LayoutGrid, Moon, PaintBucket, Quote, Sun, Target, Trash2, Type, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProfile, DEFAULT_PREFERENCES, type ReadingPreferences } from "@/hooks/useProfile";
import { FORMATS, GENRES } from "@/lib/constants";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { saveAppearance, type Appearance } from "@/hooks/useAppearanceSync";
import { downloadMyData, deleteMyAccount } from "@/lib/account";
import { useChristmasDecor } from "@/components/ChristmasDecor";
import { SEASON_LABELS, useSeasonalBackground } from "@/components/SeasonalBackground";
import { Switch } from "@/components/ui/switch";
import { useBooksContext } from "@/components/BooksContext";
import { useWishlist } from "@/hooks/useWishlist";
import { ImportBooksDialog } from "@/components/ImportExportBooks";
import { getMyUsername, isUsernameAvailable, normalizeUsername, saveUsername, USERNAME_RE } from "@/hooks/useReaders";

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ACCENT_COLORS = [
  "#8B5CF6", "#EC4899", "#EF4444", "#F97316", "#EAB308",
  "#22C55E", "#14B8A6", "#3B82F6", "#6366F1", "#A855F7",
];

const BG_COLORS = [
  "#1a1025", "#0f172a", "#18181b", "#1c1917", "#0c0a09",
  "#faf5ff", "#f0f9ff", "#fafafa", "#fef3c7", "#f5f5f4",
];

const TITLE_STYLES: [string, string][] = [["editorial", "Editorial"], ["fantasy", "Fantasía"], ["soft", "Suave"]];

/** Las fotos se recortan y reducen a 200×200 en el navegador, así que se acepta casi cualquier foto. */
const MAX_PHOTO_MB = 15;

const sectionClass = "rounded-2xl border border-border/40 bg-muted/[0.16] p-4";
const labelClass = "mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground";
const inputClass = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50";

export function ProfileDialog({ open, onOpenChange }: ProfileDialogProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { profile, saveProfile, saving } = useProfile();
  const { dark, setDark, customAccent, setCustomAccent, customBg, setCustomBg, titleStyle, setTitleStyle } = useTheme();

  const [name, setName] = useState("");
  const [birthday, setBirthday] = useState("");
  const [avatarPreview, setAvatarPreview] = useState("");
  const [motto, setMotto] = useState("");
  const xmas = useChristmasDecor();
  const seasonBg = useSeasonalBackground();
  // @usuario de Lectores: undefined = cargando, null = aún no tiene
  const [currentUsername, setCurrentUsername] = useState<string | null | undefined>(undefined);
  const [usernameInput, setUsernameInput] = useState("");
  const [usernameFree, setUsernameFree] = useState<boolean | null>(null);
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([]);
  const [preferences, setPreferences] = useState<ReadingPreferences>(DEFAULT_PREFERENCES);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const accentInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  // Apariencia al abrir: si se cancela, se vuelve a ella.
  const initialAppearance = useRef<Appearance | null>(null);
  const savedRef = useRef(false);

  // Cuenta
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { books, addBooksInBatch, addWishItem } = useBooksContext();
  const { items: wishItems } = useWishlist();
  const [deleteText, setDeleteText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (open) {
      setName(profile.displayName);
      setBirthday(profile.birthday);
      setAvatarPreview(profile.avatarUrl);
      setMotto(profile.motto);
      setFavoriteGenres(profile.favoriteGenres);
      setPreferences(profile.preferences);
      initialAppearance.current = { dark, accent: customAccent, bg: customBg, titleStyle };
      savedRef.current = false;
      setNewPassword(""); setConfirmPassword(""); setDeleteText("");
      setCurrentUsername(undefined); setUsernameInput("");
      if (user) getMyUsername(user.id).then((u) => { setCurrentUsername(u); setUsernameInput(u ?? ""); });
    }
    // Sólo al abrir: no se debe volver a capturar mientras se prueban colores.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const restoreAppearance = () => {
    const a = initialAppearance.current;
    if (!a) return;
    setDark(a.dark); setCustomAccent(a.accent); setCustomBg(a.bg); setTitleStyle(a.titleStyle);
  };

  const handleOpenChange = (next: boolean) => {
    // Cerrar sin guardar (Cancelar, X, Esc o clic fuera) deshace los cambios de apariencia.
    if (!next && !savedRef.current) restoreAppearance();
    onOpenChange(next);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      toast({ title: "Foto demasiado grande", description: `Elige una imagen de menos de ${MAX_PHOTO_MB} MB.`, variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d")!;
        const minDim = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - minDim) / 2, (img.height - minDim) / 2, minDim, minDim, 0, 0, size, size);
        setAvatarPreview(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => toast({ title: "No se pudo leer la imagen", description: "Prueba con una foto JPG, PNG o WebP.", variant: "destructive" });
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const cleanUsername = normalizeUsername(usernameInput);
  const usernameChanged = cleanUsername !== (currentUsername ?? "") && cleanUsername !== "";
  const usernameValid = USERNAME_RE.test(cleanUsername);

  // Comprueba si el nuevo @usuario está libre mientras se escribe.
  useEffect(() => {
    setUsernameFree(null);
    if (!usernameChanged || !usernameValid) return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      isUsernameAvailable(cleanUsername).then((free) => { if (!cancelled) setUsernameFree(free); });
    }, 350);
    return () => { cancelled = true; window.clearTimeout(t); };
  }, [cleanUsername, usernameChanged, usernameValid]);

  const handleSave = async () => {
    if (usernameChanged) {
      if (!usernameValid || usernameFree === false) {
        toast({ title: "Revisa tu @usuario", description: usernameFree === false ? "Ese @usuario ya está cogido." : "De 3 a 20: minúsculas sin tildes, números, punto o guion bajo.", variant: "destructive" });
        return;
      }
      try {
        await saveUsername(user!.id, cleanUsername, { displayName: name.trim(), avatarUrl: profile.avatarUrl, motto: motto.trim() });
        setCurrentUsername(cleanUsername);
      } catch (e) {
        toast({ title: "No se pudo cambiar el @usuario", description: e instanceof Error ? e.message : "Inténtalo de nuevo.", variant: "destructive" });
        return;
      }
    }
    // La foto sólo se sube si es nueva (las ya guardadas son una URL, no datos).
    const avatarChanged = avatarPreview !== profile.avatarUrl;
    await saveProfile({
      displayName: name.trim(),
      birthday,
      motto: motto.trim(),
      favoriteGenres,
      preferences,
      ...(avatarChanged ? { avatarUrl: avatarPreview } : {}),
    });
    await saveAppearance({ dark, accent: customAccent, bg: customBg, titleStyle });
    savedRef.current = true;
    onOpenChange(false);
    toast({ title: "Perfil guardado", description: "Tus cambios se verán en todos tus dispositivos." });
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
      toast({ title: "Contraseña demasiado corta", description: "Usa al menos 6 caracteres.", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Las contraseñas no coinciden", variant: "destructive" });
      return;
    }
    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setChangingPassword(false);
    if (error) {
      toast({ title: "No se pudo cambiar la contraseña", description: error.message, variant: "destructive" });
      return;
    }
    setNewPassword(""); setConfirmPassword("");
    toast({ title: "Contraseña cambiada", description: "La próxima vez entra con la nueva." });
  };

  const handleExport = async () => {
    if (!user) return;
    setExporting(true);
    try {
      await downloadMyData(user.id, { profile: { ...profile, email: user.email } });
      toast({ title: "Datos descargados", description: "Tienes un archivo con todo lo que guardas en Book Tracker." });
    } catch (err) {
      toast({ title: "No se pudieron descargar los datos", description: err instanceof Error ? err.message : "Inténtalo de nuevo.", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user || deleteText !== "ELIMINAR") return;
    setDeleting(true);
    const error = await deleteMyAccount(user.id);
    if (error) {
      setDeleting(false);
      toast({ title: "No se pudo eliminar la cuenta", description: error, variant: "destructive" });
      return;
    }
    savedRef.current = true;
    onOpenChange(false);
    await signOut();
    navigate("/auth", { replace: true });
  };

  const initials = name
    ? name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.charAt(0).toUpperCase() || "?";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100%-2rem)] max-w-lg flex-col gap-0 overflow-hidden rounded-3xl border-border/60 bg-card p-0">
        {/* Cabecera */}
        <div className="border-b border-border/45 bg-gradient-to-br from-primary/[0.16] via-card to-card p-6 pr-12">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">Tu rincón lector</p>
          <DialogTitle className="font-display text-2xl font-semibold">Personaliza tu perfil</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted-foreground">Haz que la biblioteca se sienta un poco más tuya.</DialogDescription>
        </div>

        <Tabs defaultValue="perfil" className="flex min-h-0 flex-1 flex-col">
          <TabsList className="mx-5 mt-4 grid grid-cols-4 rounded-xl border border-border/40 bg-background/40 p-1 sm:mx-6">
            <TabsTrigger value="perfil" className="rounded-lg px-1 text-xs sm:px-3 sm:text-sm">Perfil</TabsTrigger>
            <TabsTrigger value="lectura" className="rounded-lg px-1 text-xs sm:px-3 sm:text-sm">Lectura</TabsTrigger>
            <TabsTrigger value="apariencia" className="rounded-lg px-1 text-xs sm:px-3 sm:text-sm">Apariencia</TabsTrigger>
            <TabsTrigger value="cuenta" className="rounded-lg px-1 text-xs sm:px-3 sm:text-sm">Cuenta</TabsTrigger>
          </TabsList>

          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            {/* ── PERFIL ── */}
            <TabsContent value="perfil" className="mt-0 space-y-4">
              <section className={sectionClass}>
                <div className="flex items-center gap-4">
                  <div className="group relative flex-shrink-0">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Tu foto de perfil" className="h-20 w-20 rounded-full border-2 border-primary/40 object-cover shadow-lg" />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary/40 bg-primary/15 shadow-lg">
                        <span className="font-display text-2xl font-bold text-primary">{initials}</span>
                      </div>
                    )}
                    <button type="button" onClick={() => fileInputRef.current?.click()} aria-label="Cambiar foto de perfil"
                      className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100">
                      <Camera className="h-4 w-4 text-white" />
                    </button>
                    {avatarPreview && (
                      <button type="button" onClick={() => { setAvatarPreview(""); if (fileInputRef.current) fileInputRef.current.value = ""; }} aria-label="Quitar foto de perfil"
                        className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground hover:opacity-90">
                        <X className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic" onChange={handleFileChange} className="hidden" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <label htmlFor="profile-name" className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Nombre lector</label>
                    <input id="profile-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" className={inputClass} />
                    {currentUsername !== undefined && (
                      <div className="space-y-1 pt-1">
                        <label htmlFor="profile-username" className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Nombre de usuario</label>
                        <div className={`flex items-center gap-1 ${inputClass}`}>
                          <span className="text-muted-foreground">@</span>
                          <input id="profile-username" value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)} maxLength={21}
                            autoCapitalize="none" spellCheck={false} placeholder="tu.usuario" className="min-w-0 flex-1 bg-transparent outline-none" />
                        </div>
                        {usernameChanged && (
                          <p className="px-1 text-[11px]" aria-live="polite">
                            {!usernameValid ? <span className="text-muted-foreground">De 3 a 20: minúsculas sin tildes, números, punto o guion bajo.</span>
                              : usernameFree === null ? <span className="text-muted-foreground">Comprobando…</span>
                              : usernameFree ? <span className="text-primary">@{cleanUsername} está libre</span>
                              : <span className="text-destructive">@{cleanUsername} ya está cogido</span>}
                          </p>
                        )}
                      </div>
                    )}
                    <p className="truncate px-1 text-[11px] text-muted-foreground">{user?.email}</p>
                  </div>
                </div>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="mt-3 text-xs font-medium text-primary hover:text-primary/80">Cambiar foto de perfil</button>
              </section>

              <section className={sectionClass}>
                <label htmlFor="profile-birthday" className={labelClass}><Calendar className="h-3.5 w-3.5 text-primary" /> Fecha de nacimiento</label>
                <input id="profile-birthday" type="date" min="1900-01-01" value={birthday} onChange={(e) => setBirthday(e.target.value)} className={inputClass} />
                <p className="mt-2 text-xs text-muted-foreground">El día de tu cumpleaños, Book Tracker te felicitará. 🎂</p>
              </section>

              <section className={sectionClass}>
                <label htmlFor="profile-motto" className={labelClass}><Quote className="h-3.5 w-3.5 text-primary" /> Tu lema lector</label>
                <input id="profile-motto" type="text" maxLength={120} value={motto} onChange={(e) => setMotto(e.target.value)}
                  placeholder="Ej.: Un capítulo más y me duermo" className={inputClass} />
                <p className="mt-2 text-xs text-muted-foreground">Aparece debajo de tu nombre en el menú.</p>
              </section>

              <section className={sectionClass}>
                <p className={labelClass}><BookHeart className="h-3.5 w-3.5 text-primary" /> Tus géneros favoritos</p>
                <div className="flex flex-wrap gap-1.5">
                  {GENRES.map((g) => {
                    const on = favoriteGenres.includes(g);
                    return (
                      <button key={g} type="button" aria-pressed={on}
                        onClick={() => setFavoriteGenres((prev) => (on ? prev.filter((x) => x !== g) : [...prev, g]))}
                        className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${on ? "border-primary bg-primary/15 text-primary" : "border-border/50 text-muted-foreground hover:text-foreground"}`}>
                        {g}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Saldrán los primeros al elegir el género de un libro nuevo.</p>
              </section>
            </TabsContent>

            {/* ── LECTURA ── */}
            <TabsContent value="lectura" className="mt-0 space-y-4">
              <section className={`${sectionClass} space-y-2`}>
                <p className={labelClass}><BookOpen className="h-3.5 w-3.5 text-primary" /> Formato al añadir un libro</p>
                <div className="grid grid-cols-3 gap-2">
                  {FORMATS.map((f) => (
                    <button key={f} type="button" aria-pressed={preferences.defaultFormat === f}
                      onClick={() => setPreferences((p) => ({ ...p, defaultFormat: f }))}
                      className={`rounded-xl border px-2 py-2 text-xs transition-colors ${preferences.defaultFormat === f ? "border-primary bg-primary/10 text-primary" : "border-transparent bg-background/50 text-muted-foreground hover:text-foreground"}`}>
                      {f}
                    </button>
                  ))}
                </div>
              </section>

              <section className={`${sectionClass} space-y-2`}>
                <p className={labelClass}><LayoutGrid className="h-3.5 w-3.5 text-primary" /> Vista de tus libros</p>
                <div className="grid grid-cols-3 gap-2">
                  {([["covers", "Portadas", ImageIcon], ["grid", "Detallada", LayoutGrid], ["spine", "Lomos", AlignJustify]] as const).map(([id, label, Icon]) => (
                    <button key={id} type="button" aria-pressed={preferences.defaultView === id}
                      onClick={() => setPreferences((p) => ({ ...p, defaultView: id }))}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs transition-colors ${preferences.defaultView === id ? "border-primary bg-primary/10 text-primary" : "border-transparent bg-background/50 text-muted-foreground hover:text-foreground"}`}>
                      <Icon className="h-3.5 w-3.5" /> {label}
                    </button>
                  ))}
                </div>
              </section>

              <section className={sectionClass}>
                <label htmlFor="pref-goal" className={labelClass}><Target className="h-3.5 w-3.5 text-primary" /> Objetivo anual por defecto</label>
                <div className="flex items-center gap-3">
                  <input id="pref-goal" type="number" min={0} max={999} value={preferences.defaultGoal || ""}
                    onChange={(e) => setPreferences((p) => ({ ...p, defaultGoal: Math.max(0, Math.min(999, Math.floor(Number(e.target.value) || 0))) }))}
                    placeholder="0" className={`${inputClass} w-24`} />
                  <span className="text-sm text-muted-foreground">libros</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Al empezar un año nuevo, si no has puesto objetivo, se pondrá este. Déjalo vacío para no poner ninguno.</p>
              </section>
            </TabsContent>

            {/* ── APARIENCIA ── */}
            <TabsContent value="apariencia" className="mt-0 space-y-4">
              <section className="space-y-4 rounded-2xl border border-primary/20 bg-primary/[0.045] p-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Colores de tu biblioteca</p>
                  <p className="mt-1 text-xs text-muted-foreground">Los cambios se ven al momento; si cancelas, vuelven a como estaban.</p>
                </div>
                <ColorRow icon={<Type className="h-3 w-3" />} label="Color acento" colors={ACCENT_COLORS} value={customAccent} onChange={setCustomAccent} inputRef={accentInputRef} />
                <ColorRow icon={<PaintBucket className="h-3 w-3" />} label="Color fondo" colors={BG_COLORS} value={customBg} onChange={setCustomBg} inputRef={bgInputRef} bordered />
              </section>

              <section className={`${sectionClass} space-y-3`}>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Estilo de los títulos</p>
                <div className="grid grid-cols-3 gap-2">
                  {TITLE_STYLES.map(([id, label]) => (
                    <button key={id} type="button" onClick={() => setTitleStyle(id)} aria-pressed={titleStyle === id}
                      className={`rounded-xl border px-2 py-2 text-xs transition-colors ${titleStyle === id ? "border-primary bg-primary/10 text-primary" : "border-transparent bg-background/50 text-muted-foreground hover:text-foreground"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </section>

              <section className={`${sectionClass} flex items-center gap-3`}>
                <span className="flex flex-shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {dark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />} Modo
                </span>
                <div className="flex flex-1 overflow-hidden rounded-xl border border-border">
                  <button type="button" onClick={() => setDark(false)} aria-pressed={!dark}
                    className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-xs transition-colors ${!dark ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                    <Sun className="h-3.5 w-3.5" />Claro
                  </button>
                  <button type="button" onClick={() => setDark(true)} aria-pressed={dark}
                    className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-xs transition-colors ${dark ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                    <Moon className="h-3.5 w-3.5" />Oscuro
                  </button>
                </div>
              </section>

              <section className={`${sectionClass} flex items-center justify-between gap-3`}>
                <label htmlFor="season-bg" className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Fondo de temporada</span>
                  <span className="mt-1 block text-xs text-muted-foreground">Un fondo suave que cambia con cada estación. Ahora: {SEASON_LABELS[seasonBg.season]}.</span>
                </label>
                <Switch id="season-bg" checked={seasonBg.on} onCheckedChange={seasonBg.toggle} />
              </section>

              {xmas.inSeason && (
                <section className={`${sectionClass} flex items-center justify-between gap-3`}>
                  <label htmlFor="xmas-decor" className="min-w-0">
                    <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">🎄 Decoración navideña</span>
                    <span className="mt-1 block text-xs text-muted-foreground">Luces, nieve y detalles de Navidad hasta el 6 de enero. Se aplica al momento.</span>
                  </label>
                  <Switch id="xmas-decor" checked={xmas.on} onCheckedChange={xmas.toggle} />
                </section>
              )}
            </TabsContent>

            {/* ── CUENTA ── */}
            <TabsContent value="cuenta" className="mt-0 space-y-4">
              <section className={`${sectionClass} space-y-3`}>
                <p className={labelClass}><KeyRound className="h-3.5 w-3.5 text-primary" /> Cambiar contraseña</p>
                <input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Nueva contraseña (mínimo 6 caracteres)" aria-label="Nueva contraseña" className={inputClass} />
                <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repite la nueva contraseña" aria-label="Repite la nueva contraseña" className={inputClass} />
                <button type="button" onClick={handleChangePassword} disabled={changingPassword || !newPassword}
                  className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                  {changingPassword ? "Cambiando..." : "Cambiar contraseña"}
                </button>
              </section>

              <section className={`${sectionClass} space-y-3`}>
                <p className={labelClass}><Download className="h-3.5 w-3.5 text-primary" /> Tus datos</p>
                <p className="text-sm text-muted-foreground">Descarga un Excel con todo lo que guardas: libros, wish list, relecturas, objetivos, días de lectura y tu perfil, cada cosa en su hoja.</p>
                <button type="button" onClick={handleExport} disabled={exporting}
                  className="flex h-10 items-center gap-2 rounded-xl border border-border/50 bg-background/50 px-4 text-sm font-medium hover:bg-background disabled:opacity-50">
                  <Download className="h-4 w-4" /> {exporting ? "Preparando..." : "Descargar mis datos"}
                </button>
                <p className="pt-2 text-sm text-muted-foreground">¿Vienes de Goodreads o tienes tus libros en un Excel? Impórtalos: los que ya tienes se saltan.</p>
                <ImportBooksDialog
                  onImport={addBooksInBatch}
                  onImportWishlist={async (list) => { for (const it of list) await addWishItem({ title: it.title, author: it.author, coverUrl: it.coverUrl, totalPages: it.totalPages, hasSaga: false, genre: "", priority: 3, status: "Buscar" }); }}
                  existing={[...books, ...wishItems]}
                  trigger={<button type="button" className="flex h-10 items-center gap-2 rounded-xl border border-border/50 bg-background/50 px-4 text-sm font-medium hover:bg-background"><Upload className="h-4 w-4" /> Importar libros</button>}
                />
              </section>

              <section className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
                <p className="mb-0 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-destructive"><Trash2 className="h-3.5 w-3.5" /> Eliminar cuenta</p>
                <p className="text-sm text-muted-foreground">Se borran para siempre tu cuenta y todos tus datos. No se puede deshacer: si quieres conservarlos, descárgalos antes.</p>
                <label htmlFor="delete-confirm" className="block text-xs text-muted-foreground">Para confirmar, escribe <strong className="text-foreground">ELIMINAR</strong>:</label>
                <input id="delete-confirm" type="text" value={deleteText} onChange={(e) => setDeleteText(e.target.value)} className={inputClass} autoComplete="off" />
                <button type="button" onClick={handleDeleteAccount} disabled={deleteText !== "ELIMINAR" || deleting}
                  className="flex h-10 items-center gap-2 rounded-xl bg-destructive px-4 text-sm font-semibold text-destructive-foreground hover:opacity-90 disabled:opacity-40">
                  <Trash2 className="h-4 w-4" /> {deleting ? "Eliminando..." : "Eliminar mi cuenta"}
                </button>
              </section>
            </TabsContent>
          </div>
        </Tabs>

        {/* Pie */}
        <div className="flex justify-end gap-2 border-t border-border p-5">
          <button type="button" onClick={() => handleOpenChange(false)}
            className="h-10 rounded-xl border border-border px-4 text-sm transition-colors hover:bg-muted">Cancelar</button>
          <button type="button" onClick={handleSave} disabled={saving}
            className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50">
            <Check className="h-4 w-4" />
            {saving ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ColorRow({ icon, label, colors, value, onChange, inputRef, bordered }: {
  icon: React.ReactNode;
  label: string;
  colors: string[];
  value: string;
  onChange: (color: string) => void;
  inputRef: React.RefObject<HTMLInputElement>;
  bordered?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">{icon} {label}</p>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((color) => (
          <button key={color} type="button" onClick={() => onChange(color)} aria-label={`${label} ${color}`} aria-pressed={value === color}
            className={`h-6 w-6 rounded-full transition-all ${bordered ? "border border-border/50" : ""} ${value === color ? "scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-card" : "hover:scale-110"}`}
            style={{ backgroundColor: color }} />
        ))}
        <button type="button" onClick={() => inputRef.current?.click()} title="Elegir otro color" aria-label={`${label}: elegir otro color`}
          className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground transition-colors hover:border-foreground">
          <span className="text-[10px]">+</span>
        </button>
        <input ref={inputRef} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="sr-only" tabIndex={-1} />
      </div>
    </div>
  );
}
