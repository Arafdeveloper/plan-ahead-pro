import { useEffect, useState } from "react";
import { useProfitSettings } from "@/hooks/useProfitSettings";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/LanguageContext";
import { useDateRange } from "@/contexts/DateRangeContext";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Calculator, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export function ProfitBreakdown() {
  const { settings, loading, wsId } = useProfitSettings();
  const { t, formatCurrency } = useLanguage();
  const { from, to } = useDateRange();

  const [adData, setAdData] = useState({ totalRevenue: 0, totalSpend: 0, totalConversions: 0 });
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!wsId) return;
    let cancelled = false;
    async function fetchData() {
      setDataLoading(true);
      const since = format(from, "yyyy-MM-dd");
      const until = format(to, "yyyy-MM-dd");

      const { data: metrics } = await supabase
        .from("ad_metrics")
        .select("spend, revenue, conversions")
        .eq("workspace_id", wsId)
        .eq("level", "campaign")
        .gte("date", since)
        .lte("date", until);

      if (cancelled) return;

      const rows = metrics || [];
      const totalRevenue = rows.reduce((s, r) => s + Number(r.revenue || 0), 0);
      const totalSpend = rows.reduce((s, r) => s + Number(r.spend || 0), 0);
      const totalConversions = rows.reduce((s, r) => s + Number(r.conversions || 0), 0);

      setAdData({ totalRevenue, totalSpend, totalConversions });
      setDataLoading(false);
    }
    fetchData();
    return () => { cancelled = true; };
  }, [wsId, from, to]);

  if (loading || dataLoading) return <Skeleton className="h-[300px] rounded-2xl" />;

  const { totalRevenue, totalSpend: adSpend, totalConversions } = adData;
  const totalSales = totalConversions;
  const costPerSale = totalSales > 0 ? adSpend / totalSales : 0;

  const avgSaleValue = totalRevenue / Math.max(totalSales, 1);
  const productCost = totalRevenue * (settings.product_price / 100);
  const cancelCost = totalSales * (settings.cancel_rate / 100) * avgSaleValue;
  const deliveryCost = totalSales * settings.delivery_charge;
  const returnCost = totalSales * (settings.return_rate / 100) * avgSaleValue;
  const damageCost = totalSales * (settings.damage_rate / 100) * avgSaleValue;
  const netProfit = totalRevenue - productCost - cancelCost - deliveryCost - returnCost - adSpend - damageCost;
  const margin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  const profitPerSale = totalSales > 0 ? netProfit / totalSales : 0;

  const rows = [
    { label: t("totalSaleAmount"), value: totalRevenue, sign: "" },
    { label: `${t("productCost")} (${settings.product_price}%)`, value: productCost, sign: "−" },
    { label: `${t("cancelLoss")} (${settings.cancel_rate}%)`, value: cancelCost, sign: "−" },
    { label: t("deliveryCost"), value: deliveryCost, sign: "−" },
    { label: `${t("returnLoss")} (${settings.return_rate}%)`, value: returnCost, sign: "−" },
    { label: `${t("adCost")} (${t("auto")})`, value: adSpend, sign: "−" },
    { label: `${t("damageLoss")} (${settings.damage_rate}%)`, value: damageCost, sign: "−" },
  ];

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Calculator className="h-4 w-4 text-primary" />
          {t("profitBreakdown")}
        </h3>
        <Link
          to="/admin/settings/signal-rules"
          className="text-xs text-primary hover:underline flex items-center gap-1"
        >
          {t("settings")} <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="space-y-2.5">
        {rows.map((row, i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="w-4 text-center text-muted-foreground font-mono text-xs">{row.sign}</span>
            <span className="flex-1 text-sm text-muted-foreground">{row.label}</span>
            <span className="text-sm font-medium">{formatCurrency(row.value)}</span>
          </div>
        ))}

        <div className="border-t border-border pt-3 space-y-2">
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
            <span className={`font-bold ${profitPerSale >= 0 ? "text-green-500" : "text-red-500"}`}>
              {formatCurrency(profitPerSale)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
