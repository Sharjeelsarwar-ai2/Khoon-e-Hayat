import { Component, type ReactNode } from "react";

/**
 * Error boundary — a single render error (a Leaflet map remount, a
 * bad state) used to whitescreen the whole app mid-demo. Now the
 * app shows a plain fallback card with a reload button instead of
 * a blank page, and the rest of the session survives.
 */
export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">
          Something went wrong
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight">The page hit a snag</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Nothing is lost — your request and the donor list are still here. Reload to get the live map
          and the agent panel back.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 rounded-full bg-blood px-5 py-2.5 text-sm font-bold text-white shadow-glow transition hover:bg-blood-dark"
        >
          Reload the page
        </button>
      </div>
    );
  }
}
