import Papa from "papaparse";

export interface ParsedCampaign {
  campaign: string;
  platform: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  ctr: number;
  cpa: number;
  roas: number;
  date?: string;
  signal: "scale" | "pause" | "watch";
}

const COLUMN_ALIASES: Record<string, string[]> = {
  campaign: ["campaign", "campaignname", "adname", "adgroupname"],
  platform: ["platform", "source", "channel", "network"],
  spend: ["spend", "amountspent", "amountspentusd", "cost", "totalcost"],
  impressions: ["impressions", "impr", "views", "reach", "frequency"],
  clicks: ["clicks", "linkclicks", "totalclicks"],
  conversions: ["conversions", "results", "conv", "purchases", "leads", "orderscreated"],
  revenue: ["revenue", "purchasevalue", "value", "conversionvalue", "roasvalue"],
  date: ["date", "day", "reportdate", "reportingperiod", "reportingstarts"],
  cpa: ["costperresults", "costperpurchaseusd", "cpa"],
  ctr: ["ctrall", "ctr"],
  roas: ["purchaseroasreturnonadspend", "purchaseroas", "roas"],
  cpc: ["cpcallusd", "cpccostperlinkclickusd", "cpc"],
};

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z]/g, "");
}

function detectColumn(headers: string[], aliases: string[]): string | null {
  for (const header of headers) {
    const normalized = normalizeKey(header);
    if (aliases.includes(normalized)) return header;
  }
  return null;
}

function detectPlatformFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.includes("facebook") || lower.includes("fb") || lower.includes("meta")) return "Facebook";
  if (lower.includes("google") || lower.includes("adwords")) return "Google";
  if (lower.includes("tiktok") || lower.includes("tt")) return "TikTok";
  return "Unknown";
}

export function classifySignal(roas: number, ctr: number, cpa: number): "scale" | "pause" | "watch" {
  if (roas >= 3 && ctr >= 2) return "scale";
  if (roas < 1 || (cpa > 50 && cpa > 0)) return "pause";
  return "watch";
}

export function parseCsvFile(file: File): Promise<ParsedCampaign[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (results) => {
        if (!results.data || results.data.length === 0) {
          reject(new Error("No data found in file"));
          return;
        }

        const headers = Object.keys(results.data[0] as Record<string, unknown>);
        const columnMap: Record<string, string | null> = {};

        for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
          columnMap[field] = detectColumn(headers, aliases);
        }

        if (!columnMap.campaign || !columnMap.spend) {
          // Try looser match: any header containing "campaign"
          if (!columnMap.campaign) {
            const campaignHeader = headers.find(h => h.toLowerCase().includes("campaign"));
            if (campaignHeader) columnMap.campaign = campaignHeader;
          }
          if (!columnMap.spend) {
            const spendHeader = headers.find(h => h.toLowerCase().includes("spent") || h.toLowerCase().includes("spend"));
            if (spendHeader) columnMap.spend = spendHeader;
          }
          if (!columnMap.campaign || !columnMap.spend) {
            reject(new Error("Could not detect required columns (campaign, spend). Please check your CSV format."));
            return;
          }
        }

        const detectedPlatform = detectPlatformFromFilename(file.name);

        const campaigns: ParsedCampaign[] = (results.data as Record<string, unknown>[])
          .filter((row) => row[columnMap.campaign!])
          .map((row) => {
            const spend = Number(row[columnMap.spend!]) || 0;
            const impressions = Number(row[columnMap.impressions!]) || 0;
            const clicks = Number(row[columnMap.clicks!]) || 0;
            const conversions = Number(row[columnMap.conversions!]) || 0;
            const revenue = Number(row[columnMap.revenue!]) || 0;

            // Use pre-computed values from CSV if available, otherwise calculate
            const ctr = columnMap.ctr ? (Number(row[columnMap.ctr!]) || 0) : (impressions > 0 ? (clicks / impressions) * 100 : 0);
            const cpa = columnMap.cpa ? (Number(row[columnMap.cpa!]) || 0) : (conversions > 0 ? spend / conversions : 0);
            const roas = columnMap.roas ? (Number(row[columnMap.roas!]) || 0) : (spend > 0 ? revenue / spend : 0);

            return {
              campaign: String(row[columnMap.campaign!]),
              platform: columnMap.platform ? String(row[columnMap.platform!] || detectedPlatform) : detectedPlatform,
              spend,
              impressions,
              clicks,
              conversions,
              revenue,
              ctr: Math.round(ctr * 100) / 100,
              cpa: Math.round(cpa * 100) / 100,
              roas: Math.round(roas * 100) / 100,
              date: columnMap.date ? String(row[columnMap.date!] || "") : undefined,
              signal: classifySignal(roas, ctr, cpa),
            };
          });

        resolve(campaigns);
      },
      error: (error) => reject(error),
    });
  });
}
