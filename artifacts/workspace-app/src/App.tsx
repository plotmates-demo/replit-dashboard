import {
  Switch,
  Route,
  Redirect,
  Router as WouterRouter,
} from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { AdminOnly, AuthProvider, SignedIn, SignedOut } from "@/lib/auth";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import SignInPage from "@/pages/SignInPage";
import SignUpPage from "@/pages/SignUpPage";
import NotFound from "@/pages/NotFound";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function HomeRoute() {
  return (
    <>
      <SignedIn>
        {/*
          Send signed-in admins to the dashboard. Non-admins are redirected
          out by AdminOnly on the dashboard route, so we don't need to
          re-check here — they'll never see the dashboard, only the bounce.
        */}
        <AdminOnly fallback={<Redirect to="/dashboard" />}>
          <Redirect to="/dashboard" />
        </AdminOnly>
      </SignedIn>
      <SignedOut>
        <Landing />
      </SignedOut>
    </>
  );
}

function ProtectedDashboard() {
  return (
    <>
      <SignedIn>
        <AdminOnly>
          <Dashboard />
        </AdminOnly>
      </SignedIn>
      <SignedOut>
        <Redirect to="/" />
      </SignedOut>
    </>
  );
}

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={HomeRoute} />
      <Route path="/dashboard" component={ProtectedDashboard} />
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <AuthProvider basePath={basePath}>
        <QueryClientProvider client={queryClient}>
          <AppRoutes />
        </QueryClientProvider>
      </AuthProvider>
    </WouterRouter>
  );
}

export default App;
