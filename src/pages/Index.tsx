import { useState, useCallback } from "react";
import { CsvUploadZone } from "@/components/dashboard/CsvUploadZone";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { AiSignalBar } from "@/components/dashboard/AiSignalBar";
import { PlatformTabs } from "@/components/dashboard/PlatformTabs";
import { SpendRevenueChart } from "@/components/dashboard/SpendRevenueChart";
import { RoasBarViz } from "@/components/dashboard/RoasBarViz";
import { CampaignTable } from "@/components/dashboard/CampaignTable";
import type { ParsedCampaign } from "@/lib/csv-parser";

function getSignalInfo(value: number, thresholds: [number, number], labels: [string, string, string]): { signal: "green" | "amber" | "red"; label: string } {
  if (value >= thresholds[1]) return { signal: "green", label: labels[0] };
  if (value >= thresholds[0]) return { signal: "amber", label: labels[1] };
  return { signal: "red", label: labels[2] };
}

const Index = () => {
  const [allData, setAllData] = useState<ParsedCampaign[]>(() => {
    const stored = sessionStorage.getItem("adliq_csv_data");
    return stored ? JSON.parse(stored) : [];
  });
  const [activePlatform, setActivePlatform] = useState("All");

  const handleDataParsed = useCallback((data: ParsedCampaign[]) => {
    setAllData(data);
    sessionStorage.setItem("adliq_csv_data", JSON.stringify(data));
    setActivePlatform("All");
  }, []);

  const filteredData = activePlatform === "All" ? allData : allData.filter((d) => d.platform === activePlatform);
  const platforms = [...new Set(allData.map((d) => d.platform))];

  if (allData.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Upload your ads data to get instant analytics.</p>
        </div>
        <CsvUploadZone onDataParsed={handleDataParsed} />
      </div>
    );
  }

  const totalSpend = filteredData.reduce((s, d) => s + d.spend, 0);
  const totalRevenue = filteredData.reduce((s, d) => s + d.revenue, 0);
  const totalConversions = filteredData.reduce((s, d) => s + d.conversions, 0);
  const avgRoas = totalSpend > 0 ? totalRevenue / totalSpend : 0;
  const avgCtr = filteredData.length > 0 ? filteredData.reduce((s, d) => s + d.ctr, 0) / filteredData.length : 0;

  const roasInfo = getSignalInfo(avgRoas, [1.5, 3], ["Excellent", "Healthy", "Poor"]);
  const ctrInfo = getSignalInfo(avgCtr, [1, 2], ["Strong", "Average", "Low"]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">{allData.length} campaigns loaded</p>
        </div>
        <CsvUploadZone onDataParsed={handleDataParsed} compact />
      </div>

      <AiSignalBar data={filteredData} />

      <PlatformTabs platforms={platforms} active={activePlatform} onChange={setActivePlatform} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard label="Total Spend" value={totalSpend} format="currency" signal="blue" signalLabel="Budget" delay={0} />
        <MetricCard label="Avg ROAS" value={avgRoas} format="multiplier" signal={roasInfo.signal} signalLabel={roasInfo.label} delay={50} />
        <MetricCard label="Avg CPA" value={filteredData.length > 0 ? filteredData.reduce((s, d) => s + d.cpa, 0) / filteredData.length : 0} format="currency" signal={filteredData.length > 0 && filteredData.reduce((s, d) => s + d.cpa, 0) / filteredData.length < 20 ? "green" : filteredData.reduce((s, d) => s + d.cpa, 0) / filteredData.length < 40 ? "amber" : "red"} signalLabel={filteredData.reduce((s, d) => s + d.cpa, 0) / filteredData.length < 20 ? "Low" : filteredData.reduce((s, d) => s + d.cpa, 0) / filteredData.length < 40 ? "Moderate" : "High"} delay={100} />
        <MetricCard label="Avg CTR" value={avgCtr} format="percent" signal={ctrInfo.signal} signalLabel={ctrInfo.label} delay={150} />
        <MetricCard label="Total Conversions" value={totalConversions} format="number" signal="green" signalLabel="Results" delay={200} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SpendRevenueChart data={filteredData} />
        <RoasBarViz data={filteredData} />
      </div>

      <CampaignTable data={filteredData} />
    </div>
  );
};

export default Index;
