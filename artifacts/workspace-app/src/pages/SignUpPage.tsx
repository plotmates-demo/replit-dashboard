import { Redirect, Link } from "wouter";
import { Logo } from "@/components/Logo";
import { IS_DEV_AUTH_BYPASS, SignUpWidget } from "@/lib/auth";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SignUpPage() {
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
        <SignUpWidget basePath={basePath} />
      </main>
    </div>
  );
}
