import {
  LayoutDashboard,
  BarChart3,
  ShoppingCart,
  MousePointerClick,
  Lightbulb,
  Users,
  Settings,
  MessageSquare,
  Zap,
  Target,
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

const mainNav: { titleKey: TranslationKey; url: string; icon: any }[] = [
  { titleKey: "dashboard", url: "/", icon: LayoutDashboard },
  { titleKey: "ads", url: "/ads", icon: BarChart3 },
  { titleKey: "socialLeads", url: "/social-leads", icon: MessageSquare },
  { titleKey: "orders", url: "/orders", icon: ShoppingCart },
  { titleKey: "adOptimizer", url: "/ad-optimizer", icon: Target },
  { titleKey: "cro", url: "/landing-pages", icon: MousePointerClick },
  { titleKey: "aiInsights", url: "/insights", icon: Lightbulb },
  { titleKey: "team", url: "/leads", icon: Users },
];

const bottomNav: { titleKey: TranslationKey; url: string; icon: any }[] = [
  { titleKey: "signalRules", url: "/settings/signal-rules", icon: Zap },
  { titleKey: "settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const currentPath = location.pathname;
  const { t } = useLanguage();

  const isActive = (path: string) =>
    path === "/" ? currentPath === "/" : currentPath.startsWith(path);

  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="pt-4">
        <div className="flex items-center gap-2 px-4 pb-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground font-bold text-sm">
            A
          </div>
          {!collapsed && (
            <span className="text-lg font-bold text-sidebar-primary-foreground">
              Adliq
            </span>
          )}
        </div>

        <SidebarGroup>
          <SidebarGroupLabel>{t("menu")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNav.map((item) => (
                <SidebarMenuItem key={item.titleKey}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={t(item.titleKey)}
                  >
                    <NavLink
                      to={item.url}
                      end={item.url === "/"}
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
