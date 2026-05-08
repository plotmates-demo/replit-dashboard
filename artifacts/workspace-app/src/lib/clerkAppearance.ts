import { shadcn } from "@clerk/themes";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl:
      typeof window !== "undefined"
        ? `${window.location.origin}${basePath}/favicon.svg`
        : `${basePath}/favicon.svg`,
  },
  variables: {
    colorPrimary: "#D4785E",
    colorForeground: "#1C1C1C",
    colorMutedForeground: "#5A5A5A",
    colorDanger: "#C0392B",
    colorBackground: "#FFFFFF",
    colorInput: "#FFFFFF",
    colorInputForeground: "#1C1C1C",
    colorNeutral: "#1C1C1C",
    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    borderRadius: "0px",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox:
      "bg-white border border-foreground rounded-none w-[440px] max-w-full overflow-hidden pm-shadow",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none px-2 py-2",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-foreground font-semibold text-2xl tracking-tight",
    headerSubtitle: "text-muted-foreground text-sm",
    socialButtonsBlockButton:
      "border border-foreground rounded-none bg-white hover:bg-secondary transition-colors",
    socialButtonsBlockButtonText: "text-foreground font-medium",
    formFieldLabel: "text-foreground font-medium",
    formFieldInput:
      "border border-foreground rounded-none bg-white text-foreground focus:ring-0 focus:outline-none",
    formButtonPrimary:
      "rounded-none border border-foreground font-semibold tracking-wide normal-case pm-shadow-sm",
    footerActionLink: "text-accent font-semibold hover:underline",
    footerActionText: "text-muted-foreground",
    footerAction: "text-muted-foreground",
    dividerText: "text-muted-foreground uppercase tracking-wider text-xs",
    dividerLine: "bg-foreground/15",
    identityPreviewEditButton: "text-accent",
    formFieldSuccessText: "text-primary",
    alert: "border border-destructive bg-destructive/5 rounded-none",
    alertText: "text-destructive",
    otpCodeFieldInput: "border border-foreground rounded-none",
    formFieldRow: "gap-2",
    main: "gap-4",
    logoBox: "justify-start mb-2",
    logoImage: "h-9 w-9",
  },
};

export const clerkLocalization = {
  signIn: {
    start: {
      title: "Welcome back",
      subtitle: "Sign in to the PlotMates workspace",
    },
  },
  signUp: {
    start: {
      title: "Create your account",
      subtitle: "Join the PlotMates workspace",
    },
  },
};
