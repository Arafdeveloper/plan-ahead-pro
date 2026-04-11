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

  const [orderData, setOrderData] = useState({ totalRevenue: 0, totalOrders: 0, confirmedOrders: 0 });
  const [adSpend, setAdSpend] = useState(0);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!wsId) return;
    let cancelled = false;
    async function fetchData() {
      setDataLoading(true);
      const since = format(from, "yyyy-MM-dd");
      const until = format(to, "yyyy-MM-dd");

      const [ordersRes, metricsRes] = await Promise.all([
        supabase.from("orders").select("revenue, status").eq("workspace_id", wsId).gte("date", since).lte("date", until),
        supabase.from("ad_metrics").select("spend").eq("workspace_id", wsId).gte("date", since).lte("date", until),
      ]);

      if (cancelled) return;

      const allOrders = ordersRes.data || [];
      const totalRevenue = allOrders.reduce((s, o) => s + Number(o.revenue || 0), 0);
      const totalOrders = allOrders.length;
      const confirmedOrders = allOrders.filter(o => o.status === "paid" || o.status === "confirmed").length;

      setOrderData({ totalRevenue, totalOrders, confirmedOrders });
      setAdSpend((metricsRes.data || []).reduce((s, m) => s + Number(m.spend || 0), 0));
      setDataLoading(false);
    }
    fetchData();
    return () => { cancelled = true; };
  }, [wsId, from, to]);

  if (loading || dataLoading) return <Skeleton className="h-[300px] rounded-2xl" />;

  const { totalRevenue, totalOrders, confirmedOrders } = orderData;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const cancelCost = totalOrders * (settings.cancel_rate / 100) * avgOrderValue;
  const deliveryCost = confirmedOrders * settings.delivery_charge;
  const returnCost = confirmedOrders * (settings.return_rate / 100) * avgOrderValue;
  const damageCost = confirmedOrders * (settings.damage_rate / 100) * avgOrderValue;
  const netProfit = totalRevenue - cancelCost - deliveryCost - returnCost - adSpend - damageCost;
  const margin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  const profitPerOrder = confirmedOrders > 0 ? netProfit / confirmedOrders : 0;

  const rows = [
    { label: t("totalSaleAmount"), value: totalRevenue, sign: "" },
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
          to="/settings/signal-rules"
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
            <span className={`font-bold ${profitPerOrder >= 0 ? "text-green-500" : "text-red-500"}`}>
              {formatCurrency(profitPerOrder)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
