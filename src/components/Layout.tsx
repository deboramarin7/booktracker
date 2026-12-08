import { useState, useEffect, Suspense, lazy } from "react";
import { BooksContext } from "@/components/BooksContext";
import { useAuth } from "@/hooks/useAuth";
import { Outlet, NavLink, Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Library,
  Users,
  Heart,
  BookMarked,
  CalendarDays,
  Trophy,
  Menu,
  TrendingUp,
  HelpCircle,
  LogOut,
  CalendarCheck,
  Gift,
} from "lucide-react";
import { usePendingRequests, useReaderProfileSync } from "@/hooks/useReaders";
import { SantaHat } from "@/components/ChristmasDecor";
import { BrandLogo } from "@/components/BrandLogo";
import { HolidayGreeting } from "@/components/HolidayGreeting";
import { SeasonalBackground } from "@/components/SeasonalBackground";
import { useBooks } from "@/hooks/useBooks";
import type { Book } from "@/hooks/useBooks";
import { useWishlist } from "@/hooks/useWishlist";
// Ventanas que solo se abren a veces: se descargan cuando hacen falta.
const EditBookDialog = lazy(() => import("@/components/EditBookDialog").then((m) => ({ default: m.EditBookDialog })));
const ProfileDialog = lazy(() => import("@/components/ProfileDialog").then((m) => ({ default: m.ProfileDialog })));
import { useAppearanceSync } from "@/hooks/useAppearanceSync";
import { useBirthdayGreeting } from "@/hooks/useBirthdayGreeting";
import { useProfile } from "@/hooks/useProfile";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";



const navLinks = [
  { to: "/biblioteca", label: "Biblioteca", icon: <Library className="h-5 w-5" /> },
  { to: "/autores-sagas", label: "Autores y Sagas", icon: <Users className="h-5 w-5" /> },
  { to: "/wishlist", label: "Wish List", icon: <Heart className="h-5 w-5" /> },
  { to: "/estanterias", label: "Estantería", icon: <BookMarked className="h-5 w-5" /> },
  { to: "/reading-habits", label: "Hábitos", icon: <CalendarDays className="h-5 w-5" /> },
  { to: "/logros", label: "Logros", icon: <Trophy className="h-5 w-5" /> },
  { to: "/retos", label: "Retos", icon: <CalendarCheck className="h-5 w-5" /> },
  { to: "/dashboard", label: "Dashboard", icon: <TrendingUp className="h-5 w-5" /> },
  { to: "/ayuda", label: "Ayuda", icon: <HelpCircle className="h-5 w-5" /> },
];

function NavItem({ to, label, icon, onClick, badge }: { to: string; label: string; icon: React.ReactNode; onClick?: () => void; badge?: number }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-[var(--radius)] px-3 py-2.5 text-sm font-medium transition-colors ${
          isActive
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`
      }
    >
      {icon}
      {/* Misma letra que los títulos (según el estilo elegido en el perfil) */}
      <span className="font-display text-[15px] font-semibold tracking-wide">{label}</span>
      {!!badge && (
        <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white" aria-label={`${badge} solicitudes pendientes`}>{badge}</span>
      )}
    </NavLink>
  );
}

function SidebarContent({ onNavClick }: { onNavClick?: () => void }) {
  const { signOut, user } = useAuth();
  const { profile } = useProfile();
  const pendingRequests = usePendingRequests();

  const displayName = profile.displayName || user?.email?.split("@")[0] || "";
  const initials = profile.displayName
    ? profile.displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.charAt(0).toUpperCase() || "?";

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 px-6 border-b border-border shrink-0">
        <div className="relative shrink-0">
          <BrandLogo size={36} />
          <SantaHat size={24} className="-left-2.5 -top-3.5 -rotate-[20deg]" />
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight font-display leading-none">Book Tracker</h1>
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest leading-none mt-0.5">Tu diario lector</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {navLinks.flatMap((link) => [
          // «Adviento» solo aparece en diciembre, justo antes de Ayuda.
          ...(link.to === "/ayuda" && new Date().getMonth() === 11
            ? [<NavItem key="/adviento" to="/adviento" label="Adviento" icon={<Gift className="h-5 w-5" />} onClick={onNavClick} />]
            : []),
          <NavItem key={link.to} {...link} onClick={onNavClick} />,
        ])}
      </nav>

      {/* Perfil y cerrar sesión */}
      <div className="border-t border-border px-3 py-4 shrink-0">
        <NavLink
          to="/perfil"
          onClick={onNavClick}
          title="Mi perfil"
          className={({ isActive }) => cn(
            "w-full flex items-center gap-3 mb-3 p-2 rounded-[var(--radius)] hover:bg-muted transition-colors group",
            isActive && "bg-primary/10 ring-1 ring-primary/30",
          )}
        >
          <span className="relative flex-shrink-0">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={displayName}
              className="w-9 h-9 rounded-full object-cover border border-border flex-shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-primary">{initials}</span>
            </div>
          )}
          {!!pendingRequests && (
            <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[9px] font-bold text-white ring-2 ring-card" aria-label={`${pendingRequests} solicitudes para seguirte`}>{pendingRequests}</span>
          )}
          </span>
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm font-medium text-foreground truncate">{displayName}</p>
            {profile.motto
              ? <p className="text-[11px] italic text-muted-foreground truncate" title={profile.motto}>«{profile.motto}»</p>
              : <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>}
          </div>
        </NavLink>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 rounded-[var(--radius)] px-3 py-2 text-sm text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut className="h-4 w-4" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );
}

export default function Layout() {
  const { books, loading, addBook, addBooksInBatch, updateBook, deleteBook } = useBooks();
  const { addItem: addWishItem } = useWishlist();
  const [searchEditBook, setSearchEditBook] = useState<Book | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  // El botón «Ajustes» de la página de perfil abre esta ventana.
  useEffect(() => {
    const open = () => setProfileOpen(true);
    window.addEventListener("open-profile-settings", open);
    return () => window.removeEventListener("open-profile-settings", open);
  }, []);
  const { profile } = useProfile();
  useAppearanceSync();
  useReaderProfileSync();
  useBirthdayGreeting(profile.birthday, profile.displayName);

  return (
    <BooksContext.Provider value={{ books, loading, addBook, addBooksInBatch, updateBook, deleteBook, addWishItem }}>
      <div className="min-h-screen bg-background">
        <HolidayGreeting name={profile.displayName} />
        <SeasonalBackground />

        {/* Desktop Sidebar */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-50 lg:block lg:w-64 lg:overflow-y-auto lg:border-r border-border bg-card">
          <SidebarContent />
        </aside>

        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between px-4 border-b border-border bg-card/95 backdrop-blur-sm">
          <Link to="/biblioteca" className="flex items-center gap-2 min-w-0">
            <div className="relative flex-shrink-0">
              <BrandLogo size={28} />
              <SantaHat size={19} className="-left-2 -top-3 -rotate-[20deg]" />
            </div>
            <span className="font-semibold font-display text-base text-foreground">Book Tracker</span>
          </Link>
          <div className="flex items-center gap-1">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Abrir el menú">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 border-r border-border bg-card">
                <SidebarContent onNavClick={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
          </div>
        </header>

        {/* Main Content */}
        <div className="relative z-[1] lg:pl-64">
          <main className="px-4 py-6 md:px-8 md:py-8">
            {/* La barra lateral se queda mientras se descarga la página. */}
            <Suspense
              fallback={
                <div className="flex min-h-[40vh] items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </main>
        </div>

        {/* Edit dialog from search */}
        {searchEditBook && (
          <Suspense fallback={null}>
          <EditBookDialog
            book={searchEditBook}
            open={!!searchEditBook}
            onOpenChange={(open) => { if (!open) setSearchEditBook(null); }}
            onSave={(id, data) => {
              updateBook(id, data);
              setSearchEditBook(null);
            }}
          />
          </Suspense>
        )}

      </div>

      {/* Profile Modal - FUERA del sidebar para que se centre en pantalla */}
      {profileOpen && (
        <Suspense fallback={null}>
          <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />
        </Suspense>
      )}

    </BooksContext.Provider>
  );
}
