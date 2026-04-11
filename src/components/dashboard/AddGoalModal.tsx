import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Goal } from "@/hooks/useDashboardGoals";

const METRIC_OPTIONS: Record<string, { label: string; key: string }[]> = {
  sales: [
    { label: "Revenue Target", key: "revenue" },
    { label: "Confirmed Orders Target", key: "confirmed_orders" },
    { label: "Profit Target", key: "net_profit" },
    { label: "ROAS Target", key: "roas" },
  ],
  leads: [
    { label: "Total Leads Target", key: "total_leads" },
    { label: "WhatsApp Leads Target", key: "whatsapp_leads" },
    { label: "Message Leads Target", key: "message_leads" },
    { label: "Max CPL Target", key: "cost_per_lead" },
  ],
  engagement: [
    { label: "Total Engagements Target", key: "total_engagements" },
    { label: "Page Likes Target", key: "page_likes" },
    { label: "Max CPE Target", key: "cost_per_engagement" },
    { label: "Reach Target", key: "reach" },
  ],
  awareness: [
    { label: "Reach Target", key: "reach" },
    { label: "Max Frequency", key: "frequency" },
    { label: "Max CPM Target", key: "cpm" },
    { label: "Impressions Target", key: "impressions" },
  ],
  traffic: [
    { label: "Link Clicks Target", key: "link_clicks" },
    { label: "Landing Page Views Target", key: "landing_page_views" },
    { label: "Min LPV Rate %", key: "lpv_rate" },
    { label: "Max CPC Target", key: "cpc" },
  ],
};

interface Props {
  tab: string;
  period: string;
  onClose: () => void;
  onAdd: (goal: Omit<Goal, "id">) => void;
}

export function AddGoalModal({ tab, period, onClose, onAdd }: Props) {
  const [metricKey, setMetricKey] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const { t } = useLanguage();

  const options = METRIC_OPTIONS[tab] || [];
  const selected = options.find(o => o.key === metricKey);

  const handleSubmit = () => {
    if (!metricKey || !targetValue) return;
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
    onAdd({
      tab,
      name: selected?.label || metricKey,
      metric_key: metricKey,
      target_value: Number(targetValue),
      period,
      start_date: startDate,
      end_date: endDate,
    });
  };

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("addGoal")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">{t("goalMetric")}</label>
            <Select value={metricKey} onValueChange={setMetricKey}>
              <SelectTrigger><SelectValue placeholder="Select metric..." /></SelectTrigger>
              <SelectContent>
                {options.map(o => (
                  <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">{t("targetValue")}</label>
            <Input
              type="number"
              placeholder="e.g. 500000"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>{t("cancel")}</Button>
            <Button onClick={handleSubmit} disabled={!metricKey || !targetValue}>{t("addGoal")}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
