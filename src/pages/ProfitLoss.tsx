import { useEffect, useMemo, useState } from "react";
import { addDays, differenceInCalendarDays, endOfDay, endOfMonth, format, startOfDay, startOfMonth, subDays, subMonths } from "date-fns";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { AlertCircle, ArrowDownRight, ArrowUpRight, CalendarDays, Download, FileSpreadsheet, Plus, Settings2, Wallet } from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { AddBusinessCostDialog } from "@/components/profit-loss/AddBusinessCostDialog";
import { useCourierConnections } from "@/hooks/useCourierConnections";
import { usePnlData } from "@/hooks/usePnlData";
import { calculatePnl, convertBdt, periodChange } from "@/lib/profit-loss";
import { useLanguage } from "@/contexts/LanguageContext";
import { toast } from "sonner";

type Preset = "today" | "7d" | "30d" | "month" | "last-month" | "custom";
const CHART_COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];
const presetOptions: { id: Preset; en: string; bn: string }[] = [
  { id: "today", en: "Today", bn: "আজ" },
  { id: "7d", en: "7 days", bn: "৭ দিন" },
  { id: "30d", en: "30 days", bn: "৩০ দিন" },
  { id: "month", en: "This month", bn: "এই মাস" },
  { id: "last-month", en: "Last month", bn: "গত মাস" },
  { id: "custom", en: "Custom", bn: "নির্বাচিত" },
];

export default function ProfitLoss() {
  const { lang } = useLanguage();
  const isBn = lang === "bn";
  const today = new Date();
  const [preset, setPreset] = useState<Preset>("month");
  const [from, setFrom] = useState(startOfMonth(today));
  const [to, setTo] = useState(endOfDay(today));
  const [currency, setCurrency] = useState<"BDT" | "USD">("BDT");
  const [addCostOpen, setAddCostOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rateInput, setRateInput] = useState("");
  const [feeInput, setFeeInput] = useState("0");
  const [savingSettings, setSavingSettings] = useState(false);
  const { connections } = useCourierConnections();

  useEffect(() => {
    const saved = window.localStorage.getItem("adliq_pnl_currency");
    if (saved === "USD" || saved === "BDT") setCurrency(saved);
  }, []);

  useEffect(() => {
    const monthKey = format(from, "yyyy-MM");
    setRateInput(String(Number(pnl.preferences.monthly_rate_overrides?.[monthKey]) || ""));
    setFeeInput(String(Number(pnl.preferences.ad_cost_extra_pct) || 0));
  }, [from]);

  const duration = Math.max(1, differenceInCalendarDays(to, from) + 1);
  const previousTo = endOfDay(subDays(startOfDay(from), 1));
  const previousFrom = startOfDay(subDays(previousTo, duration - 1));
  const pnl = usePnlData(from, to, previousFrom);

  const current = useMemo(() => calculatePnl({
    from, to, orders: pnl.orders, costs: pnl.costs, adSpend: pnl.adSpend,
    usdToBdtByDay: pnl.usdToBdtByDay, adCostExtraPct: pnl.preferences.ad_cost_extra_pct,
  }), [from, to, pnl.orders, pnl.costs, pnl.adSpend, pnl.usdToBdtByDay, pnl.preferences.ad_cost_extra_pct]);
  const previous = useMemo(() => calculatePnl({
    from: previousFrom, to: previousTo, orders: pnl.orders, costs: pnl.costs, adSpend: pnl.adSpend,
    usdToBdtByDay: pnl.usdToBdtByDay, adCostExtraPct: pnl.preferences.ad_cost_extra_pct,
  }), [previousFrom, previousTo, pnl.orders, pnl.costs, pnl.adSpend, pnl.usdToBdtByDay, pnl.preferences.ad_cost_extra_pct]);

  const displayRate = useMemo(() => {
    const todayKey = format(new Date(), "yyyy-MM-dd");
    if (pnl.usdToBdtByDay[todayKey] > 0) return pnl.usdToBdtByDay[todayKey];
    const latest = [...pnl.rates].sort((a, b) => b.rate_date.localeCompare(a.rate_date))[0];
    return Number(latest?.usd_to_bdt) || 0;
  }, [pnl.usdToBdtByDay, pnl.rates]);

  const showMoney = (value: number) => {
    if (currency === "USD" && displayRate <= 0) return isBn ? "রেট দরকার" : "Rate needed";
    const converted = convertBdt(value, currency, displayRate);
    const formatted = converted.toLocaleString(isBn ? "bn-BD" : "en-US", { maximumFractionDigits: 0 });
    return `${currency === "BDT" ? "৳" : "$"}${formatted}`;
  };

  const chartValue = (value: number) => currency === "USD" && displayRate > 0 ? value / displayRate : value;

  const setRange = (next: Preset) => {
    setPreset(next);
    const now = new Date();
    if (next === "today") { setFrom(startOfDay(now)); setTo(endOfDay(now)); }
    if (next === "7d") { setFrom(startOfDay(subDays(now, 6))); setTo(endOfDay(now)); }
    if (next === "30d") { setFrom(startOfDay(subDays(now, 29))); setTo(endOfDay(now)); }
    if (next === "month") { setFrom(startOfMonth(now)); setTo(endOfDay(now)); }
    if (next === "last-month") {
      const last = subMonths(now, 1);
      setFrom(startOfMonth(last));
      setTo(endOfDay(endOfMonth(last)));
    }
  };

  const changeCurrency = (next: "BDT" | "USD") => {
    setCurrency(next);
    window.localStorage.setItem("adliq_pnl_currency", next);
  };

  const saveSettings = async () => {
    const rate = Number(rateInput);
    const extra = Number(feeInput);
    if (rateInput && (!Number.isFinite(rate) || rate <= 0)) return toast.error("Enter a valid exchange rate");
    if (!Number.isFinite(extra) || extra < 0 || extra > 100) return toast.error("Ad cost extra must be between 0 and 100%");
    const monthKey = format(from, "yyyy-MM");
    const monthly = { ...pnl.preferences.monthly_rate_overrides };
    if (rateInput) monthly[monthKey] = rate;
    else delete monthly[monthKey];
    setSavingSettings(true);
    const result = await pnl.savePreferences({ monthly_rate_overrides: monthly, ad_cost_extra_pct: extra });
    setSavingSettings(false);
    if (result.error) return toast.error("Settings could not be saved");
    toast.success("Profit & Loss settings saved");
    setSettingsOpen(false);
    await pnl.reload();
  };

  const exportCsv = () => {
    const rows = [
      ["Date", "Orders", "Delivered", "Returned", "Cancelled", "Revenue (BDT)", "Ad spend (BDT)", "Total cost (BDT)", "Net profit (BDT)"],
      ...current.days.map((day) => [day.date, day.orders, day.delivered, day.returned, day.cancelled, day.revenue, day.adSpend, day.totalCost, day.netProfit]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `adliq-profit-loss-${format(from, "yyyy-MM-dd")}-${format(to, "yyyy-MM-dd")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const document = new jsPDF();
    document.setFontSize(16);
    document.text("AdliQ — Profit & Loss", 14, 18);
    document.setFontSize(10);
    document.text(`${format(from, "MMM d, yyyy")} – ${format(to, "MMM d, yyyy")}`, 14, 25);
    autoTable(document, {
      startY: 32,
      head: [["Date", "Orders", "Delivered", "Revenue (BDT)", "Total cost (BDT)", "Net profit (BDT)"]],
      body: current.days.map((day) => [day.date, day.orders, day.delivered, day.revenue.toFixed(2), day.totalCost.toFixed(2), day.netProfit.toFixed(2)]),
    });
    document.save(`adliq-profit-loss-${format(from, "yyyy-MM-dd")}.pdf`);
  };

  const changeLabel = (now: number, before: number) => {
    const delta = periodChange(now, before);
    if (delta === null) return isBn ? "আগের সময়ে ডেটা নেই" : "No previous data";
    const Icon = delta >= 0 ? ArrowUpRight : ArrowDownRight;
    return <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground"><Icon className="h-3.5 w-3.5" />{Math.abs(delta).toFixed(1)}% {isBn ? "আগের সময়ের তুলনায়" : "vs previous"}</span>;
  };

  const metrics = [
    { label: isBn ? "মোট অর্ডার" : "Total orders", value: current.totalOrders, previous: previous.totalOrders, icon: CalendarDays, color: "border-l-chart-1" },
    { label: isBn ? "ডেলিভার হয়েছে" : "Delivered", value: current.deliveredOrders, previous: previous.deliveredOrders, icon: Wallet, color: "border-l-chart-2" },
    { label: isBn ? "ফেরত" : "Returned", value: current.returnedOrders, previous: previous.returnedOrders, icon: ArrowDownRight, color: "border-l-chart-4" },
    { label: isBn ? "বাতিল" : "Cancelled", value: current.cancelledOrders, previous: previous.cancelledOrders, icon: AlertCircle, color: "border-l-chart-5" },
    { label: isBn ? "আয়" : "Revenue", value: current.revenue, previous: previous.revenue, icon: ArrowUpRight, color: "border-l-chart-2", money: true },
    { label: isBn ? "মোট বিনিয়োগ" : "Total invested", value: current.totalCost, previous: previous.totalCost, icon: Wallet, color: "border-l-chart-3", money: true },
    { label: isBn ? "নিট লাভ / ক্ষতি" : "Net profit / loss", value: current.netProfit, previous: previous.netProfit, icon: current.netProfit >= 0 ? ArrowUpRight : ArrowDownRight, color: current.netProfit >= 0 ? "border-l-chart-2" : "border-l-destructive", money: true, strong: true },
    { label: "ROI", value: current.roiPct, previous: previous.roiPct, icon: ArrowUpRight, color: "border-l-chart-1", percent: true },
  ];

  const health = current.netProfit > 0 ? (isBn ? "লাভ হচ্ছে" : "Profitable") : current.netProfit === 0 ? (isBn ? "ব্রেক-ইভেন" : "Break-even") : (isBn ? "ক্ষতি হচ্ছে" : "Loss");
  const returnCost = current.costsByCategory.find((item) => item.category === "Return charges")?.value ?? 0;
  const costCardNames = ["Ad spend", "Product cost", "Packaging", "Delivery", "Return charges", "COD fees", "Office rent", "Employee salary", "Damage charge", "Software/tools", "Other"];
  const costLookup = new Map(current.costsByCategory.map((row) => [row.category.toLowerCase(), row.value]));
  const costChart = current.costsByCategory.filter((row) => row.value > 0);
  const statusChart = [
    { name: isBn ? "ডেলিভারি" : "Delivered", value: current.deliveredOrders },
    { name: isBn ? "ফেরত" : "Returned", value: current.returnedOrders },
    { name: isBn ? "বাতিল" : "Cancelled", value: current.cancelledOrders },
  ].filter((row) => row.value > 0);
  const lastSync = connections.map((row) => row.last_synced_at).filter((value): value is string => Boolean(value)).sort().at(-1);

  if (pnl.loading) return <div className="space-y-5"><Skeleton className="h-24" /><Skeleton className="h-44" /><Skeleton className="h-72" /></div>;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary"><Wallet className="h-5 w-5" /></div>
            <div>
              <h1 className="text-2xl font-bold">{isBn ? "লাভ-ক্ষতি" : "Profit & Loss"}</h1>
              <p className="text-sm text-muted-foreground">{isBn ? "কুরিয়ার, বিজ্ঞাপন ও ব্যবসার খরচ এক রিপোর্টে" : "Courier revenue, ad spend and operating costs in one report"}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-border p-1" aria-label={isBn ? "প্রদর্শন মুদ্রা" : "Display currency"}>
            {(["BDT", "USD"] as const).map((value) => (
              <Button key={value} variant={currency === value ? "default" : "ghost"} size="sm" onClick={() => changeCurrency(value)}>{value === "BDT" ? "৳ BDT" : "$ USD"}</Button>
            ))}
          </div>
          <Button variant="outline" onClick={() => setSettingsOpen(true)}><Settings2 className="mr-2 h-4 w-4" />{isBn ? "রেট ও ফি" : "Rates & fees"}</Button>
          <Button onClick={() => setAddCostOpen(true)}><Plus className="mr-2 h-4 w-4" />{isBn ? "খরচ যোগ" : "Add cost"}</Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label={isBn ? "তারিখের পরিসর" : "Date range"}>
          {presetOptions.map((option) => (
            <Button key={option.id} size="sm" variant={preset === option.id ? "secondary" : "ghost"} onClick={() => setRange(option.id)}>{isBn ? option.bn : option.en}</Button>
          ))}
        </div>
        {preset === "custom" && (
          <div className="flex items-center gap-2">
            <Input aria-label="Start date" type="date" className="w-36" value={format(from, "yyyy-MM-dd")} onChange={(event) => { setPreset("custom"); setFrom(startOfDay(new Date(`${event.target.value}T00:00:00`))); }} />
            <span className="text-muted-foreground">–</span>
            <Input aria-label="End date" type="date" className="w-36" value={format(to, "yyyy-MM-dd")} onChange={(event) => { setPreset("custom"); setTo(endOfDay(new Date(`${event.target.value}T00:00:00`))); }} />
          </div>
        )}
        <div className="text-sm text-muted-foreground">{format(from, "MMM d, yyyy")} – {format(to, "MMM d, yyyy")}</div>
      </div>

      {pnl.error && <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><span>{pnl.error}</span><Button variant="outline" size="sm" onClick={() => void pnl.reload()}>{isBn ? "আবার চেষ্টা" : "Retry"}</Button></div>}

      <Card className="rounded-md border-l-4 border-l-primary p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase text-muted-foreground">{isBn ? "ব্যবসার অবস্থা" : "Business health"}</p>
            <div className="mt-1 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-primary" /><h2 className="text-lg font-semibold">{health}</h2></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={exportCsv}><FileSpreadsheet className="mr-2 h-4 w-4" />CSV</Button>
            <Button variant="outline" size="sm" onClick={exportPdf}><Download className="mr-2 h-4 w-4" />PDF</Button>
            <Button variant="outline" size="sm" asChild><a href="/admin/settings">{isBn ? "কুরিয়ার সেটিংস" : "Courier settings"}</a></Button>
          </div>
        </div>
        <div className="mt-3 grid gap-2 text-sm text-muted-foreground md:grid-cols-3">
          <p>{current.returnRatePct > 20 ? (isBn ? `সতর্কতা: রিটার্ন রেট ${current.returnRatePct.toFixed(1)}%; রিটার্ন চার্জ ${showMoney(returnCost)}।` : `Return rate is ${current.returnRatePct.toFixed(1)}%, with ${showMoney(returnCost)} in return charges.`) : (isBn ? `রিটার্ন রেট ${current.returnRatePct.toFixed(1)}%` : `Return rate is ${current.returnRatePct.toFixed(1)}%`)}</p>
          <p>{current.revenue > 0 ? (isBn ? `বিজ্ঞাপন খরচ আয়ের ${(current.adSpend / current.revenue * 100).toFixed(1)}%।` : `Ad cost is ${(current.adSpend / current.revenue * 100).toFixed(1)}% of revenue.`) : (isBn ? "বিজ্ঞাপন খরচের অনুপাত দেখাতে বিক্রির তথ্য দরকার।" : "Revenue is needed to compare ad cost share.")}</p>
          <p>{previous.revenue > 0 ? (isBn ? `আগের সময়ের তুলনায় লাভের মার্জিন ${Math.abs(current.marginPct - previous.marginPct).toFixed(1)} পয়েন্ট ${current.marginPct >= previous.marginPct ? "বেড়েছে" : "কমেছে"}।` : `Profit margin ${Math.abs(current.marginPct - previous.marginPct).toFixed(1)} points ${current.marginPct >= previous.marginPct ? "higher" : "lower"} than the previous period.`) : (isBn ? "আগের সময়ে তুলনার জন্য ডেটা নেই।" : "No previous-period margin data yet.")}</p>
        </div>
        {lastSync ? <p className="mt-3 text-xs text-muted-foreground">{isBn ? "সর্বশেষ sync:" : "Last synced:"} {new Date(lastSync).toLocaleString(isBn ? "bn-BD" : "en-US")}</p> : <p className="mt-3 text-xs text-muted-foreground">{isBn ? "কুরিয়ার সংযুক্ত নয়" : "No courier sync yet"}</p>}
        {current.missingRateDays.length > 0 && <p className="mt-2 text-xs text-destructive">{isBn ? `${current.missingRateDays.length} দিনের বিজ্ঞাপন খরচের জন্য exchange rate নেই।` : `Exchange rates are missing for ad spend on ${current.missingRateDays.length} day(s).`}</p>}
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => {
          const value = metric.money ? showMoney(metric.value) : metric.percent ? `${metric.value.toFixed(1)}%` : metric.value.toLocaleString(isBn ? "bn-BD" : "en-US");
          return (
            <Card key={metric.label} className={`rounded-md border-l-4 p-4 ${metric.color}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">{metric.label}</p>
                <metric.icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className={`mt-2 text-2xl font-semibold ${metric.strong ? (current.netProfit >= 0 ? "text-primary" : "text-destructive") : ""}`}>{value}</p>
              <div className="mt-1">{changeLabel(metric.value, metric.previous)}</div>
            </Card>
          );
        })}
      </div>

      <Card className="rounded-md p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{isBn ? "অর্ডার ফানেল" : "Order funnel"}</h2><span className="text-xs text-muted-foreground">{current.totalOrders.toLocaleString()} {isBn ? "মোট" : "total"}</span></div>
        <div className="grid gap-2 sm:grid-cols-4">
          {[
            { label: isBn ? "সব অর্ডার" : "All orders", value: current.totalOrders, rate: 100 },
            { label: isBn ? "ডেলিভারি" : "Delivered", value: current.deliveredOrders, rate: current.totalOrders ? current.deliveredOrders / current.totalOrders * 100 : 0 },
            { label: isBn ? "ফেরত" : "Returned", value: current.returnedOrders, rate: current.totalOrders ? current.returnedOrders / current.totalOrders * 100 : 0 },
            { label: isBn ? "বাতিল" : "Cancelled", value: current.cancelledOrders, rate: current.totalOrders ? current.cancelledOrders / current.totalOrders * 100 : 0 },
          ].map((item) => <div key={item.label} className="border-l-2 border-primary/40 pl-3"><p className="text-xs text-muted-foreground">{item.label}</p><p className="text-xl font-semibold">{item.value.toLocaleString()}</p><p className="text-xs text-muted-foreground">{item.rate.toFixed(1)}%</p></div>)}
        </div>
      </Card>

      <section aria-labelledby="cost-breakdown-heading">
        <div className="mb-3 flex items-center justify-between"><h2 id="cost-breakdown-heading" className="font-semibold">{isBn ? "খরচের বিস্তারিত" : "Cost breakdown"}</h2><span className="text-sm text-muted-foreground">{showMoney(current.totalCost)}</span></div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          {costCardNames.map((name, index) => {
            const value = costLookup.get(name.toLowerCase()) ?? 0;
            return <Card key={name} className="rounded-md border-t-2 p-3" style={{ borderTopColor: CHART_COLORS[index % CHART_COLORS.length] }}><p className="text-xs text-muted-foreground">{name}</p><p className="mt-1 font-semibold">{showMoney(value)}</p></Card>;
          })}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title={isBn ? "আয় বনাম খরচ বনাম নিট লাভ" : "Revenue vs total cost vs net profit"}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={current.days} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tickFormatter={(value: string) => value.slice(5)} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tickFormatter={(value: number) => `${Math.round(chartValue(value) / 1000)}k`} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip formatter={(value: number) => showMoney(value)} labelFormatter={(value) => String(value)} />
              <Legend />
              <Bar dataKey="revenue" name={isBn ? "আয়" : "Revenue"} fill={CHART_COLORS[1]} radius={[3, 3, 0, 0]} />
              <Bar dataKey="totalCost" name={isBn ? "মোট খরচ" : "Total cost"} fill={CHART_COLORS[3]} radius={[3, 3, 0, 0]} />
              <Line dataKey="netProfit" name={isBn ? "নিট লাভ" : "Net profit"} stroke={CHART_COLORS[0]} strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title={isBn ? "খরচের ভাগ" : "Cost breakdown mix"}>
          {costChart.length === 0 ? <EmptyChart text={isBn ? "এখনো কোনো খরচ নেই" : "No costs recorded yet"} /> : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={costChart} dataKey="value" nameKey="category" innerRadius="55%" outerRadius="82%" paddingAngle={2}>
                {costChart.map((entry, index) => <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
              </Pie><Tooltip formatter={(value: number) => showMoney(value)} /><Legend /></PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
        <ChartCard title={isBn ? "অর্ডার স্ট্যাটাস" : "Order status"}>
          {statusChart.length === 0 ? <EmptyChart text={isBn ? "এখনো কুরিয়ার অর্ডার নেই" : "No courier orders yet"} /> : (
            <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusChart} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="82%" paddingAngle={3}>
              {statusChart.map((entry, index) => <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
            </Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>
          )}
        </ChartCard>
        <ChartCard title={isBn ? "লাভের প্রবণতা" : "Profit trend"}>
          <ResponsiveContainer width="100%" height="100%"><LineChart data={current.days} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" /><XAxis dataKey="date" tickFormatter={(value: string) => value.slice(5)} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <YAxis tickFormatter={(value: number) => `${Math.round(chartValue(value) / 1000)}k`} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} /><Tooltip formatter={(value: number) => showMoney(value)} /><ReferenceLine y={0} stroke="hsl(var(--border))" />
            <Line dataKey="netProfit" name={isBn ? "নিট লাভ" : "Net profit"} stroke={CHART_COLORS[2]} strokeWidth={2} dot={false} />
          </LineChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title={isBn ? "বিজ্ঞাপন খরচ বনাম আয়" : "Ad spend vs revenue"}>
          <ResponsiveContainer width="100%" height="100%"><ComposedChart data={current.days} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" /><XAxis dataKey="date" tickFormatter={(value: string) => value.slice(5)} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <YAxis tickFormatter={(value: number) => `${Math.round(chartValue(value) / 1000)}k`} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} /><Tooltip formatter={(value: number) => showMoney(value)} /><Legend />
            <Bar dataKey="adSpend" name={isBn ? "বিজ্ঞাপন" : "Ad spend"} fill={CHART_COLORS[0]} radius={[3, 3, 0, 0]} /><Line dataKey="revenue" name={isBn ? "আয়" : "Revenue"} stroke={CHART_COLORS[1]} strokeWidth={2} dot={false} />
          </ComposedChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title={isBn ? "রিটার্ন রেট ট্রেন্ড" : "Return-rate trend"}>
          <ResponsiveContainer width="100%" height="100%"><LineChart data={current.days.map((day) => ({ date: day.date, rate: day.orders > 0 ? day.returned / day.orders * 100 : 0 }))} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" /><XAxis dataKey="date" tickFormatter={(value: string) => value.slice(5)} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <YAxis unit="%" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} /><Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} /><ReferenceLine y={20} stroke="hsl(var(--destructive))" strokeDasharray="4 4" />
            <Line dataKey="rate" name={isBn ? "রিটার্ন রেট" : "Return rate"} stroke={CHART_COLORS[3]} strokeWidth={2} dot={false} />
          </LineChart></ResponsiveContainer>
        </ChartCard>
      </div>

      <Card className="overflow-hidden rounded-md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div><h2 className="font-semibold">{isBn ? "দিনভিত্তিক রিপোর্ট" : "Daily report"}</h2><p className="text-xs text-muted-foreground">{isBn ? "নির্বাচিত সময়ের অর্ডার, আয়, খরচ ও লাভ" : "Orders, revenue, costs and profit for the selected period"}</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={exportCsv}><FileSpreadsheet className="mr-2 h-4 w-4" />CSV</Button><Button variant="outline" size="sm" onClick={exportPdf}><Download className="mr-2 h-4 w-4" />PDF</Button></div></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>{["Date", "Orders", "Delivered", "Revenue", "Ad spend", "Costs", "Net profit"].map((heading) => <th key={heading} className="px-4 py-3 font-medium">{heading}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {[...current.days].reverse().map((day) => <tr key={day.date} className="hover:bg-muted/30"><td className="px-4 py-3">{format(new Date(`${day.date}T00:00:00`), "MMM d, yyyy")}</td><td className="px-4 py-3">{day.orders}</td><td className="px-4 py-3">{day.delivered}</td><td className="px-4 py-3">{showMoney(day.revenue)}</td><td className="px-4 py-3">{showMoney(day.adSpend)}</td><td className="px-4 py-3">{showMoney(day.totalCost)}</td><td className={`px-4 py-3 font-medium ${day.netProfit >= 0 ? "text-primary" : "text-destructive"}`}>{showMoney(day.netProfit)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Card>

      {current.totalOrders === 0 && current.adSpend === 0 && current.totalCost === 0 && (
        <div className="rounded-md border border-dashed border-border p-5 text-sm text-muted-foreground">{isBn ? "এই সময়ে রিপোর্টের কোনো ডেটা নেই। কুরিয়ার সেটিংসে সংযোগ দিন অথবা ব্যবসার খরচ যোগ করুন।" : "There is no report data for this period. Connect a courier or add a business cost."}</div>
      )}

      <AddBusinessCostDialog open={addCostOpen} onOpenChange={setAddCostOpen} workspaceId={pnl.workspaceId} ratesByDate={pnl.usdToBdtByDay} onCreated={() => void pnl.reload()} />
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{isBn ? "মুদ্রা ও বিজ্ঞাপন ফি" : "Currency and ad fees"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label htmlFor="monthly-rate">{isBn ? `${format(from, "MMMM yyyy")} মাসের 1 USD = BDT` : `1 USD = BDT for ${format(from, "MMMM yyyy")}`}</Label><Input id="monthly-rate" type="number" min="0" step="0.01" value={rateInput} onChange={(event) => setRateInput(event.target.value)} placeholder={displayRate > 0 ? String(displayRate) : ""} /><p className="text-xs text-muted-foreground">{isBn ? "খালি রাখলে daily rate ব্যবহার হবে।" : "Leave empty to use the cached daily rate."}</p></div>
            <div className="space-y-2"><Label htmlFor="ad-extra">{isBn ? "বিজ্ঞাপন খরচ অতিরিক্ত (%)" : "Ad cost extra (%)"}</Label><Input id="ad-extra" type="number" min="0" max="100" step="0.1" value={feeInput} onChange={(event) => setFeeInput(event.target.value)} /><p className="text-xs text-muted-foreground">{isBn ? "কার্ড ফি ও VAT যোগ করতে ব্যবহার করুন।" : "Use this for card fees or VAT added to ad spend."}</p></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setSettingsOpen(false)}>{isBn ? "বাতিল" : "Cancel"}</Button><Button onClick={saveSettings} disabled={savingSettings}>{savingSettings ? (isBn ? "সংরক্ষণ হচ্ছে…" : "Saving…") : (isBn ? "সংরক্ষণ" : "Save")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <Card className="rounded-md p-4"><h2 className="mb-3 font-semibold">{title}</h2><div className="h-64 min-w-0">{children}</div></Card>;
}

function EmptyChart({ text }: { text: string }) {
  return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">{text}</div>;
}