import { Bookmark, BookmarkCheck, ExternalLink, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Job } from "@/hooks/useJobSearch";

const SOURCE_COLORS: Record<string, string> = {
  linkedin: "bg-[hsl(210_100%_45%/0.15)] text-[hsl(210_100%_65%)]",
  indeed: "bg-[hsl(220_60%_45%/0.15)] text-[hsl(220_80%_70%)]",
  remote: "bg-[hsl(160_60%_40%/0.15)] text-[hsl(160_60%_60%)]",
  weworkremotely: "bg-[hsl(0_70%_50%/0.15)] text-[hsl(0_70%_65%)]",
  upwork: "bg-[hsl(140_60%_40%/0.15)] text-[hsl(140_60%_60%)]",
  bdjobs: "bg-[hsl(30_80%_50%/0.15)] text-[hsl(30_80%_65%)]",
};

function formatDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  return d.toLocaleDateString();
}

interface Props {
  job: Job;
  isSaved: boolean;
  onSave: () => void;
  onUnsave: () => void;
}

export function JobCard({ job, isSaved, onSave, onUnsave }: Props) {
  return (
    <Card className="p-4 flex flex-col gap-3 hover:border-primary/60 transition-colors">
      <div className="flex items-start gap-3">
        <div className="h-11 w-11 rounded-md bg-muted flex items-center justify-center overflow-hidden shrink-0">
          {job.company_logo ? (
            <img src={job.company_logo} alt={job.company} className="h-full w-full object-cover" />
          ) : (
            <span className="text-sm font-semibold text-muted-foreground">
              {job.company[0]?.toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm leading-tight line-clamp-2">{job.job_title}</h3>
          <p className="text-xs text-muted-foreground truncate">{job.company}</p>
        </div>
        <button
          onClick={isSaved ? onUnsave : onSave}
          className="text-muted-foreground hover:text-primary transition-colors"
          aria-label={isSaved ? "Unsave" : "Save"}
        >
          {isSaved ? <BookmarkCheck className="h-4 w-4 text-primary" /> : <Bookmark className="h-4 w-4" />}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        {job.location && (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <MapPin className="h-3 w-3" /> {job.location}
          </span>
        )}
        {job.is_remote && (
          <Badge variant="secondary" className="text-[10px] h-5">Remote</Badge>
        )}
        {job.job_type && (
          <Badge variant="outline" className="text-[10px] h-5">{job.job_type}</Badge>
        )}
      </div>

      {job.salary && (
        <p className="text-xs font-medium text-foreground">{job.salary}</p>
      )}

      {job.skills.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {job.skills.slice(0, 5).map((s) => (
            <span key={s} className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
              {s}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between pt-2 border-t border-border">
        <div className="flex items-center gap-2">
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${SOURCE_COLORS[job.source] ?? "bg-muted"}`}>
            {job.source}
          </span>
          <span className="text-[10px] text-muted-foreground">{formatDate(job.posted_at)}</span>
        </div>
        <Button asChild size="sm" className="h-7 text-xs">
          <a href={job.job_url} target="_blank" rel="noopener noreferrer">
            Apply <ExternalLink className="h-3 w-3" />
          </a>
        </Button>
      </div>
    </Card>
  );
}
