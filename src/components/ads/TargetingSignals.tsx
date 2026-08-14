import { TrendingUp, TrendingDown, Target, Sparkles, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Segment, TargetingReport, Confidence } from "@/lib/targeting-signals";

const money = (v: number) =>
  `$${v.toLocaleString(undefined, { maximumFractionDigits: v >= 100 ? 0 : 2 })}`;

const CONF_STYLE: Record<Confidence, string> = {
  high: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
  low: "bg-muted text-muted-foreground border-border",
};

const T = {
  en: {
    title: "Targeting Recommendations",
    sub: "Derived from the breakdown data for the selected campaign and date range.",
    recommend: "Recommended targeting",
    scale: "Scale these",
    cut: "Cut / exclude these",
    impact: "Projected impact if wasted budget moves to winners",
    extraRev: "Extra revenue",
    extraPurch: "Extra purchases",
    wasted: "Wasted spend",
    roasNow: "ROAS now",
    roasAfter: "Projected ROAS",
    none: "Not enough breakdown data yet. Load the breakdowns above for this date range.",
    noSignal: "No clear winner or waste segment yet — spend is spread too thin to call it.",
    estimate: "Estimate based on current-range performance, not a guarantee.",
    target: "Target",
    noAdset: "Ad set level data is not synced — recommendations are campaign-level.",
    conf: { high: "High confidence", medium: "Medium", low: "Low" } as Record<Confidence, string>,
  },
  bn: {
    title: "টার্গেটিং সুপারিশ",
    sub: "নির্বাচিত ক্যাম্পেইন ও ডেট রেঞ্জের ব্রেকডাউন ডেটা থেকে তৈরি।",
    recommend: "যেভাবে টার্গেট করা উচিত",
    scale: "এগুলোতে বাজেট বাড়ান",
    cut: "এগুলো বন্ধ / বাদ দিন",
    impact: "নষ্ট হওয়া বাজেট ভালো সেগমেন্টে দিলে সম্ভাব্য ফল",
    extraRev: "অতিরিক্ত রেভিনিউ",
    extraPurch: "অতিরিক্ত পারচেজ",
    wasted: "অপচয় হওয়া খরচ",
    roasNow: "বর্তমান ROAS",
    roasAfter: "সম্ভাব্য ROAS",
    none: "যথেষ্ট ব্রেকডাউন ডেটা নেই। উপরে এই রেঞ্জের ব্রেকডাউন লোড করুন।",
    noSignal: "এখনো স্পষ্ট ভালো বা খারাপ সেগমেন্ট পাওয়া যায়নি — খরচ অনেক ভাগে ছড়িয়ে আছে।",
    estimate: "এটি বর্তমান ডেটার ভিত্তিতে অনুমান, নিশ্চিত প্রতিশ্রুতি নয়।",
    target: "টার্গেট করুন",
    noAdset: "অ্যাড সেট লেভেল ডেটা সিঙ্ক করা নেই — সুপারিশ ক্যাম্পেইন লেভেলে।",
    conf: { high: "উচ্চ নির্ভরতা", medium: "মাঝারি", low: "কম" } as Record<Confidence, string>,
  },
};

function SegmentRow({ s, tone, confLabel }: { s: Segment; tone: "good" | "bad"; confLabel: string }) {
  return (
    <div className="flex items-start justify-between gap-2 py-1.5 border-t border-border/50 first:border-t-0">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-medium truncate">{s.label}</span>
          <span className="text-[10px] text-muted-foreground">{s.dimLabel}</span>
          <span className={cn("text-[9px] px-1.5 py-px rounded-full border", CONF_STYLE[s.confidence])}>
            {confLabel}
          </span>
        </div>
        <div className="text-[10px] text-muted-foreground mt-0.5">
          {money(s.spend)} · {s.purchases} purch · {s.cpa > 0 ? `CPA ${money(s.cpa)}` : "no CPA"} ·{" "}
          {(s.purchaseShare * 100).toFixed(0)}% of purchases
        </div>
      </div>
      <span
        className={cn(
          "text-xs font-semibold tabular-nums shrink-0",
          tone === "good" ? "text-emerald-600 dark:text-emerald-400" : "text-destructive",
        )}
      >
        {s.roas.toFixed(2)}x
      </span>
    </div>
  );
}

export default function TargetingSignals({ report }: { report: TargetingReport }) {
  const { lang } = useLanguage();
  const t = T[lang === "bn" ? "bn" : "en"];

  if (!report.hasData) {
    return (
      <div className="rounded-xl border bg-card/60 backdrop-blur p-4 mb-3">
        <div className="flex items-center gap-2 mb-1">
          <Target className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">{t.title}</h3>
        </div>
        <p className="text-xs text-muted-foreground">{t.none}</p>
      </div>
    );
  }

  const p = report.projected;
  const hasSignal = report.winners.length > 0 || report.waste.length > 0;

  return (
    <div className="rounded-xl border bg-card/60 backdrop-blur p-4 mb-3 space-y-3">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">{t.title}</h3>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">{t.sub}</p>
        </div>
        <div className="text-[11px] text-muted-foreground tabular-nums">
          {money(report.totalSpend)} · {report.totalPurchases} purch · {report.blendedRoas.toFixed(2)}x
        </div>
      </div>

      {!hasSignal ? (
        <p className="text-xs text-muted-foreground">{t.noSignal}</p>
      ) : (
        <>
          {report.headline.length > 0 && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span className="text-[11px] font-semibold text-primary uppercase tracking-wide">
                  {t.recommend}
                </span>
              </div>
              <p className="text-sm leading-relaxed">
                {t.target}:{" "}
                {report.headline.map((h, i) => (
                  <span key={h.dimId}>
                    {i > 0 && " · "}
                    <span className="text-muted-foreground text-xs">{h.dimLabel} </span>
                    <span className="font-semibold">{h.values.join(" + ")}</span>
                  </span>
                ))}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg border p-3">
              <div className="flex items-center gap-1.5 mb-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-[11px] font-semibold uppercase tracking-wide">{t.scale}</span>
              </div>
              {report.winners.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">—</p>
              ) : (
                report.winners.slice(0, 6).map(s => (
                  <SegmentRow key={`${s.dimId}-${s.label}`} s={s} tone="good" confLabel={t.conf[s.confidence]} />
                ))
              )}
            </div>

            <div className="rounded-lg border p-3">
              <div className="flex items-center gap-1.5 mb-1.5">
                <TrendingDown className="h-3.5 w-3.5 text-destructive" />
                <span className="text-[11px] font-semibold uppercase tracking-wide">{t.cut}</span>
              </div>
              {report.waste.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">—</p>
              ) : (
                report.waste.slice(0, 6).map(s => (
                  <SegmentRow key={`${s.dimId}-${s.label}`} s={s} tone="bad" confLabel={t.conf[s.confidence]} />
                ))
              )}
            </div>
          </div>

          {p.wastedSpend > 0 && (
            <div className="rounded-lg border bg-muted/40 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                <span className="text-[11px] font-semibold uppercase tracking-wide">{t.impact}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { k: t.wasted, v: money(p.wastedSpend), tone: "text-destructive" },
                  { k: t.extraRev, v: money(p.extraRevenue), tone: "text-emerald-600 dark:text-emerald-400" },
                  { k: t.extraPurch, v: `+${p.extraPurchases}`, tone: "text-emerald-600 dark:text-emerald-400" },
                  { k: t.roasNow, v: `${p.currentRoas.toFixed(2)}x`, tone: "text-foreground" },
                  { k: t.roasAfter, v: `${p.projectedRoas.toFixed(2)}x`, tone: "text-primary" },
                ].map(c => (
                  <div key={c.k} className="rounded-md bg-background/70 border px-2 py-1.5">
                    <div className="text-[9px] text-muted-foreground leading-tight">{c.k}</div>
                    <div className={cn("text-sm font-semibold tabular-nums", c.tone)}>{c.v}</div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-muted-foreground mt-2">{t.estimate} {t.noAdset}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
