import { useMemo, useState } from "react";
import { Sparkles, Image as ImageIcon, Calendar as CalendarIcon, Send, Loader2, Facebook, Instagram, Linkedin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PostPreview } from "./PostPreview";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { SocialAccount } from "@/hooks/useSocialAccounts";

const PLATFORM_LIMITS: Record<string, number> = { facebook: 63206, instagram: 2200, linkedin: 3000 };
const PLATFORMS = [
  { key: "facebook", label: "Facebook", Icon: Facebook },
  { key: "instagram", label: "Instagram", Icon: Instagram },
  { key: "linkedin", label: "LinkedIn", Icon: Linkedin },
] as const;

interface Props {
  accounts: SocialAccount[];
  onCreate: (payload: {
    content: string;
    platforms: string[];
    scheduled_at: string | null;
    media_urls?: string[];
    status?: string;
  }) => Promise<void>;
}

async function callAI(action: string, payload: any) {
  const { data, error } = await supabase.functions.invoke("social-ai", { body: { action, ...payload } });
  if (error) throw error;
  return data as { text?: string; hashtags?: string[] };
}

export function ComposerTab({ accounts, onCreate }: Props) {
  const [content, setContent] = useState("");
  const [selected, setSelected] = useState<string[]>(["facebook"]);
  const [previewPlatform, setPreviewPlatform] = useState<"facebook" | "instagram" | "linkedin">("facebook");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState("09:00");
  const [busy, setBusy] = useState<null | "ai" | "hashtags" | "besttime" | "post">(null);
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [bestTime, setBestTime] = useState<string | null>(null);

  const anyConnected = accounts.some(a => a.is_connected && selected.includes(a.platform));

  const toggle = (p: string) =>
    setSelected(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);

  const primaryLimit = useMemo(() => {
    if (selected.length === 0) return 2200;
    return Math.min(...selected.map(p => PLATFORM_LIMITS[p] ?? 2200));
  }, [selected]);

  const runAIWrite = async () => {
    if (!content.trim()) return toast.error("Enter a topic first.");
    setBusy("ai");
    try {
      const { text } = await callAI("caption", { topic: content, platform: selected[0] ?? "facebook" });
      if (text) setContent(text);
    } catch (e: any) { toast.error("AI failed: " + e.message); }
    finally { setBusy(null); }
  };

  const runHashtags = async () => {
    if (!content.trim()) return toast.error("Write content first.");
    setBusy("hashtags");
    try {
      const { hashtags: tags } = await callAI("hashtags", { content });
      setHashtags(tags ?? []);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(null); }
  };

  const runBestTime = async () => {
    setBusy("besttime");
    try {
      const { text } = await callAI("best_time", { platform: selected[0] ?? "facebook" });
      setBestTime(text ?? null);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(null); }
  };

  const submit = async (mode: "now" | "schedule") => {
    if (!content.trim()) return toast.error("Write something first.");
    if (selected.length === 0) return toast.error("Pick at least one platform.");
    setBusy("post");
    try {
      let scheduled_at: string | null = null;
      if (mode === "schedule") {
        if (!date) return toast.error("Pick a date.");
        const [h, m] = time.split(":").map(Number);
        const d = new Date(date); d.setHours(h || 0, m || 0, 0, 0);
        scheduled_at = d.toISOString();
      }
      await onCreate({
        content,
        platforms: selected,
        scheduled_at,
        media_urls: mediaUrl ? [mediaUrl] : [],
        status: mode === "now" ? "queued" : "scheduled",
      });
      toast.success(mode === "now" ? "Queued to post" : "Scheduled");
      setContent(""); setHashtags([]); setMediaUrl(null);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(null); }
  };

  const acceptFile = (f: File | null | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/") && !f.type.startsWith("video/")) {
      toast.error("Only image or video files are supported.");
      return;
    }
    setMediaUrl(URL.createObjectURL(f));
    setMediaType(f.type.startsWith("video/") ? "video" : "image");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    acceptFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      {/* LEFT */}
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-display text-sm font-semibold text-foreground">Compose</div>
            <Button size="sm" onClick={runAIWrite} disabled={busy === "ai"} className="gap-1 bg-brand-purple text-white hover:bg-brand-purple/90">
              {busy === "ai" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
              AI Write
            </Button>
          </div>
          <Textarea
            value={content}
            onChange={e => setContent(e.target.value.slice(0, 2200))}
            placeholder="What do you want to share?"
            className="min-h-[160px] font-display"
          />
          <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
            <span>{content.length} / 2200</span>
            <span>Effective limit: {primaryLimit.toLocaleString()}</span>
          </div>
        </div>

        <label
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
          className="relative flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-card/50 text-xs text-muted-foreground transition hover:border-brand-purple hover:bg-card"
        >
          <input
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={e => { acceptFile(e.target.files?.[0]); e.currentTarget.value = ""; }}
          />
          {mediaUrl ? (
            <>
              {mediaType === "video" ? (
                <video src={mediaUrl} className="max-h-24 rounded" controls />
              ) : (
                <img src={mediaUrl} alt="" className="max-h-24 rounded object-contain" />
              )}
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); setMediaUrl(null); setMediaType(null); }}
                className="absolute right-2 top-2 rounded bg-background/80 px-2 py-0.5 text-[10px] font-medium text-foreground hover:bg-background"
              >
                Remove
              </button>
            </>
          ) : (
            <>
              <ImageIcon className="h-6 w-6" />
              <span>Click or drag & drop image/video</span>
            </>
          )}
        </label>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Post to</div>
          <div className="flex flex-wrap gap-3">
            {PLATFORMS.map(({ key, label, Icon }) => (
              <label key={key} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm">
                <Checkbox checked={selected.includes(key)} onCheckedChange={() => toggle(key)} />
                <Icon className="h-4 w-4" /> {label}
                <span className="text-xs text-muted-foreground">
                  {content.length}/{PLATFORM_LIMITS[key].toLocaleString()}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Hashtags</div>
            <Button size="sm" variant="ghost" onClick={runHashtags} disabled={busy === "hashtags"} className="h-7 gap-1 text-xs">
              {busy === "hashtags" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} Suggest
            </Button>
          </div>
          {hashtags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {hashtags.map(h => (
                <button
                  key={h}
                  onClick={() => setContent(c => `${c} ${h}`.trim())}
                  className="rounded-full border border-border bg-muted px-2 py-0.5 text-xs text-foreground hover:border-brand-purple"
                >
                  {h}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-xs text-muted-foreground">Click Suggest to generate.</div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Schedule</div>
            <Button size="sm" variant="ghost" onClick={runBestTime} disabled={busy === "besttime"} className="h-7 gap-1 text-xs">
              {busy === "besttime" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} Best time
            </Button>
          </div>
          {bestTime && (
            <div className="mb-3 rounded-md border border-brand-purple/30 bg-brand-purple/10 px-3 py-2 text-xs text-foreground">
              💡 {bestTime}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <CalendarIcon className="h-4 w-4" />
                  {date ? format(date, "PPP") : "Pick date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={date} onSelect={setDate} className={cn("p-3 pointer-events-auto")} />
              </PopoverContent>
            </Popover>
            <Input type="time" value={time} onChange={e => setTime(e.target.value)} className="w-32" />
            <Button size="sm" variant="outline" onClick={() => submit("schedule")} disabled={busy === "post"}>
              Schedule
            </Button>
            <Button size="sm" onClick={() => submit("now")} disabled={busy === "post"} className="gap-1 bg-brand-purple text-white hover:bg-brand-purple/90">
              <Send className="h-3 w-3" /> Post Now
            </Button>
            {!anyConnected && (
              <span className="rounded-full bg-warning/10 px-2 py-0.5 text-xs text-warning">Coming soon (OAuth)</span>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT */}
      <div className="space-y-3">
        <div className="rounded-xl border border-border bg-card p-3">
          <Tabs value={previewPlatform} onValueChange={v => setPreviewPlatform(v as any)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="facebook"><Facebook className="mr-1 h-3.5 w-3.5" />FB</TabsTrigger>
              <TabsTrigger value="instagram"><Instagram className="mr-1 h-3.5 w-3.5" />IG</TabsTrigger>
              <TabsTrigger value="linkedin"><Linkedin className="mr-1 h-3.5 w-3.5" />LI</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <PostPreview platform={previewPlatform} content={content} mediaUrl={mediaUrl} />
      </div>
    </div>
  );
}
