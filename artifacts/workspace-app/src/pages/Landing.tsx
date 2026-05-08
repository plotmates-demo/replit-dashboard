import { Link } from "wouter";
import { Logo } from "@/components/Logo";

export default function Landing() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <header className="border-b border-foreground/15">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Logo size="md" />
          <nav className="flex items-center gap-3">
            <Link
              href="/sign-in"
              className="border border-foreground bg-white px-4 py-2 text-sm font-medium hover:bg-secondary transition-colors pm-shadow-sm"
              data-testid="link-sign-in"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex items-center">
        <div className="mx-auto w-full max-w-3xl px-6 py-20 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-accent font-semibold">
            Internal · Team only
          </p>
          <h1 className="mt-6 text-5xl sm:text-6xl font-bold tracking-tight leading-[1.05]">
            The PlotMates
            <br />
            <span className="font-display text-accent text-6xl sm:text-7xl">
              workspace.
            </span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-xl mx-auto">
            A private space for the PlotMates team to manage projects, the
            community, and everything that keeps the platform running.
          </p>
          <div className="mt-10 flex items-center justify-center gap-3">
            <Link
              href="/sign-in"
              className="inline-flex items-center bg-accent text-accent-foreground border border-foreground px-6 py-3 font-semibold tracking-wide pm-shadow hover:translate-y-[-1px] transition-transform"
              data-testid="link-sign-in-cta"
            >
              Sign in to continue
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Access is invite-only. If you need an account, talk to your team lead.
          </p>
        </div>
      </main>

      <footer className="border-t border-foreground/15">
        <div className="mx-auto w-full max-w-6xl px-6 py-4 text-xs text-muted-foreground">
          PlotMates Workspace · Internal tools
        </div>
      </footer>
    </div>
  );
}
