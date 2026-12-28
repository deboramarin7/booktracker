import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import Layout from "./components/Layout";
import { lazy, Suspense, type ComponentType } from "react";

/**
 * Cada página se descarga sólo cuando se abre: la primera carga es mucho más ligera.
 * Si mientras tenías la web abierta se publicó una versión nueva, el archivo de la
 * página antigua ya no existe; en ese caso se recarga una vez para coger la nueva.
 */
function lazyPage<T extends ComponentType>(load: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      const page = await load();
      sessionStorage.removeItem("page-reloaded");
      return page;
    } catch (error) {
      if (!sessionStorage.getItem("page-reloaded")) {
        sessionStorage.setItem("page-reloaded", "1");
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    }
  });
}

const Auth = lazyPage(() => import("./pages/Auth"));
const AuthCallback = lazyPage(() => import("./pages/AuthCallback"));
const ResetPassword = lazyPage(() => import("./pages/ResetPassword"));
const Library = lazyPage(() => import("./pages/Library"));
const AuthorsSagas = lazyPage(() => import("./pages/AuthorsSagas"));
const WishList = lazyPage(() => import("./pages/WishList"));
const Shelves = lazyPage(() => import("./pages/Shelves"));
const ReadingHabits = lazyPage(() => import("./pages/ReadingHabits"));
const Achievements = lazyPage(() => import("./pages/Achievements"));
const Dashboard = lazyPage(() => import("./pages/Dashboard"));
const Help = lazyPage(() => import("./pages/Help"));
const Advent = lazyPage(() => import("./pages/Advent"));
const ReaderProfile = lazyPage(() => import("./pages/ReaderProfile"));
const MonthlyChallenges = lazyPage(() => import("./pages/MonthlyChallenges"));

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}

const queryClient = new QueryClient();

function ProtectedRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#020812" }}>
        <div className="w-8 h-8 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/perfil" replace />} />
        <Route path="perfil" element={<Library />} />
        <Route path="biblioteca" element={<Navigate to="/perfil" replace />} />
        <Route path="autores-sagas" element={<AuthorsSagas />} />
        <Route path="wishlist" element={<WishList />} />
        <Route path="estanterias" element={<Shelves />} />
        <Route path="reading-habits" element={<ReadingHabits />} />
        <Route path="logros" element={<Achievements />} />
        <Route path="retos" element={<MonthlyChallenges />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="ayuda" element={<Help />} />
        <Route path="adviento" element={<Advent />} />
        <Route path="lectores" element={<Navigate to="/perfil?tab=lectores" replace />} />
        <Route path="lectores/:username" element={<ReaderProfile />} />
        {/* Cualquier dirección desconocida vuelve al perfil en vez de quedarse en negro. */}
        <Route path="*" element={<Navigate to="/perfil" replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <ErrorBoundary variant="app">
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
  <TooltipProvider>
    <Suspense fallback={<PageLoader />}>
    <Routes>
      <Route path="/auth" element={<Auth />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/auth/restablecer" element={<ResetPassword />} />
      <Route path="/" element={<ProtectedRoutes />} />
      <Route path="/*" element={<ProtectedRoutes />} />
    </Routes>
    </Suspense>
    <Toaster />
  </TooltipProvider>
</AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
