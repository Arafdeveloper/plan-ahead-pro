import {
  LayoutDashboard,
  BarChart3,
  Building2,
  ShoppingCart,
  Lightbulb,
  Users,
  Settings,
  MessageSquare,
  Zap,
  Target,
  ListTodo,
  Linkedin,
  Eye,
  Briefcase,
  FileSignature,
  Share2,
  TrendingUp,
  Sparkles,
  Rocket,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import type { TranslationKey } from "@/contexts/LanguageContext";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const mainNav: { titleKey: TranslationKey; url: string; icon: any; label?: string }[] = [
  { titleKey: "dashboard", url: "/admin", icon: LayoutDashboard },
  { titleKey: "ads", url: "/admin/ads", icon: BarChart3 },
  { titleKey: "dashboard", url: "/admin/auditor", icon: Sparkles, label: "Ads Auditor" },
  { titleKey: "socialLeads", url: "/admin/social-leads", icon: MessageSquare },
  { titleKey: "dashboard", url: "/admin/social-media", icon: Share2, label: "Social Media" },
  { titleKey: "tasks", url: "/admin/tasks", icon: ListTodo },
  { titleKey: "dashboard", url: "/admin/progress", icon: TrendingUp, label: "Progress Tracker" },
  { titleKey: "dashboard", url: "/admin/linkedin-tracker", icon: Linkedin, label: "LinkedIn" },
  { titleKey: "orders", url: "/admin/orders", icon: ShoppingCart },
  { titleKey: "cro", url: "/admin/cro", icon: Target },
  { titleKey: "dashboard", url: "/admin/competitor-spy", icon: Eye, label: "Ad Spy" },
  { titleKey: "dashboard", url: "/admin/job-search", icon: Briefcase, label: "Job Search" },
  { titleKey: "dashboard", url: "/admin/product-research", icon: Sparkles, label: "Product Research" },
  { titleKey: "dashboard", url: "/admin/marketing-planner", icon: Target, label: "Marketing Planner" },
  { titleKey: "dashboard", url: "/admin/proposals", icon: FileSignature, label: "Proposals" },
  { titleKey: "aiInsights", url: "/admin/insights", icon: Lightbulb },
  { titleKey: "dashboard", url: "/admin/clients", icon: Building2, label: "Clients" },
  { titleKey: "team", url: "/admin/team/members", icon: Users },
  { titleKey: "tasks", url: "/admin/team/tasks", icon: ListTodo, label: "Team Tasks" },
];

const bottomNav: { titleKey: TranslationKey; url: string; icon: any }[] = [
  { titleKey: "signalRules", url: "/admin/settings/signal-rules", icon: Zap },
  { titleKey: "settings", url: "/admin/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const currentPath = location.pathname;
  const { t } = useLanguage();

  const isActive = (path: string) =>
    path === "/admin" ? currentPath === "/admin" : currentPath.startsWith(path);

  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="pt-4">
        <div className="flex items-center justify-center px-3 pb-4">
          <img
            src="/adliq-logo.png"
            alt="Adliq"
            className={cn(
              "object-contain bg-white rounded-md p-1.5",
              collapsed ? "h-8 w-8" : "h-10 w-auto"
            )}
          />
        </div>

        <SidebarGroup>
          <SidebarGroupLabel>{t("menu")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNav.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.label ?? t(item.titleKey)}
                  >
                    <NavLink
                      to={item.url}
                      end={item.url === "/admin"}
                      className="flex items-center gap-2"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.label ?? t(item.titleKey)}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          {bottomNav.map((item) => (
            <SidebarMenuItem key={item.titleKey}>
              <SidebarMenuButton
                asChild
                isActive={isActive(item.url)}
                tooltip={t(item.titleKey)}
              >
                <NavLink
                  to={item.url}
                  className="flex items-center gap-2"
                  activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{t(item.titleKey)}</span>}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
