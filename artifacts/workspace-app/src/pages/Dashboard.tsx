import { useAuthUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export default function Dashboard() {
  const { user } = useAuthUser();
  const greetingName = user?.firstName ?? "there";

  return (
    <AppShell>
      <section className="space-y-3">
        <p className="text-sm uppercase tracking-[0.2em] text-accent font-semibold">
          Workspace
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
          Hi {greetingName},
          <br />
          welcome to the{" "}
          <span className="font-display text-accent text-5xl sm:text-6xl">
            PlotMates workspace.
          </span>
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground pt-2">
          This is the home for the internal admin tools. We're just setting up the
          foundation — admin features will land here over the coming weeks.
        </p>
      </section>

      <section className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <PlaceholderCard
          eyebrow="01"
          title="Waitlist"
          body="Review and manage people waiting for an invite."
        />
        <PlaceholderCard
          eyebrow="02"
          title="Projects"
          body="Track land parcels, households, and project timelines."
        />
        <PlaceholderCard
          eyebrow="03"
          title="Community"
          body="Moderate profiles, messages, and seeker activity."
        />
      </section>

      <section className="mt-12 border border-foreground bg-white p-6 pm-shadow">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Status
        </p>
        <p className="mt-2 text-base">
          You are signed in as{" "}
          <span className="font-medium" data-testid="text-user-email">
            {user?.email ?? user?.fullName ?? "—"}
          </span>
          .
        </p>
      </section>
    </AppShell>
  );
}

interface PlaceholderCardProps {
  eyebrow: string;
  title: string;
  body: string;
}

function PlaceholderCard({ eyebrow, title, body }: PlaceholderCardProps) {
  return (
    <article className="border border-foreground bg-white p-6 pm-shadow flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="text-accent font-semibold tracking-wider text-sm">
          {eyebrow}
        </span>
        <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Coming soon
        </span>
      </div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p className="text-muted-foreground">{body}</p>
    </article>
  );
}
