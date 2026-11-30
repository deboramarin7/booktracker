import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import Layout from "./components/Layout";
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
import Library from "./pages/Library";
import AuthorsSagas from "./pages/AuthorsSagas";
import WishList from "./pages/WishList";
import Shelves from "./pages/Shelves";
import ReadingHabits from "./pages/ReadingHabits";
import Achievements from "./pages/Achievements";
import Dashboard from "./pages/Dashboard";
import Help from "./pages/Help";
import Collections from "./pages/Collections";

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
        <Route index element={<Navigate to="/biblioteca" replace />} />
        <Route path="biblioteca" element={<Library />} />
        <Route path="autores-sagas" element={<AuthorsSagas />} />
        <Route path="wishlist" element={<WishList />} />
        <Route path="colecciones" element={<Collections />} />
        <Route path="estanterias" element={<Shelves />} />
        <Route path="reading-habits" element={<ReadingHabits />} />
        <Route path="logros" element={<Achievements />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="ayuda" element={<Help />} />
        {/* Cualquier dirección desconocida vuelve a la Biblioteca en vez de quedarse en negro. */}
        <Route path="*" element={<Navigate to="/biblioteca" replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
  <TooltipProvider>
    <Routes>
      <Route path="/auth" element={<Auth />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/" element={<ProtectedRoutes />} />
      <Route path="/*" element={<ProtectedRoutes />} />
    </Routes>
    <Toaster />
  </TooltipProvider>
</AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
