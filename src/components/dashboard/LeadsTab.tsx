import { useState } from "react";
import { Users, MessageCircle, Phone, FileText, Target, Trophy, ShoppingBag } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { ThemedMetricCard } from "./ThemedMetricCard";
import { GoalsSection } from "./GoalsSection";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import type { TabMetrics, ChartDay, CampaignInsight } from "@/hooks/useGoalBasedDashboard";
import type { Goal } from "@/hooks/useDashboardGoals";

interface Props {
  metrics: TabMetrics;
  chartData: ChartDay[];
  campaigns: CampaignInsight[];
  goals: Goal[];
  onAddGoal: (g: Omit<Goal, "id">) => void;
  onDeleteGoal: (id: string) => void;
}

export function LeadsTab({ metrics, chartData, campaigns, goals, onAddGoal, onDeleteGoal }: Props) {
  const [targetCpl, setTargetCpl] = useState(300);
  const { t, formatCurrency, currencySymbol } = useLanguage();

  const fmt = formatCurrency;

  const sourcePie = [
    { name: "WhatsApp", value: metrics.whatsappLeads, color: "#25d366" },
    { name: "Message", value: metrics.messageLeads, color: "#7c3aed" },
    { name: "Form", value: metrics.formLeads, color: "#0891b2" },
  ].filter(d => d.value > 0);

  const currentValues: Record<string, number> = {
    total_leads: metrics.totalLeads,
    whatsapp_leads: metrics.whatsappLeads,
    message_leads: metrics.messageLeads,
    cost_per_lead: metrics.costPerLead,
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <ThemedMetricCard label={t("totalLeads")} value={metrics.totalLeads.toString()} icon={Users} colorTheme="purple" iconLabel="L" progressPercent={70} />
        <ThemedMetricCard label={t("whatsappLeads")} value={metrics.whatsappLeads.toString()} icon={Phone} colorTheme="teal" iconLabel="W" progressPercent={65} />
        <ThemedMetricCard label={t("messageLeads")} value={metrics.messageLeads.toString()} icon={MessageCircle} colorTheme="pink" iconLabel="M" progressPercent={55} />
        <ThemedMetricCard label="Message Order" value={metrics.messageOrders.toString()} icon={ShoppingBag} colorTheme="green" iconLabel="MO" progressPercent={60} />
        <ThemedMetricCard label={t("formLeads")} value={metrics.formLeads.toString()} icon={FileText} colorTheme="blue" progressPercent={40} />
        <ThemedMetricCard label={t("costPerLead")} value={fmt(metrics.costPerLead)} icon={Target} colorTheme="red" iconLabel="CPL" subtitle={`↑ Target ${fmt(100)}`} progressPercent={28} />
        <ThemedMetricCard label={t("bestCplCampaign")} value={metrics.bestCplCampaign.slice(0, 15)} icon={Trophy} colorTheme="cyan" subtitle={metrics.bestCplValue > 0 ? fmt(metrics.bestCplValue) : undefined} progressPercent={90} />
      </div>

      {/* CPL Target section */}
      <div className="rounded-xl border border-border bg-card p-5" style={{ borderTopWidth: "3px", borderTopColor: "#d97706" }}>
        <div className="flex items-center gap-3 mb-4">
          <span className="text-sm font-semibold">{t("myTargetCpl")}:</span>
          <div className="relative w-28">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{currencySymbol}</span>
            <Input type="number" className="pl-7 h-8 text-sm" value={targetCpl} onChange={(e) => setTargetCpl(Number(e.target.value) || 0)} />
          </div>
        </div>
        <div className="space-y-2">
          {campaigns.filter(c => c.cpl > 0).slice(0, 5).map((c, i) => {
            const status = c.cpl < targetCpl * 0.8 ? "below" : c.cpl > targetCpl * 1.2 ? "above" : "near";
            return (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="truncate max-w-[200px]">{c.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{fmt(c.cpl)} CPL</span>
                  <span className={cn("text-xs font-medium", status === "below" ? "text-green-600" : status === "above" ? "text-red-500" : "text-yellow-600")}>
                    {status === "below" ? `🟢 ${t("below")}` : status === "above" ? `🔴 ${t("above")}` : `🟡 ${t("near")}`} {t("target")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <GoalsSection tab="leads" goals={goals} currentValues={currentValues} onAdd={onAddGoal} onDelete={onDeleteGoal} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("leadSources")}</h4>
          {sourcePie.length === 0 ? (
            <div className="flex items-center justify-center h-[250px] text-sm text-muted-foreground">No leads data</div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={sourcePie} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {sourcePie.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("cplTrend")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${currencySymbol}${currencySymbol === "$" ? (v/125).toFixed(0) : v}`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="cpl" stroke="#7c3aed" strokeWidth={2} dot={{ r: 3 }} name="CPL" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
