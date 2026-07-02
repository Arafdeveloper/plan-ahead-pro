import { useRef, useState } from "react";
import { Upload, Loader2, Sparkles, X, Zap, Target, CheckCircle2, AlertTriangle, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type AnalysisResult = {
  overall_score: number;
  hook_score: number;
  hook_analysis: string;
  cta_present: boolean;
  cta_text: string | null;
  cta_score: number;
  clarity_score: number;
  design_score: number;
  strengths: string[];
  improvements: string[];
  verdict: string;
};

export function CreativeAnalyzer() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleFile = async (file: File) => {
    if (file.size > 8 * 1024 * 1024) return toast.error("File too large (max 8MB). For videos, upload a thumbnail.");
    if (!file.type.startsWith("image/")) return toast.error("Please upload an image (or a video thumbnail).");
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setDataUrl(url);
      setPreview(url);
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  const analyze = async () => {
    if (!dataUrl) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("creative-analyze", {
        body: { image_data_url: dataUrl, notes: notes || undefined },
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

  const reset = () => { setPreview(null); setDataUrl(null); setResult(null); setNotes(""); };

  const scoreColor = (s: number) =>
    s >= 90 ? "text-purple-500" : s >= 70 ? "text-green-500" : s >= 50 ? "text-yellow-500" : "text-red-500";
  const scoreBg = (s: number) =>
    s >= 90 ? "from-purple-500/20" : s >= 70 ? "from-green-500/20" : s >= 50 ? "from-yellow-500/20" : "from-red-500/20";

  return (
    <div className="rounded-xl border border-primary/30 bg-gradient-to-br from-primary/5 to-transparent p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/15 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">AI Creative Analyzer</h3>
            <p className="text-xs text-muted-foreground">Upload your ad image/thumbnail → AI scores hook, CTA, and suggests improvements.</p>
          </div>
        </div>
        {(preview || result) && (
          <Button variant="ghost" size="sm" onClick={reset}><X className="h-4 w-4" /> Reset</Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Upload / preview */}
        <div className="space-y-3">
          {!preview ? (
            <button
              onClick={() => inputRef.current?.click()}
              className="w-full aspect-video rounded-lg border-2 border-dashed border-border hover:border-primary/50 bg-card/50 flex flex-col items-center justify-center gap-2 transition"
            >
              <Upload className="h-8 w-8 text-muted-foreground" />
              <div className="text-sm font-medium">Click to upload ad creative</div>
              <div className="text-xs text-muted-foreground">PNG, JPG, WEBP · max 8MB · video? upload a thumbnail frame</div>
            </button>
          ) : (
            <div className="rounded-lg overflow-hidden border border-border bg-card">
              <img src={preview} alt="preview" className="w-full aspect-video object-contain bg-muted" />
            </div>
          )}
          <input ref={inputRef} type="file" accept="image/*" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />

          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="(optional) Product, target audience, offer, or angle..."
            className="min-h-[70px]"
            disabled={!preview}
          />
          <Button onClick={analyze} disabled={!dataUrl || loading} className="w-full">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Analyzing creative...</> : <><Sparkles className="h-4 w-4" /> Analyze creative</>}
          </Button>
        </div>

        {/* Result */}
        <div>
          {!result && !loading && (
            <div className="h-full min-h-[240px] rounded-lg border border-dashed border-border bg-card/30 flex items-center justify-center text-center p-6">
              <div className="text-sm text-muted-foreground">
                Upload a creative and click <span className="font-semibold text-foreground">Analyze</span> to get scores, strengths and improvement suggestions.
              </div>
            </div>
          )}
          {loading && (
            <div className="h-full min-h-[240px] rounded-lg border border-border bg-card/30 flex flex-col items-center justify-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <div className="text-sm text-muted-foreground">AI is reviewing your creative...</div>
            </div>
          )}
          {result && (
            <div className="space-y-3">
              {/* Overall score */}
              <div className={cn("rounded-lg border border-border bg-gradient-to-br to-transparent p-4 flex items-center gap-4", scoreBg(result.overall_score))}>
                <div className={cn("text-5xl font-bold tabular-nums", scoreColor(result.overall_score))}>
                  {result.overall_score}
                </div>
                <div className="flex-1">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Overall score</div>
                  <div className="text-sm font-medium">{result.verdict}</div>
                </div>
              </div>

              {/* Sub-scores */}
              <div className="grid grid-cols-4 gap-2">
                <ScorePill label="Hook" score={result.hook_score} icon={<Zap className="h-3 w-3" />} />
                <ScorePill label="CTA" score={result.cta_score} icon={<Target className="h-3 w-3" />} />
                <ScorePill label="Clarity" score={result.clarity_score} icon={<CheckCircle2 className="h-3 w-3" />} />
                <ScorePill label="Design" score={result.design_score} icon={<Sparkles className="h-3 w-3" />} />
              </div>

              {/* Hook analysis */}
              <div className="rounded-lg border border-border bg-card p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 mb-1">
                  <Zap className="h-3 w-3" /> Hook analysis
                </div>
                <p className="text-sm">{result.hook_analysis}</p>
              </div>

              {/* CTA */}
              <div className="rounded-lg border border-border bg-card p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 mb-1">
                  <Target className="h-3 w-3" /> CTA
                </div>
                <div className="flex items-center gap-2 text-sm">
                  {result.cta_present ? (
                    <>
                      <Badge className="bg-green-500/20 text-green-600 border-green-500/30">Present</Badge>
                      {result.cta_text && <span className="font-medium">"{result.cta_text}"</span>}
                    </>
                  ) : (
                    <Badge variant="destructive">Missing</Badge>
                  )}
                </div>
              </div>

              {/* Strengths */}
              {result.strengths?.length > 0 && (
                <div className="rounded-lg border border-green-500/30 bg-green-500/5 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-green-600 flex items-center gap-1 mb-1">
                    <TrendingUp className="h-3 w-3" /> Strengths
                  </div>
                  <ul className="space-y-1">
                    {result.strengths.map((s, i) => (
                      <li key={i} className="text-sm flex gap-2"><CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Improvements */}
              {result.improvements?.length > 0 && (
                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-yellow-600 flex items-center gap-1 mb-1">
                    <AlertTriangle className="h-3 w-3" /> Improvements
                  </div>
                  <ul className="space-y-1">
                    {result.improvements.map((s, i) => (
                      <li key={i} className="text-sm flex gap-2"><span className="text-yellow-500 font-bold">{i + 1}.</span>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ScorePill({ label, score, icon }: { label: string; score: number; icon: React.ReactNode }) {
  const color = score >= 90 ? "text-purple-500" : score >= 70 ? "text-green-500" : score >= 50 ? "text-yellow-500" : "text-red-500";
  return (
    <div className="rounded-lg border border-border bg-card p-2 text-center">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground flex items-center justify-center gap-1">{icon}{label}</div>
      <div className={cn("text-xl font-bold tabular-nums", color)}>{score}</div>
    </div>
  );
}
