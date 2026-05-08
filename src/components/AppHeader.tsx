import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { useDesignVariant, type DesignVariant } from "@/contexts/DesignVariantContext";
import { useDateRange } from "@/contexts/DateRangeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, User, Moon, Sun, Bell, CalendarIcon, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import type { DateRange } from "react-day-picker";

const VARIANT_OPTIONS: { value: DesignVariant; label: string }[] = [
  { value: "border", label: "Border" },
  { value: "filled", label: "Filled" },
  { value: "glow", label: "Glow" },
];

export function AppHeader() {
  const { user, signOut } = useAuth();
  const { isDark, toggleDark, variant, setVariant } = useDesignVariant();
  const { from, to, setRange } = useDateRange();
  const { lang, toggleLang, t } = useLanguage();

  const PRESETS = [
    { label: t("today"), days: 0 },
    { label: t("last7Days"), days: 6 },
    { label: t("last14Days"), days: 13 },
    { label: t("last30Days"), days: 29 },
    { label: t("last90Days"), days: 89 },
  ];

  const fullName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "User";
  const initials = fullName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handleSelect = (range: DateRange | undefined) => {
    if (range?.from) {
      setRange(range.from, range.to || range.from);
    }
  };

  const handlePreset = (days: number) => {
    const now = new Date();
    setRange(startOfDay(subDays(now, days)), endOfDay(now));
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background px-4">
      <div className="flex items-center gap-3">
        <SidebarTrigger />
        <img src="/adliq-logo.png" alt="Adliq" className="hidden h-7 w-auto object-contain sm:inline-block" />
      </div>

      <div className="flex items-center gap-2">
        {/* Date range picker */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="hidden gap-1.5 text-xs md:flex">
              <CalendarIcon className="h-3.5 w-3.5" />
              {format(from, "MMM d")} – {format(to, "MMM d, yyyy")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <div className="flex">
              <div className="border-r border-border p-2 space-y-1">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => handlePreset(p.days)}
                    className="block w-full rounded-md px-3 py-1.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <Calendar
                mode="range"
                selected={{ from, to }}
                onSelect={handleSelect}
                numberOfMonths={2}
                disabled={(date) => date > new Date()}
                className={cn("p-3 pointer-events-auto")}
              />
            </div>
          </PopoverContent>
        </Popover>

        {/* Design variant toggle */}
        <div className="hidden items-center gap-0.5 rounded-lg bg-muted p-0.5 sm:flex">
          {VARIANT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setVariant(opt.value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                variant === opt.value
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Language Toggle */}
        <button
          onClick={toggleLang}
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Globe className="h-3.5 w-3.5" />
          {lang === "en" ? "EN" : "বাং"}
        </button>

        {/* Notifications */}
        <button className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <Bell className="h-4 w-4" />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive" />
        </button>

        {/* Day/Night mode toggle */}
        <button
          onClick={toggleDark}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200"
          style={{
            border: "1.5px solid #7c3aed",
            color: "#7c3aed",
            background: "transparent",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#7c3aed";
            e.currentTarget.style.color = "#fff";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "#7c3aed";
          }}
        >
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          {isDark ? "☀ Day Mode" : "🌙 Night Mode"}
        </button>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem className="gap-2 text-muted-foreground" disabled>
              <User className="h-4 w-4" />
              {user?.email}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2 text-destructive" onClick={signOut}>
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
