import type { CampaignAudit, Diagnosis } from "./campaign-audit";

interface Rule {
  id: string;
  severity: Diagnosis["severity"];
  when: (a: CampaignAudit) => boolean;
  title: string;
  recommendations: string[];
}

const RULES: Rule[] = [
  {
    id: "weak-creative",
    severity: "critical",
    when: a => (a.ctr ?? 0) < 1 && (a.hook_rate ?? 0) < 20 && a.impressions > 0,
    title: "Weak Creative",
    recommendations: [
      "Test a new hook in the first 3 seconds",
      "Rewrite the primary text with a stronger promise",
      "Replace the thumbnail / opening frame",
    ],
  },
  {
    id: "landing-speed",
    severity: "critical",
    when: a => (a.ctr ?? 0) > 2 && (a.lpv_rate ?? 100) < 80,
    title: "Landing Page Speed Problem",
    recommendations: [
      "Improve page loading speed (target < 3s)",
      "Compress images and defer non-critical scripts",
      "Optimize mobile performance and LCP",
    ],
  },
  {
    id: "lp-conversion",
    severity: "warning",
    when: a => (a.lpv_rate ?? 0) > 90 && (a.purchase_rate ?? 0) < 2,
    title: "Landing Page Conversion Problem",
    recommendations: [
      "Improve the product page layout and copy",
      "Add trust signals (reviews, guarantees, badges)",
      "Sharpen the primary CTA and above-the-fold value",
    ],
  },
  {
    id: "checkout-friction",
    severity: "warning",
    when: a => (a.atc_rate ?? 0) > 10 && (a.purchase_rate ?? 0) < 3,
    title: "Checkout Problem",
    recommendations: [
      "Reduce checkout friction (fewer form fields)",
      "Add more payment options (COD, wallets, cards)",
      "Reinforce trust badges near the pay button",
    ],
  },
  {
    id: "creative-fatigue",
    severity: "warning",
    when: a => {
      if ((a.frequency ?? 0) <= 3) return false;
      // detect CTR dropping vs first half of the daily series
      const days = a.daily;
      if (days.length < 4) return false;
      const half = Math.floor(days.length / 2);
      const early = days.slice(0, half);
      const late = days.slice(half);
      const avg = (arr: typeof days) => {
        let imp = 0, clk = 0;
        for (const d of arr) { /* daily doesn't carry ctr; approx via spend/revenue not useful */ }
        return arr.length ? arr.reduce((s, d) => s + (d.roas ?? 0), 0) / arr.length : 0;
      };
      // use ROAS trend as proxy since daily ctr not tracked; if late < early meaningfully, fire
      const earlyR = avg(early);
      const lateR = avg(late);
      return earlyR > 0 && lateR < earlyR * 0.8;
    },
    title: "Creative Fatigue",
    recommendations: [
      "Launch 3–5 fresh creatives",
      "Rotate hooks and formats (UGC, static, carousel)",
      "Expand or refresh audience to reset frequency",
    ],
  },
];

export function runAuditRules(audit: CampaignAudit): Diagnosis[] {
  const out: Diagnosis[] = [];
  for (const r of RULES) {
    try {
      if (r.when(audit)) {
        out.push({ id: r.id, severity: r.severity, title: r.title, recommendations: r.recommendations });
      }
    } catch { /* rule error → skip */ }
  }
  if (out.length === 0 && audit.impressions > 0) {
    out.push({
      id: "healthy",
      severity: "positive",
      title: "No critical issues detected",
      recommendations: ["Continue monitoring. Consider scaling top performers by 20%."],
    });
  }
  const order = { critical: 0, warning: 1, info: 2, positive: 3 } as const;
  out.sort((a, b) => order[a.severity] - order[b.severity]);
  return out;
}
