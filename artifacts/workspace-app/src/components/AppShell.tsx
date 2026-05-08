import type { ReactNode } from "react";
import { useClerk, useUser } from "@clerk/react";
import { Logo } from "./Logo";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { user } = useUser();
  const { signOut } = useClerk();

  const displayName =
    user?.firstName ??
    user?.username ??
    user?.primaryEmailAddress?.emailAddress ??
    "there";

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <header className="border-b border-foreground/15 bg-background">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo size="md" />
            <span className="hidden sm:inline-block text-xs uppercase tracking-[0.2em] text-muted-foreground border border-foreground/40 px-2 py-0.5">
              Workspace
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:block text-sm text-muted-foreground">
              {displayName}
            </span>
            <button
              type="button"
              onClick={() => signOut()}
              className="border border-foreground bg-white px-3 py-1.5 text-sm font-medium hover:bg-secondary transition-colors pm-shadow-sm"
              data-testid="button-sign-out"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-6 py-10">{children}</div>
      </main>

      <footer className="border-t border-foreground/15">
        <div className="mx-auto w-full max-w-6xl px-6 py-4 text-xs text-muted-foreground">
          PlotMates Workspace · Internal tools
        </div>
      </footer>
    </div>
  );
}
