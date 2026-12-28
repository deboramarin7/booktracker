import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** «page»: dentro de la web, con el menú visible. «app»: pantalla completa. */
  variant?: "page" | "app";
}

interface State { error: Error | null }

/**
 * Si algo falla al pintar una página, en vez de dejar la pantalla en blanco
 * muestra un aviso con un botón para volver a cargar.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Book Tracker: error al mostrar la página", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const full = this.props.variant === "app";
    return (
      <div
        role="alert"
        className={full ? "flex min-h-screen items-center justify-center px-6" : "flex min-h-[60vh] items-center justify-center px-6"}
        style={full ? { background: "#020812", color: "#fff" } : undefined}
      >
        <div className="max-w-sm text-center">
          <p className="text-4xl" aria-hidden>📚</p>
          <h2 className="mt-3 font-display text-xl font-semibold">Algo ha ido mal</h2>
          <p className={full ? "mt-2 text-sm text-white/70" : "mt-2 text-sm text-muted-foreground"}>
            No se ha podido mostrar esta página. Tus libros están a salvo: vuelve a cargar y debería funcionar.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl px-4 py-2 text-sm font-medium text-white"
              style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
            >
              Volver a cargar
            </button>
            <button
              type="button"
              onClick={() => { window.location.href = "/perfil"; }}
              className={full ? "rounded-xl border border-white/20 px-4 py-2 text-sm" : "rounded-xl border border-border px-4 py-2 text-sm"}
            >
              Ir a mi perfil
            </button>
          </div>
        </div>
      </div>
    );
  }
}
