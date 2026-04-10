import { Input } from "@/components/ui/input";
import { useProfitSettings, ProfitSettings } from "@/hooks/useProfitSettings";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  totalSpend: number;
  confirmedOrders: number;
}

export function ProfitCalculator({ totalSpend, confirmedOrders }: Props) {
  const { settings, save, loading } = useProfitSettings();

  if (loading) return <Skeleton className="h-[300px] rounded-xl" />;

  const adCostPerOrder = confirmedOrders > 0 ? totalSpend / confirmedOrders : 0;
  const profitPerOrder =
    settings.sale_price - settings.product_price - settings.delivery_charge
    - adCostPerOrder - settings.return_charge - settings.damage_cost;
  const totalProfit = profitPerOrder * confirmedOrders;
  const margin = settings.sale_price > 0 ? (profitPerOrder / settings.sale_price) * 100 : 0;

  const update = (field: keyof ProfitSettings, val: string) => {
    save({ ...settings, [field]: Number(val) || 0 });
  };

  const fmt = (n: number) => "৳" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

  const rows: { label: string; field?: keyof ProfitSettings; auto?: number; sign: string }[] = [
    { label: "Sale Price", field: "sale_price", sign: "" },
    { label: "Product Price", field: "product_price", sign: "−" },
    { label: "Delivery Charge", field: "delivery_charge", sign: "−" },
    { label: "Ad Cost (per order)", auto: adCostPerOrder, sign: "−" },
    { label: "Return Charge", field: "return_charge", sign: "−" },
    { label: "Damage Cost", field: "damage_cost", sign: "−" },
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-5" style={{ borderTopWidth: "3px", borderTopColor: "#16a34a" }}>
      <h3 className="text-sm font-semibold mb-4">Profit Calculator</h3>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-3">
            <span className="w-5 text-center text-muted-foreground font-mono text-sm">{row.sign}</span>
            <span className="flex-1 text-sm text-muted-foreground">{row.label}</span>
            {row.field ? (
              <div className="relative w-32">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">৳</span>
                <Input
                  type="number"
                  className="pl-7 h-8 text-sm"
                  value={settings[row.field] || ""}
                  onChange={(e) => update(row.field!, e.target.value)}
                />
              </div>
            ) : (
              <div className="w-32 h-8 rounded-md border border-input bg-muted/50 flex items-center px-3 text-sm font-medium">
                {fmt(row.auto || 0)}
              </div>
            )}
          </div>
        ))}

        <div className="border-t border-border pt-3 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Profit per order</span>
            <span className={`font-bold ${profitPerOrder >= 0 ? "text-green-600" : "text-red-500"}`}>
              {fmt(profitPerOrder)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium">Total Profit ({confirmedOrders} orders)</span>
            <span className={`font-bold ${totalProfit >= 0 ? "text-green-600" : "text-red-500"}`}>
              {fmt(totalProfit)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium">Profit Margin</span>
            <span className={`font-bold ${margin >= 0 ? "text-green-600" : "text-red-500"}`}>
              {margin.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
