import { useMemo, useState } from "react";
import {
  endOfDay,
  endOfMonth,
  format,
  formatDistanceToNow,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths,
} from "date-fns";
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarIcon,
  CheckCircle2,
  Coins,
  Download,
  FileSpreadsheet,
  FileText,
  Flame,
  Megaphone,
  Package,
  Percent,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDateRange } from "@/contexts/DateRangeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useDesignVariant } from "@/contexts/DesignVariantContext";
import { usePnlData } from "@/hooks/usePnlData";
import {
  calculateCampaignPnl,
  calculatePnl,
  convertBdt,
  generatePnlInsights,
  periodChange,
  type OrderSourceMode,
} from "@/lib/profit-loss";
import { AddBusinessCostDialog } from "@/components/profit-loss/AddBusinessCostDialog";
import { AddManualWithdrawDialog } from "@/components/profit-loss/AddManualWithdrawDialog";
import { AddStockPurchaseDialog } from "@/components/profit-loss/AddStockPurchaseDialog";
import { CourierSettings } from "@/components/profit-loss/CourierSettings";
import { PnlCharts } from "@/components/profit-loss/PnlCharts";
import { exportPnlCsv, exportPnlPdf } from "@/components/profit-loss/PnlExport";
import { cn } from "@/lib/utils";
import type { DateRange } from "react-day-picker";

type PresetId = "today" | "7d" | "30d" | "this_month" | "last_month" | "custom";

function KpiCard({
  label,
  value,
  sub,
  delta,
  icon: Icon,
  accent,
  isDark,
}: {
  label: string;
  value: string;
  sub?: string;
  delta?: number | null;
  icon: React.ComponentType<{ className?: string }>;
  accent: "purple" | "green" | "red" | "amber" | "blue" | "cyan" | "pink" | "teal";
  isDark: boolean;
}) {
  const palette: Record<typeof accent, string> = {
    purple: isDark
      ? "border-violet-500/40 bg-[#1a1535] hover:border-violet-400 text-violet-100"
      : "border-violet-200 bg-violet-50/60 hover:border-violet-500 text-violet-950",
    green: isDark
      ? "border-emerald-500/40 bg-[#0c1f14] hover:border-emerald-400 text-emerald-100"
      : "border-emerald-200 bg-emerald-50/60 hover:border-emerald-500 text-emerald-950",
    red: isDark
      ? "border-rose-500/40 bg-[#1f0c0c] hover:border-rose-400 text-rose-100"
      : "border-rose-200 bg-rose-50/60 hover:border-rose-500 text-rose-950",
    amber: isDark
      ? "border-amber-500/40 bg-[#1f1a0c] hover:border-amber-400 text-amber-100"
      : "border-amber-200 bg-amber-50/60 hover:border-amber-500 text-amber-950",
    blue: isDark
      ? "border-sky-500/40 bg-[#0c1f2e] hover:border-sky-400 text-sky-100"
      : "border-sky-200 bg-sky-50/60 hover:border-sky-500 text-sky-950",
    cyan: isDark
      ? "border-cyan-500/40 bg-[#0c1c20] hover:border-cyan-400 text-cyan-100"
      : "border-cyan-200 bg-cyan-50/60 hover:border-cyan-500 text-cyan-950",
    pink: isDark
      ? "border-pink-500/40 bg-[#1f0c18] hover:border-pink-400 text-pink-100"
      : "border-pink-200 bg-pink-50/60 hover:border-pink-500 text-pink-950",
    teal: isDark
      ? "border-teal-500/40 bg-[#041f18] hover:border-teal-400 text-teal-100"
      : "border-teal-200 bg-teal-50/60 hover:border-teal-500 text-teal-950",
  };

  return (
    <Card
      className={cn(
        "relative overflow-hidden border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg",
        palette[accent],
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium opacity-80">{label}</span>
        <Icon className="h-4 w-4 shrink-0 opacity-80" />
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight">{value}</div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
        <span className="opacity-70">{sub ?? ""}</span>
        {delta !== undefined && delta !== null && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-semibold",
              delta >= 0 ? "text-emerald-500" : "text-rose-500",
            )}
          >
            {delta >= 0 ? "+" : ""}
            {delta.toFixed(1)}%
          </span>
        )}
      </div>
    </Card>
  );
}

export default function ProfitLoss() {
  const { from, to, setRange } = useDateRange();
  const { lang } = useLanguage();
  const { isDark } = useDesignVariant();
  const {
    workspaceId,
    orders,
    prevOrders,
    costs,
    purchases,
    withdrawals,
    adSpend,
    prevAdSpend,
    prevFrom,
    prevTo,
    usdToBdtByDay,
    activeRate,
    preferences,
    lastSyncedAt,
    syncing,
    loading,
    error,
    reload,
    savePreferences,
    overrideExchangeRate,
    syncCouriers,
    deleteCost,
    deletePurchase,
    deleteWithdrawal,
  } = usePnlData(from, to);

  const [preset, setPreset] = useState<PresetId>("7d");
  const [sourceMode, setSourceMode] = useState<OrderSourceMode>("auto");
  const [addCostOpen, setAddCostOpen] = useState(false);
  const [addPurchaseOpen, setAddPurchaseOpen] = useState(false);
  const [addWithdrawOpen, setAddWithdrawOpen] = useState(false);
  const [courierModalOpen, setCourierModalOpen] = useState(false);
  const [rateDraft, setRateDraft] = useState<string>("");
  const [extraPctDraft, setExtraPctDraft] = useState<string>("");
  const [unitCostDraft, setUnitCostDraft] = useState<string>("");

  const currency = preferences.display_currency;
  const sym = currency === "BDT" ? "৳" : "$";
  const formatMoney = (bdt: number) => {
    const val = convertBdt(bdt, currency, activeRate);
    const abs = Math.abs(val).toLocaleString("en-US", {
      minimumFractionDigits: currency === "USD" ? 2 : 0,
      maximumFractionDigits: currency === "USD" ? 2 : 0,
    });
    return `${val < 0 ? "-" : ""}${sym}${abs}`;
  };

  const totals = useMemo(
    () =>
      calculatePnl({
        from,
        to,
        orders,
        costs,
        adSpend,
        purchases,
        withdrawals,
        sourceMode,
        usdToBdtByDay,
        adCostExtraPct: preferences.ad_cost_extra_pct,
        productCostPerUnit: preferences.product_cost_per_unit,
      }),
    [from, to, orders, costs, adSpend, purchases, withdrawals, sourceMode, usdToBdtByDay, preferences.ad_cost_extra_pct, preferences.product_cost_per_unit],
  );

  const prevTotals = useMemo(
    () =>
      calculatePnl({
        from: prevFrom,
        to: prevTo,
        orders: prevOrders,
        costs,
        adSpend: prevAdSpend,
        purchases,
        withdrawals,
        sourceMode,
        usdToBdtByDay,
        adCostExtraPct: preferences.ad_cost_extra_pct,
        productCostPerUnit: preferences.product_cost_per_unit,
      }),
    [prevFrom, prevTo, prevOrders, costs, prevAdSpend, purchases, withdrawals, sourceMode, usdToBdtByDay, preferences.ad_cost_extra_pct, preferences.product_cost_per_unit],
  );

  const campaignRows = useMemo(
    () =>
      calculateCampaignPnl({
        orders,
        adSpend,
        usdToBdtByDay,
        adCostExtraPct: preferences.ad_cost_extra_pct,
        productCostPerUnit: preferences.product_cost_per_unit,
      }),
    [orders, adSpend, usdToBdtByDay, preferences.ad_cost_extra_pct, preferences.product_cost_per_unit],
  );

  const health = useMemo(
    () => generatePnlInsights(totals, prevTotals, formatMoney, lang),
    [totals, prevTotals, currency, activeRate, lang],
  );

  const returnedOrders = useMemo(
    () => orders.filter((o) => o.status.toLowerCase() === "returned"),
    [orders],
  );

  const existingCategories = useMemo(
    () => [...new Set(costs.map((c) => c.category))],
    [costs],
  );

  const applyPreset = (id: PresetId) => {
    setPreset(id);
    const now = new Date();
    if (id === "today") setRange(startOfDay(now), endOfDay(now));
    else if (id === "7d") setRange(startOfDay(subDays(now, 6)), endOfDay(now));
    else if (id === "30d") setRange(startOfDay(subDays(now, 29)), endOfDay(now));
    else if (id === "this_month") setRange(startOfMonth(now), endOfDay(now));
    else if (id === "last_month") {
      const prev = subMonths(now, 1);
      setRange(startOfMonth(prev), endOfMonth(prev));
    }
  };

  const handleSyncNow = async () => {
    const res = await syncCouriers();
    if (res.error) {
      toast.error(lang === "bn" ? "কুরিয়ার সিঙ্ক ব্যর্থ হয়েছে" : "Courier sync failed");
      return;
    }
    const list = Array.isArray(res.data?.results) ? res.data.results : [];
    const totalSynced = list.reduce((sum: number, item: { synced?: number }) => sum + (item.synced ?? 0), 0);
    toast.success(
      lang === "bn" ? `${totalSynced}টি অর্ডার সিঙ্ক হয়েছে` : `Synced ${totalSynced} orders`,
    );
  };

  const handleSaveRate = async () => {
    const val = Number(rateDraft);
    if (!Number.isFinite(val) || val <= 0) return toast.error("Enter a valid rate");
    const monthKey = format(to, "yyyy-MM");
    await Promise.all([
      overrideExchangeRate(val),
      savePreferences({
        monthly_rate_overrides: {
          ...preferences.monthly_rate_overrides,
          [monthKey]: val,
        },
      }),
    ]);
    setRateDraft("");
    toast.success(`1 USD = ৳${val} saved for ${monthKey}`);
  };

  const handleSaveExtraPct = async () => {
    const val = Number(extraPctDraft);
    if (!Number.isFinite(val) || val < 0) return toast.error("Enter a valid percentage");
    await savePreferences({ ad_cost_extra_pct: val });
    setExtraPctDraft("");
    toast.success(`Ad cost extra ${val}% saved`);
  };

  const handleSaveUnitCost = async () => {
    const val = Number(unitCostDraft);
    if (!Number.isFinite(val) || val < 0) return toast.error("Enter a valid unit cost");
    await savePreferences({ product_cost_per_unit: val });
    setUnitCostDraft("");
    toast.success(`Product cost per unit ৳${val} saved`);
  };

  const fromStr = format(from, "yyyy-MM-dd");
  const toStr = format(to, "yyyy-MM-dd");

  const deliveredPct = totals.totalOrders > 0 ? (totals.deliveredOrders / totals.totalOrders) * 100 : 0;
  const returnedPct = totals.totalOrders > 0 ? (totals.returnedOrders / totals.totalOrders) * 100 : 0;
  const cancelledPct = totals.totalOrders > 0 ? (totals.cancelledOrders / totals.totalOrders) * 100 : 0;

  const costCards = [
    { label: lang === "bn" ? "বিজ্ঞাপন খরচ" : "Ad Spend", val: totals.adSpend, icon: Megaphone, color: "border-violet-500/30 text-violet-400" },
    { label: lang === "bn" ? "প্রোডাক্ট" : "Product", val: totals.productCost, icon: Package, color: "border-sky-500/30 text-sky-400" },
    { label: lang === "bn" ? "প্যাকেজিং" : "Packaging", val: totals.packagingCost, icon: ShoppingBag, color: "border-cyan-500/30 text-cyan-400" },
    { label: lang === "bn" ? "ডেলিভারি" : "Delivery", val: totals.deliveryCost, icon: Truck, color: "border-emerald-500/30 text-emerald-400" },
    { label: lang === "bn" ? "রিটার্ন চার্জ" : "Return Charges", val: totals.returnCost, icon: RotateCcw, color: "border-amber-500/30 text-amber-400" },
    { label: lang === "bn" ? "অফিস" : "Office", val: totals.officeCost, icon: Building2, color: "border-indigo-500/30 text-indigo-400" },
    { label: lang === "bn" ? "কর্মচারী" : "Employee", val: totals.employeeCost, icon: Users, color: "border-teal-500/30 text-teal-400" },
    { label: lang === "bn" ? "ড্যামেজ" : "Damage", val: totals.damageCost, icon: ShieldAlert, color: "border-rose-500/30 text-rose-400" },
    { label: lang === "bn" ? "অন্যান্য" : "Other", val: totals.otherCost + totals.codFeeCost, icon: Coins, color: "border-slate-500/30 text-slate-400" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">
              {lang === "bn" ? "লাভ ও ক্ষতি (Profit & Loss)" : "Profit & Loss"}
            </h1>
            <Badge variant="outline" className="border-violet-500/40 bg-violet-500/10 text-violet-400">
              {lastSyncedAt
                ? `${lang === "bn" ? "সর্বশেষ সিঙ্ক:" : "Last synced:"} ${formatDistanceToNow(new Date(lastSyncedAt), { addSuffix: true })}`
                : lang === "bn"
                  ? "এখনো সিঙ্ক হয়নি"
                  : "Not synced yet"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {lang === "bn"
              ? "কুরিয়ার ডেলিভারি, বিজ্ঞাপন খরচ ও ব্যবসার সব খরচের বাস্তব হিসাব"
              : "Real business profit from courier deliveries, ad spend, and operating costs"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Currency toggle [BDT] [USD] */}
          <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5">
            {(["BDT", "USD"] as const).map((curr) => (
              <button
                key={curr}
                type="button"
                onClick={() => void savePreferences({ display_currency: curr })}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-semibold transition-colors",
                  currency === curr
                    ? "bg-violet-600 text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {curr === "BDT" ? "৳ BDT" : "$ USD"}
              </button>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={() => setCourierModalOpen(true)}>
            <Settings className="mr-1.5 h-3.5 w-3.5" />
            {lang === "bn" ? "কুরিয়ার সেটিংস" : "Courier Settings"}
          </Button>

          <Button variant="outline" size="sm" onClick={() => void handleSyncNow()} disabled={syncing}>
            <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", syncing && "animate-spin")} />
            {lang === "bn" ? "সিঙ্ক করুন" : "Sync Now"}
          </Button>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAddPurchaseOpen(true)}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            {lang === "bn" ? "মাল কেনা" : "Add Purchase"}
          </Button>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAddWithdrawOpen(true)}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            {lang === "bn" ? "ম্যানুয়াল COD" : "Manual COD"}
          </Button>

          <Button
            size="sm"
            className="bg-violet-600 text-white hover:bg-violet-700"
            onClick={() => setAddCostOpen(true)}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            {lang === "bn" ? "খরচ যোগ করুন" : "Add Cost"}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => exportPnlCsv(totals, currency, activeRate, fromStr, toStr)}
          >
            <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
            CSV
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => exportPnlPdf(totals, currency, activeRate, fromStr, toStr)}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            PDF
          </Button>
        </div>
      </div>

      {/* Date Filter + Exchange Rate & Cost Settings Bar */}
      <Card className="border-violet-500/20 bg-card/70 p-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "today", label: lang === "bn" ? "আজ" : "Today" },
                { id: "7d", label: "7d" },
                { id: "30d", label: "30d" },
                { id: "this_month", label: lang === "bn" ? "এই মাস" : "This month" },
                { id: "last_month", label: lang === "bn" ? "গত মাস" : "Last month" },
              ] as { id: PresetId; label: string }[]
            ).map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={preset === item.id ? "default" : "outline"}
                className={preset === item.id ? "bg-violet-600 text-white hover:bg-violet-700" : ""}
                onClick={() => applyPreset(item.id)}
              >
                {item.label}
              </Button>
            ))}

            <Popover>
              <PopoverTrigger asChild>
                <Button size="sm" variant={preset === "custom" ? "default" : "outline"} className="gap-1.5">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  {format(from, "MMM d")} – {format(to, "MMM d")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={{ from, to }}
                  onSelect={(range: DateRange | undefined) => {
                    if (range?.from) {
                      setPreset("custom");
                      setRange(range.from, range.to || range.from);
                    }
                  }}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <Label className="text-xs text-muted-foreground">1 USD = ৳</Label>
              <Input
                type="number"
                placeholder={String(activeRate)}
                value={rateDraft}
                onChange={(e) => setRateDraft(e.target.value)}
                className="h-8 w-20 text-xs"
              />
              <Button size="sm" variant="secondary" className="h-8" onClick={() => void handleSaveRate()}>
                Set
              </Button>
            </div>

            <div className="flex items-center gap-1.5">
              <Label className="text-xs text-muted-foreground">Ad VAT/Fee %</Label>
              <Input
                type="number"
                placeholder={String(preferences.ad_cost_extra_pct)}
                value={extraPctDraft}
                onChange={(e) => setExtraPctDraft(e.target.value)}
                className="h-8 w-16 text-xs"
              />
              <Button size="sm" variant="secondary" className="h-8" onClick={() => void handleSaveExtraPct()}>
                Set
              </Button>
            </div>

            <div className="flex items-center gap-1.5">
              <Label className="text-xs text-muted-foreground">Unit Cost ৳</Label>
              <Input
                type="number"
                placeholder={String(preferences.product_cost_per_unit)}
                value={unitCostDraft}
                onChange={(e) => setUnitCostDraft(e.target.value)}
                className="h-8 w-20 text-xs"
              />
              <Button size="sm" variant="secondary" className="h-8" onClick={() => void handleSaveUnitCost()}>
                Set
              </Button>
            </div>

            <div className="flex items-center gap-1.5">
              <Label className="text-xs text-muted-foreground">
                {lang === "bn" ? "ডেটা সোর্স" : "Source"}
              </Label>
              <Select value={sourceMode} onValueChange={(v) => setSourceMode(v as OrderSourceMode)}>
                <SelectTrigger className="h-8 w-44 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">
                    {lang === "bn" ? "অটো (ডাবল ছাড়া)" : "Auto (No Double-Count)"}
                  </SelectItem>
                  <SelectItem value="courier">
                    {lang === "bn" ? "শুধু কুরিয়ার" : "Courier Only"}
                  </SelectItem>
                  <SelectItem value="manual">
                    {lang === "bn" ? "শুধু ম্যানুয়াল" : "Manual Only"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </Card>

      {error && (
        <Card className="border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </Card>
      )}

      {/* Investment & Stock Summary (Excel-style: Purchases + Ad Spend - Sold COGS = Remaining Investment) */}
      <Card className="border-violet-500/20 bg-card/70 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            {lang === "bn" ? "ইনভেস্টমেন্ট ও স্টক হিসাব (মাল কেনা + বিজ্ঞাপন)" : "Investment & Stock Summary (Purchases + Ads)"}
          </h3>
          <span className="text-xs text-muted-foreground">
            {lang === "bn"
              ? "অবিক্রীত স্টক লোকসান ধরা হয় না — আলাদা বাকি ইনভেস্টমেন্ট হিসেবে দেখায়"
              : "Unsold stock is tracked separately as remaining investment, not counted as loss"}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-md border border-border/60 bg-background/40 p-3">
            <div className="text-xs text-muted-foreground">{lang === "bn" ? "মাল কেনা (Purchases)" : "Stock Purchases"}</div>
            <div className="mt-1 text-lg font-bold">{formatMoney(totals.totalPurchases)}</div>
          </div>
          <div className="rounded-md border border-border/60 bg-background/40 p-3">
            <div className="text-xs text-muted-foreground">{lang === "bn" ? "বিজ্ঞাপন খরচ (Ad Spend)" : "Ad Spend"}</div>
            <div className="mt-1 text-lg font-bold">{formatMoney(totals.adSpend)}</div>
          </div>
          <div className="rounded-md border border-violet-500/30 bg-violet-500/10 p-3">
            <div className="text-xs text-violet-400">{lang === "bn" ? "মোট ইনভেস্টমেন্ট" : "Total Investment"}</div>
            <div className="mt-1 text-lg font-bold">{formatMoney(totals.totalInvestment)}</div>
          </div>
          <div className="rounded-md border border-border/60 bg-background/40 p-3">
            <div className="text-xs text-muted-foreground">{lang === "bn" ? "বিক্রিত পণ্যের কেনা দাম" : "Sold Product COGS"}</div>
            <div className="mt-1 text-lg font-bold">{formatMoney(totals.soldBuyingPrice)}</div>
          </div>
          <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3">
            <div className="text-xs text-amber-400">{lang === "bn" ? "অবশিষ্ট ইনভেস্টমেন্ট / স্টক" : "Remaining Investment"}</div>
            <div className="mt-1 text-lg font-bold">{formatMoney(totals.remainingInvestment)}</div>
          </div>
        </div>
      </Card>

      {/* Business Health Summary Card */}
      <Card
        className={cn(
          "border p-5",
          isDark
            ? "border-violet-500/30 bg-gradient-to-r from-[#1a1535] via-[#131026] to-[#1a1535]"
            : "border-violet-200 bg-gradient-to-r from-violet-50 via-white to-violet-50",
        )}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-violet-500" />
              <h2 className="text-base font-semibold">
                {lang === "bn" ? "ব্যবসার স্বাস্থ্য সারসংক্ষেপ" : "Business Health Summary"}
              </h2>
              <Badge
                className={cn(
                  health.status === "profitable"
                    ? "bg-emerald-600 text-white"
                    : health.status === "break_even"
                      ? "bg-amber-500 text-black"
                      : "bg-rose-600 text-white",
                )}
              >
                {health.status === "profitable"
                  ? lang === "bn" ? "লাভজনক" : "Profitable"
                  : health.status === "break_even"
                    ? lang === "bn" ? "ব্রেক-ইভেন" : "Break-even"
                    : lang === "bn" ? "লোকসান" : "Loss"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {lang === "bn"
                ? `প্রফিট মার্জিন ${totals.marginPct.toFixed(1)}% · অর্ডার প্রতি খরচ ${formatMoney(totals.costPerOrder)} · ব্রেক-ইভেন আয় ${formatMoney(totals.breakEvenRevenue)}`
                : `Profit Margin ${totals.marginPct.toFixed(1)}% · Cost/Order ${formatMoney(totals.costPerOrder)} · Break-even ${formatMoney(totals.breakEvenRevenue)}`}
            </p>
          </div>
          <ul className="space-y-1.5 text-xs md:max-w-xl">
            {health.insights.map((insight) => (
              <li key={insight} className="flex items-start gap-2">
                <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                <span>{insight}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      {/* Top 8 KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={lang === "bn" ? "মোট অর্ডার" : "Total Orders"}
          value={totals.totalOrders.toLocaleString("en-US")}
          delta={periodChange(totals.totalOrders, prevTotals.totalOrders)}
          icon={ShoppingBag}
          accent="purple"
          isDark={isDark}
        />
        <KpiCard
          label={lang === "bn" ? "কনফার্মড / ডেলিভারড" : "Confirmed / Delivered"}
          value={totals.deliveredOrders.toLocaleString("en-US")}
          sub={`${deliveredPct.toFixed(1)}%`}
          delta={periodChange(totals.deliveredOrders, prevTotals.deliveredOrders)}
          icon={CheckCircle2}
          accent="green"
          isDark={isDark}
        />
        <KpiCard
          label={lang === "bn" ? "রিটার্নড" : "Returned"}
          value={totals.returnedOrders.toLocaleString("en-US")}
          sub={`${returnedPct.toFixed(1)}%`}
          delta={periodChange(totals.returnedOrders, prevTotals.returnedOrders)}
          icon={RotateCcw}
          accent="amber"
          isDark={isDark}
        />
        <KpiCard
          label={lang === "bn" ? "বাতিল" : "Cancelled"}
          value={totals.cancelledOrders.toLocaleString("en-US")}
          sub={`${cancelledPct.toFixed(1)}%`}
          delta={periodChange(totals.cancelledOrders, prevTotals.cancelledOrders)}
          icon={XCircle}
          accent="red"
          isDark={isDark}
        />
        <KpiCard
          label={lang === "bn" ? "মোট আয় (ডেলিভারড)" : "Revenue (Delivered COD)"}
          value={formatMoney(totals.revenue)}
          delta={periodChange(totals.revenue, prevTotals.revenue)}
          icon={Wallet}
          accent="blue"
          isDark={isDark}
        />
        <KpiCard
          label={lang === "bn" ? "মোট বিনিয়োগ / খরচ" : "Total Invested"}
          value={formatMoney(totals.totalCost)}
          sub={`${lang === "bn" ? "অর্ডার প্রতি" : "Cost/order"} ${formatMoney(totals.costPerOrder)}`}
          delta={periodChange(totals.totalCost, prevTotals.totalCost)}
          icon={Flame}
          accent="cyan"
          isDark={isDark}
        />
        <KpiCard
          label={lang === "bn" ? "নিট লাভ / ক্ষতি" : "Net Profit / Loss"}
          value={formatMoney(totals.netProfit)}
          sub={`${lang === "bn" ? "মার্জিন" : "Margin"} ${totals.marginPct.toFixed(1)}%`}
          delta={periodChange(totals.netProfit, prevTotals.netProfit)}
          icon={totals.netProfit >= 0 ? TrendingUp : TrendingDown}
          accent={totals.netProfit >= 0 ? "green" : "red"}
          isDark={isDark}
        />
        <KpiCard
          label="ROI %"
          value={`${totals.roiPct.toFixed(1)}%`}
          sub={`ROAS ${totals.roas.toFixed(2)}x`}
          delta={periodChange(totals.roiPct, prevTotals.roiPct)}
          icon={Percent}
          accent="teal"
          isDark={isDark}
        />
      </div>

      {/* Order Funnel Row */}
      <Card className="border-violet-500/20 bg-card/70 p-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {lang === "bn" ? "অর্ডার ফানেল" : "Order Funnel"}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div className="rounded-md border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 font-semibold">
            {lang === "bn" ? "মোট:" : "Total:"} {totals.totalOrders} (100%)
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-semibold text-emerald-500">
            {lang === "bn" ? "ডেলিভারড:" : "Delivered:"} {deliveredPct.toFixed(1)}%
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 font-semibold text-amber-500">
            {lang === "bn" ? "রিটার্নড:" : "Returned:"} {returnedPct.toFixed(1)}%
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 font-semibold text-rose-500">
            {lang === "bn" ? "বাতিল:" : "Cancelled:"} {cancelledPct.toFixed(1)}%
          </div>
        </div>
      </Card>

      {/* Cost Breakdown Cards */}
      <div>
        <h3 className="mb-2.5 text-sm font-semibold text-muted-foreground">
          {lang === "bn" ? "খরচের বিস্তারিত" : "Cost Breakdown"}
        </h3>
        <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
          {costCards.map((c) => (
            <Card key={c.label} className={cn("border bg-card/70 p-3", c.color)}>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="truncate">{c.label}</span>
                <c.icon className="h-3.5 w-3.5 shrink-0" />
              </div>
              <div className="mt-1.5 text-sm font-bold text-foreground">{formatMoney(c.val)}</div>
            </Card>
          ))}
        </div>
      </div>

      {/* Tabbed Views (same URL, no new routes) */}
      <Tabs defaultValue="charts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="charts">
            {lang === "bn" ? "ভিজ্যুয়াল রিপোর্ট" : "Visual Report"}
          </TabsTrigger>
          <TabsTrigger value="daily">
            {lang === "bn" ? "তারিখ-ভিত্তিক টেবিল" : "Date-wise Table"}
          </TabsTrigger>
          <TabsTrigger value="campaigns">
            {lang === "bn" ? "ক্যাম্পেইন ভিত্তিক লাভ" : "Per-Campaign Profit"}
          </TabsTrigger>
          <TabsTrigger value="costs">
            {lang === "bn" ? "ম্যানুয়াল খরচ" : "Manual Costs"} ({costs.length})
          </TabsTrigger>
          <TabsTrigger value="purchases">
            {lang === "bn" ? "মাল কেনা" : "Purchases"} ({purchases.length})
          </TabsTrigger>
          <TabsTrigger value="withdrawals">
            {lang === "bn" ? "ম্যানুয়াল COD" : "Manual COD"} ({withdrawals.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="charts">
          {loading ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">Loading charts…</Card>
          ) : (
            <PnlCharts totals={totals} currency={currency} rate={activeRate} lang={lang} />
          )}
        </TabsContent>

        <TabsContent value="daily">
          <Card className="overflow-hidden border-violet-500/20">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{lang === "bn" ? "তারিখ" : "Date"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "অর্ডার" : "Orders"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "ডেলিভারড" : "Delivered"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "রিটার্নড" : "Returned"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "আয়" : "Revenue"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "বিজ্ঞাপন" : "Ad Spend"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "কুরিয়ার" : "Courier"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "অন্যান্য খরচ" : "Other Costs"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "মোট খরচ" : "Total Cost"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "নিট লাভ" : "Net Profit"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {totals.days.map((d) => (
                  <TableRow key={d.date}>
                    <TableCell className="font-medium">{d.date}</TableCell>
                    <TableCell className="text-right">{d.orders}</TableCell>
                    <TableCell className="text-right text-emerald-500">{d.delivered}</TableCell>
                    <TableCell className="text-right text-amber-500">{d.returned}</TableCell>
                    <TableCell className="text-right font-medium">{formatMoney(d.revenue)}</TableCell>
                    <TableCell className="text-right">{formatMoney(d.adSpend)}</TableCell>
                    <TableCell className="text-right">{formatMoney(d.delivery + d.returns + d.codFees)}</TableCell>
                    <TableCell className="text-right">{formatMoney(d.manualCosts + d.autoProductCost)}</TableCell>
                    <TableCell className="text-right">{formatMoney(d.totalCost)}</TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-semibold",
                        d.netProfit >= 0 ? "text-emerald-500" : "text-rose-500",
                      )}
                    >
                      {formatMoney(d.netProfit)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="campaigns">
          <Card className="overflow-hidden border-violet-500/20">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{lang === "bn" ? "ক্যাম্পেইন" : "Campaign"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "অর্ডার" : "Orders"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "ডেলিভারড" : "Delivered"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "আয়" : "Revenue"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "বিজ্ঞাপন খরচ" : "Ad Spend"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "কুরিয়ার/পণ্য" : "Courier & Product"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "নিট লাভ" : "Net Profit"}</TableHead>
                  <TableHead className="text-right">ROAS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaignRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                      {lang === "bn"
                        ? "ক্যাম্পেইন তথ্য পাওয়া যায়নি (অর্ডারে cmp:<id> বা ad_metrics চেক করুন)"
                        : "No campaign data yet. Tag courier orders with cmp:<campaign_id> to match orders to campaigns."}
                    </TableCell>
                  </TableRow>
                ) : (
                  campaignRows.map((c) => (
                    <TableRow key={c.campaignKey}>
                      <TableCell className="font-medium">{c.campaignName}</TableCell>
                      <TableCell className="text-right">{c.orders}</TableCell>
                      <TableCell className="text-right">{c.delivered}</TableCell>
                      <TableCell className="text-right">{formatMoney(c.revenue)}</TableCell>
                      <TableCell className="text-right">{formatMoney(c.adSpend)}</TableCell>
                      <TableCell className="text-right">{formatMoney(c.courierCost)}</TableCell>
                      <TableCell className={cn("text-right font-semibold", c.netProfit >= 0 ? "text-emerald-500" : "text-rose-500")}>
                        {formatMoney(c.netProfit)}
                      </TableCell>
                      <TableCell className="text-right">{c.roas.toFixed(2)}x</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="costs">
          <Card className="overflow-hidden border-violet-500/20">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{lang === "bn" ? "তারিখ" : "Date"}</TableHead>
                  <TableHead>{lang === "bn" ? "ক্যাটাগরি" : "Category"}</TableHead>
                  <TableHead>{lang === "bn" ? "নোট" : "Note"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "পরিমাণ" : "Amount"}</TableHead>
                  <TableHead className="text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {costs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                      {lang === "bn" ? "কোনো ম্যানুয়াল খরচ যোগ করা হয়নি" : "No manual costs recorded yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  costs.map((cost) => (
                    <TableRow key={cost.id}>
                      <TableCell>{cost.cost_date}</TableCell>
                      <TableCell className="font-medium">
                        {cost.category}
                        {cost.is_recurring && (
                          <Badge variant="secondary" className="ml-2 text-[10px]">Monthly</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {cost.note || (cost.unit_cost ? `${cost.quantity} × ৳${cost.unit_cost}` : "—")}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatMoney(Number(cost.amount_bdt ?? 0))}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Delete cost"
                          onClick={() => void deleteCost(cost.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="purchases">
          <Card className="overflow-hidden border-violet-500/20">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{lang === "bn" ? "তারিখ" : "Date"}</TableHead>
                  <TableHead>{lang === "bn" ? "পণ্য / বিবরণ" : "Description"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "পরিমাণ" : "Qty"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "টাকা" : "Amount"}</TableHead>
                  <TableHead className="text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchases.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                      {lang === "bn" ? "কোনো মাল কেনার হিসাব নেই" : "No stock purchases recorded yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  purchases.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{p.purchase_date}</TableCell>
                      <TableCell className="font-medium">{p.description}</TableCell>
                      <TableCell className="text-right">{p.quantity}</TableCell>
                      <TableCell className="text-right font-semibold">{formatMoney(Number(p.amount_bdt ?? 0))}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" aria-label="Delete purchase" onClick={() => void deletePurchase(p.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="withdrawals">
          <Card className="overflow-hidden border-violet-500/20">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{lang === "bn" ? "তারিখ" : "Date"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "ডেলিভারড" : "Delivered"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "পিস" : "Pieces"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "প্রতি পিস কেনা" : "Unit Cost"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "মোট কেনা" : "Total COGS"}</TableHead>
                  <TableHead className="text-right">{lang === "bn" ? "COD পেয়েছি" : "COD Received"}</TableHead>
                  <TableHead>{lang === "bn" ? "নোট" : "Note"}</TableHead>
                  <TableHead className="text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {withdrawals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                      {lang === "bn" ? "কোনো ম্যানুয়াল COD এন্ট্রি নেই" : "No manual COD entries recorded yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  withdrawals.map((w) => (
                    <TableRow key={w.id}>
                      <TableCell>{w.withdraw_date}</TableCell>
                      <TableCell className="text-right">{w.delivered_orders}</TableCell>
                      <TableCell className="text-right">{w.delivered_pieces}</TableCell>
                      <TableCell className="text-right">{formatMoney(Number(w.buying_price_per_unit ?? 0))}</TableCell>
                      <TableCell className="text-right">{formatMoney(Number(w.total_buying_price ?? 0))}</TableCell>
                      <TableCell className="text-right font-semibold text-emerald-500">{formatMoney(Number(w.cod_received ?? 0))}</TableCell>
                      <TableCell className="text-muted-foreground">{w.note || "—"}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" aria-label="Delete withdrawal" onClick={() => void deleteWithdrawal(w.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      <AddBusinessCostDialog
        open={addCostOpen}
        onOpenChange={setAddCostOpen}
        workspaceId={workspaceId}
        rate={activeRate}
        deliveredCount={totals.deliveredOrders}
        returnedOrders={returnedOrders}
        existingCategories={existingCategories}
        onCreated={() => void reload()}
      />

      <AddStockPurchaseDialog
        open={addPurchaseOpen}
        onOpenChange={setAddPurchaseOpen}
        workspaceId={workspaceId}
        onCreated={() => void reload()}
      />

      <AddManualWithdrawDialog
        open={addWithdrawOpen}
        onOpenChange={setAddWithdrawOpen}
        workspaceId={workspaceId}
        defaultUnitCost={preferences.product_cost_per_unit}
        onCreated={() => void reload()}
      />

      <Dialog open={courierModalOpen} onOpenChange={setCourierModalOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{lang === "bn" ? "কুরিয়ার ইন্টিগ্রেশন" : "Courier Integrations"}</DialogTitle>
          </DialogHeader>
          <CourierSettings />
        </DialogContent>
      </Dialog>
    </div>
  );
}
