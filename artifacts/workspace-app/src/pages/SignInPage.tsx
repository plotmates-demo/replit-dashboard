import { Redirect, Link } from "wouter";
import { Logo } from "@/components/Logo";
import { IS_DEV_AUTH_BYPASS, SignInWidget } from "@/lib/auth";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SignInPage() {
  // In dev bypass mode there is no real sign-in to perform — the mock user is
  // already "signed in", so just send them straight to the dashboard.
  if (IS_DEV_AUTH_BYPASS) {
    return <Redirect to="/dashboard" />;
  }

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col">
      <header className="border-b border-foreground/15">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/">
            <Logo size="md" />
          </Link>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <SignInWidget basePath={basePath} />
      </main>
    </div>
  );
}
