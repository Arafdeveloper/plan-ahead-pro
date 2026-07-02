import { useMemo, useState, useEffect } from "react";
import { Plus, RefreshCw, Trash2, ExternalLink, Trophy, Eye, Flame, Search, PlayCircle, ImageIcon, Layers, Brain, Sparkles, Loader2, Zap, Target, CheckCircle2, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useCompetitorSpy, type CompetitorAd, type CompetitorAdvertiser } from "@/hooks/useCompetitorSpy";
import { CreativeAnalyzer } from "@/components/competitor/CreativeAnalyzer";
import { AdCopyGenerator } from "@/components/competitor/AdCopyGenerator";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function CompetitorSpy() {
  const { advertisers, ads, loading, syncing, decoding, addAdvertiser, deleteAdvertiser, syncAdvertiser, decodeStrategy } = useCompetitorSpy();
  const [addOpen, setAddOpen] = useState(false);
  const [selectedAdv, setSelectedAdv] = useState<string>("all");
  const [q, setQ] = useState("");
  const [winnerOnly, setWinnerOnly] = useState(false);
  const [mediaFilter, setMediaFilter] = useState<string>("all");
  const [minDays, setMinDays] = useState(0);
  const [detailAd, setDetailAd] = useState<CompetitorAd | null>(null);
  const [strategyAdv, setStrategyAdv] = useState<CompetitorAdvertiser | null>(null);

  const filtered = useMemo(() => {
    return ads.filter((a) => {
      if (selectedAdv !== "all" && a.advertiser_id !== selectedAdv) return false;
      if (winnerOnly && !a.is_winner) return false;
      if (mediaFilter !== "all" && a.creative_type !== mediaFilter) return false;
      if (minDays && a.days_running < minDays) return false;
      if (q) {
        const s = q.toLowerCase();
        return (a.headline || "").toLowerCase().includes(s) ||
               (a.body_text || "").toLowerCase().includes(s) ||
               (a.page_name || "").toLowerCase().includes(s);
      }
      return true;
    });
  }, [ads, selectedAdv, winnerOnly, mediaFilter, minDays, q]);

  const winnersCount = ads.filter((a) => a.is_winner).length;
  const activeCount = ads.filter((a) => a.is_active).length;
  const advCount = advertisers.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Eye className="h-7 w-7 text-primary" /> Competitor Ad Spy
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            See which of your competitors' ads are winning — longest-running, best angles, estimated spend.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add competitor</Button>
      </div>

      <Tabs defaultValue="ads" className="w-full">
        <TabsList>
          <TabsTrigger value="ads"><Eye className="h-4 w-4" /> Competitor Ads</TabsTrigger>
          <TabsTrigger value="analyzer"><Sparkles className="h-4 w-4" /> AI Creative Analyzer</TabsTrigger>
          <TabsTrigger value="copy"><Brain className="h-4 w-4" /> AI Ad Copy Generator</TabsTrigger>
        </TabsList>

        <TabsContent value="ads" className="space-y-6 mt-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Competitors" value={advCount} icon={<Eye className="h-4 w-4" />} />
        <StatCard label="Active ads" value={activeCount} icon={<Flame className="h-4 w-4 text-orange-500" />} />
        <StatCard label="Winners (14d+)" value={winnersCount} icon={<Trophy className="h-4 w-4 text-yellow-500" />} accent />
        <StatCard label="Total tracked" value={ads.length} icon={<Layers className="h-4 w-4" />} />
      </div>

      {/* Advertiser bar */}
      {advertisers.length > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          <button
            onClick={() => setSelectedAdv("all")}
            className={cn("px-3 py-1.5 rounded-full text-xs font-medium border transition",
              selectedAdv === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:border-primary/50")}
          >All ({advertisers.length})</button>
          {advertisers.map((a) => (
            <div key={a.id} className="flex items-center gap-1 group">
              <button
                onClick={() => setSelectedAdv(a.id)}
                className={cn("pl-3 pr-2 py-1.5 rounded-l-full text-xs font-medium border-y border-l transition",
                  selectedAdv === a.id ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:border-primary/50")}
              >{a.page_name}</button>
              <button
                onClick={() => syncAdvertiser(a.id)}
                disabled={syncing === a.id}
                title="Sync ads"
                className={cn("px-2 py-1.5 text-xs font-medium border-y border-r transition",
                  selectedAdv === a.id ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:border-primary/50")}
              >
                <RefreshCw className={cn("h-3 w-3", syncing === a.id && "animate-spin")} />
              </button>
              <button
                onClick={() => { if (confirm(`Remove ${a.page_name}?`)) deleteAdvertiser(a.id); }}
                className="px-1.5 py-1.5 rounded-r-full text-xs border-y border-r border-border bg-card hover:bg-destructive/10 hover:text-destructive opacity-0 group-hover:opacity-100 transition"
              ><Trash2 className="h-3 w-3" /></button>
            </div>
          ))}
        </div>
      )}

      {/* Strategy decode bar */}
      {advertisers.length > 0 && (() => {
        const adv = selectedAdv !== "all"
          ? advertisers.find((a) => a.id === selectedAdv)
          : advertisers[0];
        if (!adv) return null;
        const adCount = ads.filter((a) => a.advertiser_id === adv.id).length;
        const isAllView = selectedAdv === "all";
        return (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/15 flex items-center justify-center">
                <Brain className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="font-semibold flex items-center gap-2">
                  Decode {adv.page_name}'s strategy
                  {adv.decoded_at && <Badge variant="outline" className="text-[10px]">Last: {new Date(adv.decoded_at).toLocaleDateString()}</Badge>}
                </div>
                <div className="text-xs text-muted-foreground">
                  {isAllView
                    ? `Select a competitor above to decode. Showing "${adv.page_name}" by default.`
                    : `AI aggregates ${adCount} ads → dominant angles, hooks, winning formula, takeaways.`}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              {adv.strategy_json && (
                <Button variant="outline" onClick={() => setStrategyAdv(adv)}>
                  <Sparkles className="h-4 w-4" /> View strategy
                </Button>
              )}
              <Button
                onClick={async () => { const s = await decodeStrategy(adv.id); if (s) setStrategyAdv({ ...adv, strategy_json: s, decoded_at: new Date().toISOString() }); }}
                disabled={decoding === adv.id || adCount === 0}
              >
                {decoding === adv.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
                {adv.strategy_json ? "Re-decode" : "Decode strategy"}
              </Button>
            </div>
          </div>
        );
      })()}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search headline, body, page..." className="pl-9" />
        </div>
        <Select value={mediaFilter} onValueChange={setMediaFilter}>
          <SelectTrigger className="w-[130px]"><SelectValue placeholder="Media" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All media</SelectItem>
            <SelectItem value="image">Image</SelectItem>
            <SelectItem value="video">Video</SelectItem>
            <SelectItem value="carousel">Carousel</SelectItem>
          </SelectContent>
        </Select>
        <Select value={String(minDays)} onValueChange={(v) => setMinDays(Number(v))}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Any duration</SelectItem>
            <SelectItem value="7">Running 7d+</SelectItem>
            <SelectItem value="14">Running 14d+</SelectItem>
            <SelectItem value="30">Running 30d+</SelectItem>
            <SelectItem value="60">Running 60d+</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant={winnerOnly ? "default" : "outline"}
          size="sm"
          onClick={() => setWinnerOnly(!winnerOnly)}
        ><Trophy className="h-4 w-4" /> Winners only</Button>
      </div>

      {/* Empty state */}
      {!loading && advertisers.length === 0 && (
        <div className="text-center py-16 rounded-xl border border-dashed border-border bg-card/50">
          <Eye className="h-12 w-12 mx-auto text-muted-foreground/50" />
          <h3 className="mt-4 font-semibold">No competitors yet</h3>
          <p className="text-sm text-muted-foreground mt-1">Add a competitor's Facebook page to spy on their live ads.</p>
          <Button className="mt-4" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add first competitor</Button>
        </div>
      )}

      {!loading && advertisers.length > 0 && filtered.length === 0 && (
        <div className="text-center py-12 rounded-xl border border-dashed border-border bg-card/50">
          <p className="text-sm text-muted-foreground">No ads yet. Click the refresh icon on a competitor to sync their live ads.</p>
        </div>
      )}

      {/* Ad grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((ad) => <AdCard key={ad.id} ad={ad} onClick={() => setDetailAd(ad)} />)}
      </div>
        </TabsContent>

        <TabsContent value="analyzer" className="mt-4">
          <CreativeAnalyzer />
        </TabsContent>

        <TabsContent value="copy" className="mt-4">
          <AdCopyGenerator advertisers={advertisers} />
        </TabsContent>
      </Tabs>

      <AddAdvertiserDialog open={addOpen} onOpenChange={setAddOpen} onSubmit={addAdvertiser} />
      <AdDetailSheet ad={detailAd} onClose={() => setDetailAd(null)} />
      <StrategySheet advertiser={strategyAdv} onClose={() => setStrategyAdv(null)} />
    </div>
  );
}

function StatCard({ label, value, icon, accent }: { label: string; value: number; icon: React.ReactNode; accent?: boolean }) {
  return (
    <div className={cn("rounded-xl border border-border bg-card p-4", accent && "bg-gradient-to-br from-primary/5 to-transparent")}>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </div>
  );
}

function AdCard({ ad, onClick }: { ad: CompetitorAd; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group text-left rounded-xl border border-border bg-card overflow-hidden hover:border-primary/50 hover:shadow-lg transition-all">
      <div className="relative aspect-square bg-muted overflow-hidden">
        {ad.thumbnail_url ? (
          <img src={ad.thumbnail_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            {ad.creative_type === "video" ? <PlayCircle className="h-10 w-10" /> : <ImageIcon className="h-10 w-10" />}
          </div>
        )}
        {ad.creative_type === "video" && (
          <PlayCircle className="absolute top-2 right-2 h-6 w-6 text-white drop-shadow-lg" />
        )}
        {ad.is_winner && (
          <Badge className="absolute top-2 left-2 bg-yellow-500/90 text-yellow-950 border-0 gap-1">
            <Trophy className="h-3 w-3" /> Winner
          </Badge>
        )}
        <div className="absolute bottom-2 left-2 rounded-md bg-black/70 backdrop-blur px-2 py-0.5 text-[11px] font-semibold text-white">
          {ad.days_running}d running
        </div>
      </div>
      <div className="p-3 space-y-2">
        <div className="text-xs text-muted-foreground truncate">{ad.page_name}</div>
        <div className="text-sm font-medium line-clamp-2 min-h-[2.5rem]">{ad.headline || ad.body_text?.slice(0, 80) || "(no copy)"}</div>
        <div className="flex flex-wrap gap-1">
          {ad.ai_angle && <Badge variant="secondary" className="text-[10px]">{ad.ai_angle}</Badge>}
          {ad.ai_emotion && <Badge variant="outline" className="text-[10px]">{ad.ai_emotion}</Badge>}
        </div>
        {ad.estimated_spend_min !== null && (
          <div className="text-[11px] text-muted-foreground pt-1 border-t border-border">
            Est. spend: <span className="font-semibold text-foreground">${Math.round(ad.estimated_spend_min).toLocaleString()}–${Math.round(ad.estimated_spend_max || 0).toLocaleString()}</span>
          </div>
        )}
      </div>
    </button>
  );
}

function AdDetailSheet({ ad, onClose }: { ad: CompetitorAd | null; onClose: () => void }) {
  return (
    <Sheet open={!!ad} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-lg overflow-y-auto">
        {ad && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                {ad.page_name}
                {ad.is_winner && <Badge className="bg-yellow-500/90 text-yellow-950 gap-1"><Trophy className="h-3 w-3" />Winner</Badge>}
              </SheetTitle>
            </SheetHeader>
            <div className="mt-4 space-y-4">
              {ad.video_url ? (
                <video src={ad.video_url} controls poster={ad.thumbnail_url || undefined} className="w-full rounded-lg" />
              ) : ad.thumbnail_url ? (
                <img src={ad.thumbnail_url} alt="" className="w-full rounded-lg" />
              ) : null}

              <div className="grid grid-cols-3 gap-2 text-center">
                <StatMini label="Days running" value={`${ad.days_running}d`} />
                <StatMini label="Type" value={ad.creative_type || "—"} />
                <StatMini label="Status" value={ad.is_active ? "Active" : "Paused"} />
              </div>

              {ad.headline && (
                <Section title="Headline"><p className="text-sm font-medium">{ad.headline}</p></Section>
              )}
              {ad.body_text && (
                <Section title="Body copy"><p className="text-sm whitespace-pre-wrap">{ad.body_text}</p></Section>
              )}
              {ad.cta_text && (
                <Section title="CTA"><Badge>{ad.cta_text}</Badge></Section>
              )}

              {(ad.ai_angle || ad.ai_hook || ad.ai_summary) && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-2">
                  <div className="text-xs font-semibold text-primary uppercase tracking-wide">AI Breakdown</div>
                  {ad.ai_hook && <p className="text-sm"><span className="text-muted-foreground">Hook:</span> <span className="font-medium">"{ad.ai_hook}"</span></p>}
                  {ad.ai_angle && <p className="text-sm"><span className="text-muted-foreground">Angle:</span> <Badge variant="secondary" className="ml-1">{ad.ai_angle}</Badge></p>}
                  {ad.ai_emotion && <p className="text-sm"><span className="text-muted-foreground">Emotion:</span> <Badge variant="outline" className="ml-1">{ad.ai_emotion}</Badge></p>}
                  {ad.ai_summary && <p className="text-sm text-muted-foreground italic">{ad.ai_summary}</p>}
                </div>
              )}

              {ad.estimated_spend_min !== null && (
                <Section title="Estimated spend (heuristic)">
                  <div className="text-lg font-bold">${Math.round(ad.estimated_spend_min).toLocaleString()} – ${Math.round(ad.estimated_spend_max || 0).toLocaleString()}</div>
                  <p className="text-[11px] text-muted-foreground">Rough estimate based on run duration. Meta only publishes exact spend for political ads.</p>
                </Section>
              )}

              {ad.landing_url && (
                <a href={ad.landing_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                  <ExternalLink className="h-4 w-4" /> Open landing page
                </a>
              )}

              <AnalyzeAdInline ad={ad} />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">{title}</div>
      {children}
    </div>
  );
}

function StatMini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/50 p-2">
      <div className="text-lg font-bold">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
    </div>
  );
}

function AddAdvertiserDialog({ open, onOpenChange, onSubmit }: {
  open: boolean; onOpenChange: (o: boolean) => void;
  onSubmit: (i: { page_name: string; page_id?: string; page_url?: string; country?: string }) => void | Promise<void>;
}) {
  const [pageName, setPageName] = useState("");
  const [pageId, setPageId] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [country, setCountry] = useState("US");

  const submit = async () => {
    if (!pageName.trim()) return;
    await onSubmit({ page_name: pageName.trim(), page_id: pageId.trim() || undefined, page_url: pageUrl.trim() || undefined, country });
    setPageName(""); setPageId(""); setPageUrl(""); setCountry("US");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add competitor page</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Page name *</Label>
            <Input value={pageName} onChange={(e) => setPageName(e.target.value)} placeholder="Nike" />
          </div>
          <div>
            <Label>Page ID (optional, more accurate)</Label>
            <Input value={pageId} onChange={(e) => setPageId(e.target.value)} placeholder="15087023444" />
            <p className="text-[11px] text-muted-foreground mt-1">Find it in the Ad Library URL: view_all_page_id=XXXX</p>
          </div>
          <div>
            <Label>Page URL (optional)</Label>
            <Input value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} placeholder="https://facebook.com/nike" />
          </div>
          <div>
            <Label>Country</Label>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="US">United States</SelectItem>
                <SelectItem value="GB">United Kingdom</SelectItem>
                <SelectItem value="BD">Bangladesh</SelectItem>
                <SelectItem value="IN">India</SelectItem>
                <SelectItem value="CA">Canada</SelectItem>
                <SelectItem value="AU">Australia</SelectItem>
                <SelectItem value="ALL">All countries</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!pageName.trim()}>Add</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StrategySheet({ advertiser, onClose }: { advertiser: CompetitorAdvertiser | null; onClose: () => void }) {
  const s = advertiser?.strategy_json;
  return (
    <Sheet open={!!advertiser} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-2xl overflow-y-auto">
        {advertiser && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-primary" />
                {advertiser.page_name} — Strategy Decode
              </SheetTitle>
            </SheetHeader>
            {!s ? (
              <p className="mt-6 text-sm text-muted-foreground">No strategy decoded yet.</p>
            ) : (
              <div className="mt-6 space-y-5">
                {/* Summary */}
                {s.strategic_summary && (
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <div className="text-xs font-semibold text-primary uppercase tracking-wide mb-2 flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> Strategic Summary
                    </div>
                    <p className="text-sm leading-relaxed">{s.strategic_summary}</p>
                  </div>
                )}

                {/* Stats row */}
                <div className="grid grid-cols-2 gap-2">
                  <StatMini label="Ads analyzed" value={String(s.total_ads_analyzed ?? "—")} />
                  <StatMini label="Winners" value={String(s.winning_ads_count ?? "—")} />
                </div>

                {/* Dominant angles */}
                {Array.isArray(s.dominant_angles) && s.dominant_angles.length > 0 && (
                  <Section title="Dominant Angles">
                    <div className="space-y-2">
                      {s.dominant_angles.map((a: any, i: number) => (
                        <div key={i} className="rounded-lg border border-border p-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-sm">{a.angle}</span>
                            <Badge>{a.percentage}%</Badge>
                          </div>
                          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-primary" style={{ width: `${Math.min(100, a.percentage || 0)}%` }} />
                          </div>
                          {a.example_hook && <p className="text-xs text-muted-foreground mt-1.5 italic">"{a.example_hook}"</p>}
                        </div>
                      ))}
                    </div>
                  </Section>
                )}

                {/* Hook patterns */}
                {Array.isArray(s.hook_patterns) && s.hook_patterns.length > 0 && (
                  <Section title="Hook Patterns">
                    <div className="space-y-2">
                      {s.hook_patterns.map((h: any, i: number) => (
                        <div key={i} className="rounded-lg border border-border p-3">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm">{h.pattern}</span>
                            <Badge variant="outline">×{h.frequency}</Badge>
                          </div>
                          {Array.isArray(h.examples) && h.examples.length > 0 && (
                            <ul className="mt-1 space-y-0.5">
                              {h.examples.slice(0, 3).map((ex: string, j: number) => (
                                <li key={j} className="text-xs text-muted-foreground">• {ex}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </Section>
                )}

                {/* Emotion mix + creative mix */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Array.isArray(s.emotion_mix) && s.emotion_mix.length > 0 && (
                    <Section title="Emotion Mix">
                      <div className="space-y-1.5">
                        {s.emotion_mix.map((e: any, i: number) => (
                          <div key={i} className="flex items-center gap-2 text-xs">
                            <span className="w-20 capitalize">{e.emotion}</span>
                            <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className="h-full bg-primary/70" style={{ width: `${e.percentage || 0}%` }} />
                            </div>
                            <span className="w-8 text-right font-medium">{e.percentage}%</span>
                          </div>
                        ))}
                      </div>
                    </Section>
                  )}
                  {s.creative_mix && (
                    <Section title="Creative Mix">
                      <div className="grid grid-cols-3 gap-1.5 text-center">
                        <div className="rounded-md bg-muted/50 p-2">
                          <div className="text-lg font-bold">{s.creative_mix.video ?? 0}%</div>
                          <div className="text-[10px] text-muted-foreground">Video</div>
                        </div>
                        <div className="rounded-md bg-muted/50 p-2">
                          <div className="text-lg font-bold">{s.creative_mix.image ?? 0}%</div>
                          <div className="text-[10px] text-muted-foreground">Image</div>
                        </div>
                        <div className="rounded-md bg-muted/50 p-2">
                          <div className="text-lg font-bold">{s.creative_mix.carousel ?? 0}%</div>
                          <div className="text-[10px] text-muted-foreground">Carousel</div>
                        </div>
                      </div>
                    </Section>
                  )}
                </div>

                {/* Winning formula */}
                {s.winning_formula && (
                  <Section title="Winning Formula">
                    <div className="rounded-lg border border-yellow-500/40 bg-yellow-500/5 p-3">
                      <p className="text-sm">{s.winning_formula.description}</p>
                      {Array.isArray(s.winning_formula.common_traits) && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {s.winning_formula.common_traits.map((t: string, i: number) => (
                            <Badge key={i} variant="secondary" className="text-[10px]">{t}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </Section>
                )}

                {/* Funnel focus */}
                {s.funnel_focus && (
                  <Section title="Funnel Focus">
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="rounded-md bg-muted/50 p-2">
                        <div className="text-lg font-bold">{s.funnel_focus.tof_pct ?? 0}%</div>
                        <div className="text-[10px] text-muted-foreground">TOF</div>
                      </div>
                      <div className="rounded-md bg-muted/50 p-2">
                        <div className="text-lg font-bold">{s.funnel_focus.mof_pct ?? 0}%</div>
                        <div className="text-[10px] text-muted-foreground">MOF</div>
                      </div>
                      <div className="rounded-md bg-muted/50 p-2">
                        <div className="text-lg font-bold">{s.funnel_focus.bof_pct ?? 0}%</div>
                        <div className="text-[10px] text-muted-foreground">BOF</div>
                      </div>
                    </div>
                    {s.funnel_focus.note && <p className="text-xs text-muted-foreground mt-2">{s.funnel_focus.note}</p>}
                  </Section>
                )}

                {/* Offer signals & audience hints */}
                {Array.isArray(s.offer_signals) && s.offer_signals.length > 0 && (
                  <Section title="Offer Signals">
                    <div className="flex flex-wrap gap-1">
                      {s.offer_signals.map((o: string, i: number) => <Badge key={i} variant="outline">{o}</Badge>)}
                    </div>
                  </Section>
                )}
                {Array.isArray(s.audience_hints) && s.audience_hints.length > 0 && (
                  <Section title="Audience Hints">
                    <ul className="space-y-1">
                      {s.audience_hints.map((a: string, i: number) => (
                        <li key={i} className="text-sm text-muted-foreground">• {a}</li>
                      ))}
                    </ul>
                  </Section>
                )}

                {/* Takeaways */}
                {Array.isArray(s.takeaways) && s.takeaways.length > 0 && (
                  <div className="rounded-lg border border-primary/40 bg-primary/5 p-4">
                    <div className="text-xs font-semibold text-primary uppercase tracking-wide mb-2 flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> Actionable Takeaways
                    </div>
                    <ul className="space-y-1.5">
                      {s.takeaways.map((t: string, i: number) => (
                        <li key={i} className="text-sm flex gap-2">
                          <span className="font-bold text-primary">{i + 1}.</span>
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

type AnalyzeResult = {
  overall_score: number; hook_score: number; hook_analysis: string;
  cta_present: boolean; cta_text: string | null; cta_score: number;
  clarity_score: number; design_score: number;
  strengths: string[]; improvements: string[]; verdict: string;
};

function AnalyzeAdInline({ ad }: { ad: CompetitorAd }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResult | null>(null);

  useEffect(() => { setResult(null); }, [ad.id]);

  const imageRef = ad.thumbnail_url;
  const canAnalyze = !!imageRef;

  const analyze = async () => {
    if (!imageRef) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("creative-analyze", {
        body: {
          image_url: imageRef,
          notes: [ad.headline, ad.body_text, ad.cta_text && `CTA: ${ad.cta_text}`].filter(Boolean).join(" · ").slice(0, 500),
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResult(data.result);
    } catch (e: any) {
      toast.error(e?.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const color = (s: number) =>
    s >= 90 ? "text-purple-500" : s >= 70 ? "text-green-500" : s >= 50 ? "text-yellow-500" : "text-red-500";

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
          <Sparkles className="h-3.5 w-3.5" /> AI Creative Analyzer
        </div>
        <Button size="sm" onClick={analyze} disabled={!canAnalyze || loading}>
          {loading ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Analyzing...</>
            : <><Sparkles className="h-3.5 w-3.5" /> {result ? "Re-analyze" : "Analyze this ad"}</>}
        </Button>
      </div>
      {!canAnalyze && <p className="text-xs text-muted-foreground">No creative thumbnail available for this ad.</p>}
      {result && (
        <div className="space-y-2">
          <div className="flex items-center gap-3 rounded-md border border-border bg-card p-2.5">
            <div className={cn("text-3xl font-bold tabular-nums", color(result.overall_score))}>{result.overall_score}</div>
            <div className="flex-1 text-sm">{result.verdict}</div>
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-center">
            {([["Hook", result.hook_score, Zap], ["CTA", result.cta_score, Target],
              ["Clarity", result.clarity_score, CheckCircle2], ["Design", result.design_score, Sparkles]] as const).map(([l, s, I]) => (
              <div key={l} className="rounded border border-border bg-card p-1.5">
                <div className="text-[9px] uppercase text-muted-foreground flex items-center justify-center gap-1"><I className="h-2.5 w-2.5" />{l}</div>
                <div className={cn("text-base font-bold tabular-nums", color(s))}>{s}</div>
              </div>
            ))}
          </div>
          <div className="rounded-md border border-border bg-card p-2 text-xs">
            <div className="font-semibold text-muted-foreground mb-0.5">Hook</div>
            <p>{result.hook_analysis}</p>
          </div>
          {result.strengths?.length > 0 && (
            <div className="rounded-md border border-green-500/30 bg-green-500/5 p-2 text-xs">
              <div className="font-semibold text-green-600 mb-1 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Strengths</div>
              <ul className="space-y-0.5">{result.strengths.map((s, i) => <li key={i}>• {s}</li>)}</ul>
            </div>
          )}
          {result.improvements?.length > 0 && (
            <div className="rounded-md border border-yellow-500/30 bg-yellow-500/5 p-2 text-xs">
              <div className="font-semibold text-yellow-600 mb-1 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> Improvements</div>
              <ul className="space-y-0.5">{result.improvements.map((s, i) => <li key={i}>{i + 1}. {s}</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
