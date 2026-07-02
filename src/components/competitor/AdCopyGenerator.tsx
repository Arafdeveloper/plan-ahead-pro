import { useState } from "react";
import { Sparkles, Loader2, Copy, Check, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { CompetitorAdvertiser } from "@/hooks/useCompetitorSpy";

interface Variation {
  id: number;
  angle: string;
  psychology_cue: string;
  primary_text: string;
  headline: string;
  description: string;
  cta: string;
  why_it_works: string;
}

interface Props {
  advertisers: CompetitorAdvertiser[];
}

export function AdCopyGenerator({ advertisers }: Props) {
  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState("");
  const [offer, setOffer] = useState("");
  const [style, setStyle] = useState<"cialdini" | "hormozi">("cialdini");
  const [language, setLanguage] = useState<"en" | "bn">("en");
  const [useCompetitor, setUseCompetitor] = useState(false);
  const [advertiserId, setAdvertiserId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [variations, setVariations] = useState<Variation[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const generate = async () => {
    if (!productName.trim()) return toast.error("Product name required");
    if (useCompetitor && !advertiserId) return toast.error("Pick a competitor or turn off analysis");
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ad-copy-generate", {
        body: {
          product_name: productName,
          description,
          audience,
          offer,
          style,
          language,
          use_competitor: useCompetitor,
          advertiser_id: useCompetitor ? advertiserId : undefined,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setVariations(data?.variations ?? []);
      toast.success(`Generated ${data?.variations?.length ?? 0} variations`);
    } catch (e: any) {
      toast.error(e?.message || "Failed to generate");
    } finally {
      setLoading(false);
    }
  };

  const copy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1200);
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <PenLine className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">AI Ad Copy Generator</h2>
          <Badge variant="secondary" className="text-xs">Cialdini · Hormozi</Badge>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <Label className="text-xs">Product name *</Label>
          <Input value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. AdliQ Pro" />
        </div>
        <div>
          <Label className="text-xs">Offer / promo (optional)</Label>
          <Input value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="e.g. 50% off first month" />
        </div>
        <div className="md:col-span-2">
          <Label className="text-xs">Short description</Label>
          <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What it is, key benefit, differentiator" />
        </div>
        <div>
          <Label className="text-xs">Target audience</Label>
          <Input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="e.g. D2C founders spending $5k+/mo on Meta" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs">Style</Label>
            <Select value={style} onValueChange={(v: any) => setStyle(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cialdini">Cialdini psychology cues</SelectItem>
                <SelectItem value="hormozi">Alex Hormozi</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Language</Label>
            <Select value={language} onValueChange={(v: any) => setLanguage(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="bn">Bengali</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed border-border p-3">
        <div className="flex items-center gap-2">
          <Switch checked={useCompetitor} onCheckedChange={setUseCompetitor} id="use-comp" />
          <Label htmlFor="use-comp" className="text-sm">Analyze competitor & write better</Label>
        </div>
        {useCompetitor && (
          <Select value={advertiserId} onValueChange={setAdvertiserId}>
            <SelectTrigger className="w-[240px]"><SelectValue placeholder="Pick a competitor" /></SelectTrigger>
            <SelectContent>
              {advertisers.map((a) => (
                <SelectItem key={a.id} value={a.id}>{a.page_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Button onClick={generate} disabled={loading} className="ml-auto">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Generate 5 variations
        </Button>
      </div>

      {variations.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {variations.map((v) => {
            const full = `${v.primary_text}\n\nHeadline: ${v.headline}\nDescription: ${v.description}\nCTA: ${v.cta}`;
            return (
              <div key={v.id} className="rounded-lg border border-border bg-background p-3 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    <Badge className="text-[10px]">{v.angle}</Badge>
                    <Badge variant="outline" className="text-[10px]">{v.psychology_cue}</Badge>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => copy(`all-${v.id}`, full)}>
                    {copiedId === `all-${v.id}` ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground">Primary text</div>
                  <p className="whitespace-pre-wrap leading-snug">{v.primary_text}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-[10px] uppercase text-muted-foreground">Headline</div>
                    <p className="font-medium">{v.headline}</p>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-muted-foreground">Description</div>
                    <p>{v.description}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-border">
                  <Badge variant="secondary" className="text-[10px]">CTA: {v.cta}</Badge>
                </div>
                <p className="text-xs text-muted-foreground italic">💡 {v.why_it_works}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
