import { Link } from "wouter";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col items-center justify-center px-6">
      <div className="mb-8">
        <Logo size="md" />
      </div>
      <p className="text-xs uppercase tracking-[0.3em] text-accent font-semibold">
        404
      </p>
      <h1 className="mt-4 text-4xl font-bold">Page not found</h1>
      <p className="mt-3 text-muted-foreground max-w-md text-center">
        The page you were looking for doesn't exist in the workspace.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center border border-foreground bg-white px-5 py-2.5 font-medium pm-shadow-sm hover:bg-secondary transition-colors"
      >
        Back to home
      </Link>
    </div>
  );
}
