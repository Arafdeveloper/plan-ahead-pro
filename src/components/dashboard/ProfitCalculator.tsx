import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useProfitSettings, ProfitSettings } from "@/hooks/useProfitSettings";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/LanguageContext";
import { useDateRange } from "@/contexts/DateRangeContext";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { AlertCircle, Save, Check } from "lucide-react";

export function ProfitCalculator() {
  const { settings, save, loading, wsId } = useProfitSettings();
  const { t, formatCurrency, currencySymbol } = useLanguage();
  const { from, to } = useDateRange();

  const [localSettings, setLocalSettings] = useState<ProfitSettings>(settings);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [salesData, setSalesData] = useState({ totalRevenue: 0, totalSales: 0, adSpend: 0 });
  const [dataLoading, setDataLoading] = useState(true);
  const [hasAdConnection, setHasAdConnection] = useState(true);

  useEffect(() => {
    setLocalSettings(settings);
    setDirty(false);
  }, [settings]);

  useEffect(() => {
    if (!wsId) return;
    let cancelled = false;

    async function fetchData() {
      setDataLoading(true);
      const since = format(from, "yyyy-MM-dd");
      const until = format(to, "yyyy-MM-dd");

      const [metricsRes, connRes] = await Promise.all([
        supabase
          .from("ad_metrics")
          .select("spend, revenue, conversions")
          .eq("workspace_id", wsId)
          .eq("level", "campaign")
          .gte("date", since)
          .lte("date", until),
        supabase.from("ad_connections").select("id").eq("workspace_id", wsId).limit(1),
      ]);

      if (cancelled) return;

      const rows = metricsRes.data || [];
      const totalRevenue = rows.reduce((sum, row) => sum + Number(row.revenue || 0), 0);
      const totalSales = rows.reduce((sum, row) => sum + Number(row.conversions || 0), 0);
      const adSpend = rows.reduce((sum, row) => sum + Number(row.spend || 0), 0);

      setSalesData({ totalRevenue, totalSales, adSpend });
      setHasAdConnection((connRes.data || []).length > 0);
      setDataLoading(false);
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [wsId, from, to]);

  if (loading || dataLoading) return <Skeleton className="h-[400px] rounded-2xl" />;

  const { totalRevenue, totalSales, adSpend } = salesData;
  const avgSaleValue = totalSales > 0 ? totalRevenue / totalSales : 0;

  const productCost = totalRevenue * (localSettings.product_price / 100);
  const cancelCost = totalSales * (localSettings.cancel_rate / 100) * avgSaleValue;
  const deliveryCost = totalSales * localSettings.delivery_charge;
  const returnCost = totalSales * (localSettings.return_rate / 100) * avgSaleValue;
  const damageCost = totalSales * (localSettings.damage_rate / 100) * avgSaleValue;
  const netProfit = totalRevenue - productCost - cancelCost - deliveryCost - returnCost - adSpend - damageCost;
  const margin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  const profitPerOrder = totalSales > 0 ? netProfit / totalSales : 0;

  const updateLocal = (field: keyof ProfitSettings, val: string) => {
    setLocalSettings(prev => ({ ...prev, [field]: Number(val) || 0 }));
    setDirty(true);
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    await save(localSettings);
    setSaving(false);
    setDirty(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const inputRows: { label: string; field: keyof ProfitSettings; suffix?: string }[] = [
    { label: t("productPrice"), field: "product_price", suffix: "%" },
    { label: t("deliveryCharge"), field: "delivery_charge" },
    { label: t("cancelRate"), field: "cancel_rate", suffix: "%" },
    { label: t("returnRate"), field: "return_rate", suffix: "%" },
    { label: t("damageRate"), field: "damage_rate", suffix: "%" },
  ];

  const breakdownRows = [
    { label: t("totalSaleAmount"), value: totalRevenue, sign: "" },
    { label: `${t("productCost")} (${localSettings.product_price}%)`, value: productCost, sign: "−" },
    { label: `${t("cancelLoss")} (${localSettings.cancel_rate}%)`, value: cancelCost, sign: "−" },
    { label: t("deliveryCost"), value: deliveryCost, sign: "−" },
    { label: `${t("returnLoss")} (${localSettings.return_rate}%)`, value: returnCost, sign: "−" },
    { label: `${t("adCost")} (${t("auto")})`, value: adSpend, sign: "−" },
    { label: `${t("damageLoss")} (${localSettings.damage_rate}%)`, value: damageCost, sign: "−" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="text-sm font-semibold mb-5">{t("profitCalculator")}</h3>

        {!hasAdConnection && (
          <div className="flex items-center gap-2 mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Connect Facebook Ads to auto-fetch ad spend</span>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex-1 text-sm text-muted-foreground">{t("totalSaleAmount")}</span>
            <div className="w-36 h-9 rounded-md border border-input bg-muted/50 flex items-center px-3 text-sm font-medium">
              {formatCurrency(totalRevenue)}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex-1 text-sm text-muted-foreground">Avg Sale Value</span>
            <div className="w-36 h-9 rounded-md border border-input bg-muted/50 flex items-center px-3 text-sm font-medium">
              {formatCurrency(avgSaleValue)}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex-1 text-sm text-muted-foreground">{t("adSpend")} ({t("auto")})</span>
            <div className="w-36 h-9 rounded-md border border-input bg-muted/50 flex items-center px-3 text-sm font-medium">
              {formatCurrency(adSpend)}
            </div>
          </div>

          <div className="border-t border-border my-2" />

          {inputRows.map((row) => (
            <div key={row.field} className="flex items-center gap-3">
              <span className="flex-1 text-sm text-muted-foreground">{row.label}</span>
              <div className="relative w-36">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  {row.suffix === "%" ? "" : currencySymbol}
                </span>
                <Input
                  type="number"
                  className={`${row.suffix === "%" ? "pl-3 pr-7" : "pl-7"} h-9 text-sm`}
                  value={localSettings[row.field] || ""}
                  onChange={(e) => updateLocal(row.field, e.target.value)}
                />
                {row.suffix === "%" && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
                )}
              </div>
            </div>
          ))}

          <div className="pt-2">
            <Button
              onClick={handleSave}
              disabled={!dirty || saving}
              className="w-full gap-2"
              variant={saved ? "outline" : "default"}
            >
              {saving ? (
                <><Save className="h-4 w-4 animate-spin" /> Saving...</>
              ) : saved ? (
                <><Check className="h-4 w-4 text-green-500" /> Saved!</>
              ) : (
                <><Save className="h-4 w-4" /> {t("save")}</>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="text-sm font-semibold mb-5">{t("profitBreakdown")}</h3>
        <div className="space-y-3">
          {breakdownRows.map((row, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-5 text-center text-muted-foreground font-mono text-sm">{row.sign}</span>
              <span className="flex-1 text-sm text-muted-foreground">{row.label}</span>
              <span className="text-sm font-medium">{formatCurrency(row.value)}</span>
            </div>
          ))}

          <div className="border-t border-border pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-semibold">{t("netProfit")}</span>
              <span className={`font-bold text-lg ${netProfit >= 0 ? "text-green-500" : "text-red-500"}`}>
                {formatCurrency(netProfit)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="font-medium">{t("profitMargin")}</span>
              <span className={`font-bold ${margin >= 0 ? "text-green-500" : "text-red-500"}`}>
                {margin.toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="font-medium">{t("profitPerOrder")}</span>
              <span className={`font-bold ${profitPerOrder >= 0 ? "text-green-500" : "text-red-500"}`}>
                {formatCurrency(profitPerOrder)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
