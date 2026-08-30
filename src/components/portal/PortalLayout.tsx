import { NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { usePortalSession } from "@/hooks/usePortalSession";
import { ReadOnlyProvider } from "@/contexts/ReadOnlyContext";
import { ChangePasswordDialog } from "@/components/portal/ChangePasswordDialog";
import { PORTAL_SECTIONS, levelOf } from "@/lib/portal-sections";
import { cn } from "@/lib/utils";

export default function PortalLayout() {
  const { loading, access, isAgencyMember, permissions } = usePortalSession();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!access) {
    return <Navigate to={isAgencyMember ? "/admin" : "/login"} replace />;
  }

  const allowed = PORTAL_SECTIONS.filter((s) => levelOf(permissions, s.key) !== "none");

  if (location.pathname === "/portal") {
    return <Navigate to={allowed[0]?.path ?? "/portal/no-access"} replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">Client Portal</p>
              <p className="text-xs text-muted-foreground">{access.portal_email}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <ChangePasswordDialog />
            <Button variant="ghost" size="sm" onClick={() => supabase.auth.signOut()}>
              <LogOut className="mr-2 h-4 w-4" /> Sign out
            </Button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl items-center gap-1 px-6 pb-2 overflow-x-auto">
          {allowed.map((s) => (
            <NavLink
              key={s.key}
              to={s.path}
              className={({ isActive }) =>
                cn(
                  "whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                )
              }
            >
              {s.label}
              {levelOf(permissions, s.key) === "view" && (
                <Badge variant="outline" className="ml-2 text-[10px]">
                  view
                </Badge>
              )}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl p-6">
        <Outlet />
      </main>
    </div>
  );
}

/** Guards one portal section and applies read-only mode when 'manage' is missing. */
export function PortalSection({ section, children }: { section: string; children: React.ReactNode }) {
  const { loading, permissions } = usePortalSession();
  if (loading) return null;
  const level = levelOf(permissions, section);
  if (level === "none") return <Navigate to="/portal" replace />;
  return (
    <ReadOnlyProvider readOnly={level !== "manage"} clientPortal>
      {children}
    </ReadOnlyProvider>
  );
}
