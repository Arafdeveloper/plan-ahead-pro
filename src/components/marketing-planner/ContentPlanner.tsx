import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Copy, Sparkles, Calendar as CalIcon, Wand2, Gift } from "lucide-react";

const PLATFORMS = ["Facebook", "Instagram", "Google", "LinkedIn", "TikTok"];
const CONTENT_TYPES = ["Image Ad", "Video Script", "Carousel", "Story"];
const TONES = ["Professional", "Casual", "Urgent", "Funny", "Emotional"];

function copy(text: string) {
  navigator.clipboard.writeText(text);
  toast.success("Copied");
}

export function ContentPlanner({ businessData, language = "en" }: { businessData: any; language?: "en" | "bn" }) {
  // Offer Generator
  const [offerInput, setOfferInput] = useState({
    product: businessData?.productName || businessData?.businessName || "",
    audience: businessData?.targetAudience || "",
    price: businessData?.pricePoint || "",
    benefit: businessData?.mainBenefit || "",
  });
  const [offers, setOffers] = useState<any[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(false);

  // Ad Content
  const [adInput, setAdInput] = useState({
    platform: "Facebook",
    contentType: "Image Ad",
    topic: businessData?.productName || "",
    tone: "Professional",
  });
  const [adContent, setAdContent] = useState<any>(null);
  const [loadingAd, setLoadingAd] = useState(false);

  // Calendar
  const [calendar, setCalendar] = useState<any[]>([]);
  const [loadingCal, setLoadingCal] = useState(false);

  const genOffers = async () => {
    if (!offerInput.product) return toast.error("Enter a product/service");
    setLoadingOffers(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-offers", { body: { ...offerInput, language } });
      if (error) throw error;
      setOffers(data?.offers ?? []);
    } catch (e: any) { toast.error(e.message); } finally { setLoadingOffers(false); }
  };

  const genAd = async () => {
    if (!adInput.topic) return toast.error("Enter a topic/product");
    setLoadingAd(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-ad-content", {
        body: { ...adInput, audience: businessData?.targetAudience, language },
      });
      if (error) throw error;
      setAdContent(data);
    } catch (e: any) { toast.error(e.message); } finally { setLoadingAd(false); }
  };

  const genCalendar = async () => {
    setLoadingCal(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-month-plan", {
        body: { businessData, platforms: ["facebook", "instagram", "linkedin"], language },
      });
      if (error) throw error;
      setCalendar(data?.days ?? []);
    } catch (e: any) { toast.error(e.message); } finally { setLoadingCal(false); }
  };

  const potColor = (p: string) =>
    p === "High" ? "bg-success/20 text-success" : p === "Medium" ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground";

  return (
    <div className="space-y-8">
      {/* SECTION 1: Offer Generator */}
      <Card className="bg-card border-border p-6">
        <div className="flex items-center gap-2 mb-4">
          <Gift className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Offer Generator</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><Label>Product / Service</Label><Input value={offerInput.product} onChange={e => setOfferInput({ ...offerInput, product: e.target.value })} /></div>
          <div><Label>Target Audience</Label><Input value={offerInput.audience} onChange={e => setOfferInput({ ...offerInput, audience: e.target.value })} /></div>
          <div><Label>Price Point</Label><Input value={offerInput.price} onChange={e => setOfferInput({ ...offerInput, price: e.target.value })} /></div>
          <div><Label>Main Benefit</Label><Input value={offerInput.benefit} onChange={e => setOfferInput({ ...offerInput, benefit: e.target.value })} /></div>
        </div>
        <Button onClick={genOffers} disabled={loadingOffers} className="mt-4 bg-primary text-primary-foreground">
          <Sparkles className="h-4 w-4 mr-2" />{loadingOffers ? "Generating..." : "Generate Offers"}
        </Button>

        {offers.length > 0 && (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {offers.map((o, i) => (
              <Card key={i} className="bg-background border-border p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{o.type}</Badge>
                  <span className={`text-xs px-2 py-0.5 rounded ${potColor(o.conversionPotential)}`}>{o.conversionPotential}</span>
                </div>
                <h3 className="font-semibold text-foreground">{o.headline}</h3>
                <p className="text-sm text-muted-foreground">{o.structure}</p>
                <div className="text-xs text-muted-foreground italic">Hook: "{o.hook}"</div>
                <div className="text-xs"><span className="text-muted-foreground">CTA:</span> <span className="text-primary font-medium">{o.cta}</span></div>
                <div className="text-xs text-muted-foreground">Best for: {o.bestFor}</div>
                <Button size="sm" variant="outline" className="mt-auto" onClick={() => copy(`${o.headline}\n\n${o.structure}\n\nCTA: ${o.cta}`)}>
                  <Copy className="h-3 w-3 mr-1" />Copy
                </Button>
              </Card>
            ))}
          </div>
        )}
      </Card>

      {/* SECTION 2: Ad Content Generator */}
      <Card className="bg-card border-border p-6">
        <div className="flex items-center gap-2 mb-4">
          <Wand2 className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Ad Content Generator</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <Label>Platform</Label>
            <Select value={adInput.platform} onValueChange={v => setAdInput({ ...adInput, platform: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PLATFORMS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Content Type</Label>
            <Select value={adInput.contentType} onValueChange={v => setAdInput({ ...adInput, contentType: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CONTENT_TYPES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label>Topic / Product</Label>
            <Input value={adInput.topic} onChange={e => setAdInput({ ...adInput, topic: e.target.value })} />
          </div>
          <div>
            <Label>Tone</Label>
            <Select value={adInput.tone} onValueChange={v => setAdInput({ ...adInput, tone: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{TONES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <Button onClick={genAd} disabled={loadingAd} className="mt-4 bg-primary text-primary-foreground">
          <Sparkles className="h-4 w-4 mr-2" />{loadingAd ? "Generating..." : "Generate Content"}
        </Button>

        {adContent && (
          <div className="mt-6 space-y-4">
            <Card className="bg-background border-border p-4 space-y-2">
              <div className="text-xs uppercase text-muted-foreground">Primary</div>
              <div className="font-semibold text-foreground">{adContent.headline}</div>
              <div className="text-sm text-muted-foreground whitespace-pre-wrap">{adContent.primaryText}</div>
              <div className="text-xs text-muted-foreground">{adContent.description}</div>
              <div className="text-xs"><span className="text-muted-foreground">Hook:</span> <span className="text-foreground italic">{adContent.hook}</span></div>
              <div className="text-xs"><span className="text-muted-foreground">CTA:</span> <span className="text-primary">{adContent.cta}</span></div>
              {adContent.hashtags?.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-2">
                  {adContent.hashtags.map((h: string, i: number) => <Badge key={i} variant="outline" className="text-xs">{h.startsWith("#") ? h : `#${h}`}</Badge>)}
                </div>
              )}
              <Button size="sm" variant="outline" onClick={() => copy(`${adContent.headline}\n\n${adContent.primaryText}\n\n${(adContent.hashtags || []).join(" ")}`)}>
                <Copy className="h-3 w-3 mr-1" />Copy full
              </Button>
            </Card>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {(adContent.variations ?? []).map((v: any, i: number) => (
                <Card key={i} className="bg-background border-border p-4 flex flex-col gap-2">
                  <Badge variant="outline" className="w-fit">{v.angle}</Badge>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{v.copy}</p>
                  <div className="flex gap-2 mt-auto">
                    <Button size="sm" variant="outline" onClick={() => copy(v.copy)}><Copy className="h-3 w-3 mr-1" />Copy</Button>
                    <Button size="sm" className="bg-primary text-primary-foreground" onClick={() => { setAdContent({ ...adContent, primaryText: v.copy }); toast.success("Applied"); }}>Use This</Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* SECTION 3: Content Calendar */}
      <Card className="bg-card border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalIcon className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">30-Day Content Calendar</h2>
          </div>
          <Button onClick={genCalendar} disabled={loadingCal} className="bg-primary text-primary-foreground">
            <Sparkles className="h-4 w-4 mr-2" />{loadingCal ? "Generating..." : "Generate Month Plan"}
          </Button>
        </div>
        <div className="grid md:grid-cols-3 gap-3 mb-4 text-xs">
          <Card className="bg-background border-border p-3"><div className="text-muted-foreground">Frequency</div><div className="text-foreground mt-1">FB: 1×/day · IG: 1–2×/day · LI: 3–5×/wk</div></Card>
          <Card className="bg-background border-border p-3"><div className="text-muted-foreground">Content Mix</div><div className="text-foreground mt-1">70% Value · 20% Promo · 10% Personal</div></Card>
          <Card className="bg-background border-border p-3"><div className="text-muted-foreground">Total</div><div className="text-foreground mt-1">{calendar.length} / 30 days</div></Card>
        </div>

        {calendar.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-6 gap-2">
            {calendar.map((d, i) => (
              <Card key={i} className="bg-background border-border p-3 hover:border-primary/50 transition-colors">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Day {d.day}</span>
                  <Badge variant="outline" className="text-[10px]">{d.mix}</Badge>
                </div>
                <div className="text-xs font-medium text-primary uppercase">{d.platform}</div>
                <div className="text-[11px] text-muted-foreground">{d.contentType}</div>
                <div className="text-sm text-foreground mt-1 line-clamp-3">{d.topic}</div>
                {d.hook && <div className="text-[11px] text-muted-foreground italic mt-1 line-clamp-2">"{d.hook}"</div>}
              </Card>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
