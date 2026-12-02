import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { DesignVariantProvider } from "@/contexts/DesignVariantContext";
import { DateRangeProvider } from "@/contexts/DateRangeContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import Index from "./pages/Index";
import AdsPerformance from "./pages/AdsPerformance";
import SocialMedia from "./pages/SocialMedia";
import SocialLeads from "./pages/SocialLeads";
import SignalRules from "./pages/SignalRules";
import AdOptimizer from "./pages/AdOptimizer";
import Tasks from "./pages/Tasks";
import LinkedinTracker from "./pages/LinkedinTracker";
import CompetitorSpy from "./pages/CompetitorSpy";
import JobSearch from "./pages/JobSearch";
import Proposals from "./pages/Proposals";
import PublicSignPage from "./pages/PublicSignPage";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import NotFound from "./pages/NotFound";
import ProgressTracker from "./pages/ProgressTracker";
import ProductResearch from "./pages/ProductResearch";
import MarketingPlanner from "./pages/MarketingPlanner";
import AdsAuditor from "./pages/AdsAuditor";
import TeamMembers from "./pages/TeamMembers";
import TeamMemberProfile from "./pages/TeamMemberProfile";
import TeamTasks from "./pages/TeamTasks";
import Clients from "./pages/Clients";
import ProfitLoss from "./pages/ProfitLoss";
import SettingsPage from "./pages/SettingsPage";
import PortalLayout, { PortalSection } from "@/components/portal/PortalLayout";
import PortalInvoices from "./pages/portal/PortalInvoices";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <DesignVariantProvider>
        <DateRangeProvider>
        <LanguageProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/proposal/sign/:token" element={<PublicSignPage />} />

              {/* Protected app shell — all under /admin */}
              <Route path="/admin" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route index element={<Index />} />
                <Route path="ads" element={<AdsPerformance />} />
                <Route path="auditor" element={<AdsAuditor />} />
                <Route path="social-leads" element={<SocialLeads />} />
                <Route path="social-media" element={<SocialMedia />} />
                <Route path="tasks" element={<Tasks />} />
                <Route path="progress" element={<ProgressTracker />} />
                <Route path="linkedin-tracker" element={<LinkedinTracker />} />
                <Route path="product-research" element={<ProductResearch />} />
                <Route path="marketing-planner" element={<MarketingPlanner />} />
                <Route path="cro" element={<AdOptimizer />} />
                <Route path="competitor-spy" element={<CompetitorSpy />} />
                <Route path="job-search" element={<JobSearch />} />
                <Route path="proposals" element={<Proposals />} />
                <Route path="orders" element={<ProfitLoss />} />
                <Route path="insights" element={<PlaceholderPage title="AI Insights" />} />
                <Route path="team" element={<Navigate to="/admin/team/members" replace />} />
                <Route path="clients" element={<Clients />} />
                <Route path="team/members" element={<TeamMembers />} />
                <Route path="team/members/:id" element={<TeamMemberProfile />} />
                <Route path="team/tasks" element={<TeamTasks />} />
                <Route path="leads" element={<Navigate to="/admin/team/members" replace />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="settings/signal-rules" element={<SignalRules />} />
              </Route>

              {/* Client portal */}
              <Route path="/portal" element={<ProtectedRoute><PortalLayout /></ProtectedRoute>}>
                <Route path="ads" element={<PortalSection section="ads"><AdsPerformance /></PortalSection>} />
                <Route path="auditor" element={<PortalSection section="auditor"><AdsAuditor /></PortalSection>} />
                <Route path="invoices" element={<PortalSection section="invoices"><PortalInvoices /></PortalSection>} />
                <Route path="no-access" element={<NoPortalAccess />} />
              </Route>

              {/* Redirect root to /admin */}
              {/* Convenience alias */}
              <Route path="/linkedin-tracker" element={<Navigate to="/admin/linkedin-tracker" replace />} />

              {/* Redirect root to /admin */}
              <Route path="/" element={<Navigate to="/admin" replace />} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
        </LanguageProvider>
        </DateRangeProvider>
      </DesignVariantProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

function NoPortalAccess() {
  return (
    <div className="rounded-xl border p-12 text-center">
      <h1 className="text-lg font-semibold">No sections enabled yet</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Your agency has not enabled any portal sections for your account yet.
      </p>
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-1 text-muted-foreground">Coming soon.</p>
    </div>
  );
}

export default App;
