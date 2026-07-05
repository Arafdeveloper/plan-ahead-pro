import { Facebook, Instagram, Linkedin, Heart, MessageCircle, Share2, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  platform: "facebook" | "instagram" | "linkedin";
  content: string;
  mediaUrl?: string | null;
}

export function PostPreview({ platform, content, mediaUrl }: Props) {
  const text = content || "Your post preview will appear here…";

  if (platform === "instagram") {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[hsl(var(--brand-ig-from))] to-[hsl(var(--brand-ig-to))]" />
          <div className="text-sm font-semibold text-foreground">yourbrand</div>
          <Instagram className="ml-auto h-4 w-4 text-muted-foreground" />
        </div>
        <div className="aspect-square w-full bg-muted">
          {mediaUrl && <img src={mediaUrl} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="flex items-center gap-3 px-3 py-2 text-foreground">
          <Heart className="h-5 w-5" />
          <MessageCircle className="h-5 w-5" />
          <Share2 className="h-5 w-5" />
        </div>
        <div className="px-3 pb-3 text-sm text-foreground">
          <span className="font-semibold">yourbrand</span> <span className="whitespace-pre-wrap">{text}</span>
        </div>
      </div>
    );
  }

  if (platform === "linkedin") {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center gap-2 p-3">
          <div className="h-10 w-10 rounded-full bg-brand-li" />
          <div>
            <div className="text-sm font-semibold text-foreground">Your Company</div>
            <div className="text-xs text-muted-foreground">1,234 followers · Now</div>
          </div>
          <Linkedin className="ml-auto h-4 w-4 text-brand-li" />
        </div>
        <p className="whitespace-pre-wrap px-3 pb-3 text-sm text-foreground">{text}</p>
        {mediaUrl && <img src={mediaUrl} alt="" className="max-h-72 w-full object-cover" />}
        <div className="flex items-center gap-4 border-t border-border px-3 py-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><ThumbsUp className="h-4 w-4" /> Like</span>
          <span className="inline-flex items-center gap-1"><MessageCircle className="h-4 w-4" /> Comment</span>
          <span className="inline-flex items-center gap-1"><Share2 className="h-4 w-4" /> Share</span>
        </div>
      </div>
    );
  }

  // facebook
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 p-3">
        <div className="h-10 w-10 rounded-full bg-brand-fb" />
        <div>
          <div className="text-sm font-semibold text-foreground">Your Page</div>
          <div className="text-xs text-muted-foreground">Just now · 🌐</div>
        </div>
        <Facebook className="ml-auto h-4 w-4 text-brand-fb" />
      </div>
      <p className="whitespace-pre-wrap px-3 pb-3 text-sm text-foreground">{text}</p>
      {mediaUrl && <img src={mediaUrl} alt="" className="max-h-72 w-full object-cover" />}
      <div className="flex items-center gap-4 border-t border-border px-3 py-2 text-xs text-muted-foreground">
        <span className={cn("inline-flex items-center gap-1")}><ThumbsUp className="h-4 w-4" /> Like</span>
        <span className="inline-flex items-center gap-1"><MessageCircle className="h-4 w-4" /> Comment</span>
        <span className="inline-flex items-center gap-1"><Share2 className="h-4 w-4" /> Share</span>
      </div>
    </div>
  );
}
