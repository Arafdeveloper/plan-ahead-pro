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
  ChevronDown,
  Megaphone,
  Send,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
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
  { titleKey: "orders", url: "/admin/orders", icon: ShoppingCart, label: "Profit & Loss", bn: "লাভ-ক্ষতি" },
  { titleKey: "cro", url: "/admin/cro", icon: Target },
  { titleKey: "dashboard", url: "/admin/competitor-spy", icon: Eye, label: "Ads Spy" },
  { titleKey: "dashboard", url: "/admin/job-search", icon: Briefcase, label: "Job Search" },
  { titleKey: "dashboard", url: "/admin/product-research", icon: Sparkles, label: "Product Research" },
  { titleKey: "dashboard", url: "/admin/marketing-planner", icon: Target, label: "Marketing Planner" },
  { titleKey: "dashboard", url: "/admin/proposals", icon: FileSignature, label: "Proposals" },
  { titleKey: "aiInsights", url: "/admin/insights", icon: Lightbulb },
  { titleKey: "dashboard", url: "/admin/clients", icon: Building2, label: "Clients" },
  { titleKey: "team", url: "/admin/team/members", icon: Users },
  { titleKey: "tasks", url: "/admin/team/tasks", icon: ListTodo, label: "Team Tasks" },
];

const navGroups = [
  { id: "media", label: "Media Buying", bn: "মিডিয়া বায়িং", icon: Megaphone, paths: ["/admin/ads", "/admin/auditor", "/admin/social-leads", "/admin/social-media", "/admin/competitor-spy", "/admin/cro", "/admin/insights", "/admin/product-research"] },
  { id: "clients", label: "Client Management", bn: "ক্লায়েন্ট ম্যানেজমেন্ট", icon: Building2, paths: ["/admin/clients", "/admin/marketing-planner", "/admin/proposals"] },
  { id: "team", label: "Team", bn: "টিম", icon: Users, paths: ["/admin/team/members", "/admin/team/tasks"] },
  { id: "outreach", label: "Outreach", bn: "আউটরিচ", icon: Send, paths: ["/admin/linkedin-tracker", "/admin/progress", "/admin/job-search"] },
];
const groupedPaths = new Set(navGroups.flatMap((group) => group.paths));
const remainingNav = mainNav.filter((item) => !groupedPaths.has(item.url));

const bottomNav: { titleKey: TranslationKey; url: string; icon: any }[] = [
  { titleKey: "signalRules", url: "/admin/settings/signal-rules", icon: Zap },
  { titleKey: "settings", url: "/admin/settings", icon: Settings },
];

export function AppSidebar() {
  const { state, setOpen } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const currentPath = location.pathname;
  const { t, lang } = useLanguage();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const isActive = (path: string) =>
    path === "/admin" ? currentPath === "/admin" : currentPath === path || currentPath.startsWith(`${path}/`);

  useEffect(() => {
    const activeGroup = navGroups.find((group) => group.paths.some((path) => currentPath === path || currentPath.startsWith(`${path}/`)));
    if (activeGroup) setOpenGroups((previous) => ({ ...previous, [activeGroup.id]: true }));
  }, [currentPath]);

  const renderItem = (item: (typeof mainNav)[number]) => (
    <SidebarMenuItem key={item.url}>
      <SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.label ?? t(item.titleKey)}>
        <NavLink to={item.url} end={item.url === "/admin"} className="flex items-center gap-2" activeClassName="bg-sidebar-accent text-sidebar-primary font-medium">
          <item.icon className="h-4 w-4 shrink-0" />
          {!collapsed && <span>{lang === "bn" ? item.bn ?? item.label ?? t(item.titleKey) : item.label ?? t(item.titleKey)}</span>}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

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
              {remainingNav.filter((item) => item.url === "/admin").map(renderItem)}
              {navGroups.map((group) => {
                const active = group.paths.some(isActive);
                const open = openGroups[group.id] ?? active;
                const label = lang === "bn" ? group.bn : group.label;
                return (
                  <Collapsible key={group.id} asChild open={!collapsed && open} onOpenChange={(next) => {
                    if (collapsed) { setOpen(true); setOpenGroups((previous) => ({ ...previous, [group.id]: true })); }
                    else setOpenGroups((previous) => ({ ...previous, [group.id]: next }));
                  }}>
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton isActive={active} tooltip={label} aria-label={label}>
                          <group.icon className="h-4 w-4 shrink-0" />
                          {!collapsed && <><span className="flex-1">{label}</span><ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-180")} /></>}
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="ml-4 border-l border-sidebar-border pl-2 pt-1">
                          <SidebarMenu>
                            {group.paths.map((path) => mainNav.find((item) => item.url === path)).filter((item): item is (typeof mainNav)[number] => Boolean(item)).map(renderItem)}
                          </SidebarMenu>
                        </div>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                );
              })}
              {remainingNav.filter((item) => item.url !== "/admin").map(renderItem)}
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
