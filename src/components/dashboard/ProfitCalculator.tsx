import { Input } from "@/components/ui/input";
import { useProfitSettings, ProfitSettings } from "@/hooks/useProfitSettings";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/LanguageContext";

interface Props {
  totalSpend: number;
  totalOrders: number;
  confirmedOrders: number;
  totalRevenue: number;
}

export function ProfitCalculator({ totalSpend, totalOrders, confirmedOrders, totalRevenue }: Props) {
  const { settings, save, loading } = useProfitSettings();
  const { t } = useLanguage();

  if (loading) return <Skeleton className="h-[400px] rounded-2xl" />;

  const adCostPerOrder = confirmedOrders > 0 ? totalSpend / confirmedOrders : 0;

  // Calculations based on percentages
  const cancelCost = totalOrders * (settings.cancel_rate / 100) * settings.sale_price;
  const deliveryCost = totalOrders * settings.delivery_charge;
  const returnCost = totalOrders * (settings.return_rate / 100) * settings.sale_price;
  const totalAdCost = adCostPerOrder * confirmedOrders;
  const damageCost = totalOrders * (settings.damage_rate / 100) * settings.sale_price;
  const netProfit = totalRevenue - cancelCost - deliveryCost - returnCost - totalAdCost - damageCost;
  const margin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  const profitPerOrder = confirmedOrders > 0 ? netProfit / confirmedOrders : 0;

  const update = (field: keyof ProfitSettings, val: string) => {
    save({ ...settings, [field]: Number(val) || 0 });
  };

  const fmt = (n: number) => "৳" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

  const inputRows: { label: string; field: keyof ProfitSettings; suffix?: string }[] = [
    { label: t("salePrice"), field: "sale_price" },
    { label: t("cancelRate"), field: "cancel_rate", suffix: "%" },
    { label: t("deliveryCharge"), field: "delivery_charge" },
    { label: t("returnRate"), field: "return_rate", suffix: "%" },
    { label: t("damageRate"), field: "damage_rate", suffix: "%" },
  ];

  const breakdownRows = [
    { label: t("totalSaleAmount"), value: totalRevenue, sign: "" },
    { label: `${t("cancelLoss")} (${settings.cancel_rate}%)`, value: cancelCost, sign: "−" },
    { label: t("deliveryCost"), value: deliveryCost, sign: "−" },
    { label: `${t("returnLoss")} (${settings.return_rate}%)`, value: returnCost, sign: "−" },
    { label: `${t("adCost")} (${t("auto")})`, value: totalAdCost, sign: "−" },
    { label: `${t("damageLoss")} (${settings.damage_rate}%)`, value: damageCost, sign: "−" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Settings */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="text-sm font-semibold mb-5">{t("profitCalculator")}</h3>
        <div className="space-y-4">
          {inputRows.map((row) => (
            <div key={row.field} className="flex items-center gap-3">
              <span className="flex-1 text-sm text-muted-foreground">{row.label}</span>
              <div className="relative w-36">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  {row.suffix === "%" ? "" : "৳"}
                </span>
                <Input
                  type="number"
                  className={`${row.suffix === "%" ? "pl-3 pr-7" : "pl-7"} h-9 text-sm`}
                  value={settings[row.field] || ""}
                  onChange={(e) => update(row.field, e.target.value)}
                />
                {row.suffix === "%" && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
                )}
              </div>
            </div>
          ))}
          {/* Ad Cost auto */}
          <div className="flex items-center gap-3">
            <span className="flex-1 text-sm text-muted-foreground">{t("adCostPerOrder")}</span>
            <div className="w-36 h-9 rounded-md border border-input bg-muted/50 flex items-center px-3 text-sm font-medium">
              {fmt(adCostPerOrder)}
            </div>
          </div>
        </div>
      </div>

      {/* Breakdown */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="text-sm font-semibold mb-5">{t("profitBreakdown")}</h3>
        <div className="space-y-3">
          {breakdownRows.map((row, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-5 text-center text-muted-foreground font-mono text-sm">{row.sign}</span>
              <span className="flex-1 text-sm text-muted-foreground">{row.label}</span>
              <span className="text-sm font-medium">{fmt(row.value)}</span>
            </div>
          ))}

          <div className="border-t border-border pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-semibold">{t("netProfit")}</span>
              <span className={`font-bold text-lg ${netProfit >= 0 ? "text-green-500" : "text-red-500"}`}>
                {fmt(netProfit)}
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
                {fmt(profitPerOrder)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
