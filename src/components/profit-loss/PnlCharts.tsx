import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { convertBdt, type DailyPnl, type PnlTotals } from "@/lib/profit-loss";

const DONUT_COLORS = [
  "#7c3aed",
  "#0891b2",
  "#16a34a",
  "#d97706",
  "#dc2626",
  "#db2777",
  "#0f766e",
  "#4f46e5",
  "#64748b",
];

interface PnlChartsProps {
  totals: PnlTotals;
  currency: "BDT" | "USD";
  rate: number;
  lang: "en" | "bn";
}

export function PnlCharts({ totals, currency, rate, lang }: PnlChartsProps) {
  const sym = currency === "BDT" ? "৳" : "$";
  const fmtVal = (bdt: number) => {
    const val = convertBdt(bdt, currency, rate);
    return `${sym}${val.toLocaleString("en-US", { maximumFractionDigits: currency === "BDT" ? 0 : 2 })}`;
  };

  const dailyData = totals.days.map((d: DailyPnl) => ({
    date: d.date.slice(5),
    revenue: Number(convertBdt(d.revenue, currency, rate).toFixed(2)),
    totalCost: Number(convertBdt(d.totalCost, currency, rate).toFixed(2)),
    netProfit: Number(convertBdt(d.netProfit, currency, rate).toFixed(2)),
    adSpend: Number(convertBdt(d.adSpend, currency, rate).toFixed(2)),
    returnRatePct: Number(d.returnRatePct.toFixed(1)),
    roas: Number(d.roas.toFixed(2)),
  }));

  const costDonutData = totals.costsByCategory
    .filter((c) => c.value > 0)
    .map((c) => ({
      name: c.category,
      value: Number(convertBdt(c.value, currency, rate).toFixed(2)),
      pct: totals.totalCost > 0 ? ((c.value / totals.totalCost) * 100).toFixed(1) : "0",
    }));

  const orderStatusData = [
    { name: lang === "bn" ? "ডেলিভারড" : "Delivered", value: totals.deliveredOrders, color: "#16a34a" },
    { name: lang === "bn" ? "রিটার্নড" : "Returned", value: totals.returnedOrders, color: "#f59e0b" },
    { name: lang === "bn" ? "বাতিল" : "Cancelled", value: totals.cancelledOrders, color: "#dc2626" },
  ].filter((d) => d.value > 0);

  const highReturnWarning = totals.returnRatePct > 20;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* 1. Revenue vs Total Cost vs Net Profit */}
      <Card className="border-violet-500/20 bg-card/80 p-4 lg:col-span-2">
        <h3 className="mb-3 text-sm font-semibold">
          {lang === "bn" ? "আয় বনাম মোট খরচ বনাম নিট লাভ (দৈনিক)" : "Revenue vs Total Cost vs Net Profit (Daily)"}
        </h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(val: number) => `${sym}${val.toLocaleString("en-US")}`} />
              <Legend />
              <Bar dataKey="revenue" name={lang === "bn" ? "আয়" : "Revenue"} fill="#7c3aed" radius={[4, 4, 0, 0]} />
              <Bar dataKey="totalCost" name={lang === "bn" ? "মোট খরচ" : "Total Cost"} fill="#f59e0b" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="netProfit" name={lang === "bn" ? "নিট লাভ" : "Net Profit"} stroke="#16a34a" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* 2. Cost breakdown donut */}
      <Card className="border-violet-500/20 bg-card/80 p-4">
        <h3 className="mb-3 text-sm font-semibold">
          {lang === "bn" ? "খরচের বিভাজন (%)" : "Cost Breakdown (% of Total Cost)"}
        </h3>
        {costDonutData.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
            {lang === "bn" ? "কোনো খরচের তথ্য নেই" : "No cost data for this period"}
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={costDonutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {costDonutData.map((entry, idx) => (
                    <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number, name: string, item: { payload?: { pct?: string } }) => [`${sym}${val.toLocaleString("en-US")} (${item?.payload?.pct ?? 0}%)`, name]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 3. Order status donut */}
      <Card className="border-violet-500/20 bg-card/80 p-4">
        <h3 className="mb-3 text-sm font-semibold">
          {lang === "bn" ? "অর্ডার স্ট্যাটাস বিভাজন" : "Order Status Breakdown"}
        </h3>
        {orderStatusData.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
            {lang === "bn" ? "কোনো অর্ডার নেই" : "No courier orders for this period"}
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={orderStatusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {orderStatusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 4. Profit trend line (loss days in red) */}
      <Card className="border-violet-500/20 bg-card/80 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">
            {lang === "bn" ? "লাভের প্রবণতা (দৈনিক)" : "Profit Trend (Loss Days in Red)"}
          </h3>
          <span className="text-xs text-muted-foreground">
            {lang === "bn" ? "মোট:" : "Net:"} {fmtVal(totals.netProfit)}
          </span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <ReferenceLine y={0} stroke="#64748b" strokeDasharray="4 4" />
              <Tooltip formatter={(val: number) => `${sym}${val.toLocaleString("en-US")}`} />
              <Line
                type="monotone"
                dataKey="netProfit"
                name={lang === "bn" ? "নিট লাভ" : "Net Profit"}
                stroke="#7c3aed"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (cx == null || cy == null) return <g />;
                  const isLoss = Number(payload?.netProfit ?? 0) < 0;
                  return (
                    <circle
                      key={`dot-${payload?.date}`}
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill={isLoss ? "#dc2626" : "#16a34a"}
                      stroke="#fff"
                      strokeWidth={1}
                    />
                  );
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* 5. Ad spend vs Revenue (ROAS on real delivered revenue) */}
      <Card className="border-violet-500/20 bg-card/80 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">
            {lang === "bn" ? "বিজ্ঞাপন খরচ বনাম আয় (বাস্তব ROAS)" : "Ad Spend vs Delivered Revenue (Real ROAS)"}
          </h3>
          <Badge variant="outline" className="border-violet-500/40 text-violet-400">
            ROAS {totals.roas.toFixed(2)}x
          </Badge>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar yAxisId="left" dataKey="adSpend" name={lang === "bn" ? "বিজ্ঞাপন খরচ" : "Ad Spend"} fill="#0891b2" radius={[4, 4, 0, 0]} />
              <Bar yAxisId="left" dataKey="revenue" name={lang === "bn" ? "আয়" : "Revenue"} fill="#7c3aed" radius={[4, 4, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="roas" name="ROAS (x)" stroke="#16a34a" strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* 6. Return rate trend line with warning above 20% */}
      <Card className="border-violet-500/20 bg-card/80 p-4 lg:col-span-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            {lang === "bn" ? "রিটার্ন রেট প্রবণতা (%)" : "Return Rate Trend (%)"}
          </h3>
          {highReturnWarning && (
            <Badge variant="destructive" className="gap-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              {lang === "bn"
                ? `সতর্কতা: রিটার্ন রেট ${totals.returnRatePct.toFixed(1)}% (>20%)`
                : `Warning: Return rate ${totals.returnRatePct.toFixed(1)}% (>20% threshold)`}
            </Badge>
          )}
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} unit="%" />
              <ReferenceLine y={20} stroke="#dc2626" strokeDasharray="4 4" label={{ value: "20%", fill: "#dc2626", fontSize: 11 }} />
              <Tooltip formatter={(val: number) => `${val}%`} />
              <Line type="monotone" dataKey="returnRatePct" name={lang === "bn" ? "রিটার্ন রেট %" : "Return Rate %"} stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
