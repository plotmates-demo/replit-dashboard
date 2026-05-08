interface LogoProps {
  size?: "sm" | "md" | "lg";
}

export function Logo({ size = "md" }: LogoProps) {
  const dimensions = {
    sm: { box: "h-7 w-7", text: "text-lg" },
    md: { box: "h-9 w-9", text: "text-xl" },
    lg: { box: "h-12 w-12", text: "text-3xl" },
  }[size];

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${dimensions.box} bg-primary flex items-center justify-center text-primary-foreground`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 32 32"
          className="h-3/5 w-3/5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 25V13" />
          <path d="M10 13l6-9 6 9H10z" fill="currentColor" />
        </svg>
      </div>
      <span className={`${dimensions.text} font-bold tracking-tight text-foreground`}>
        PlotMates
      </span>
    </div>
  );
}
