import { ExternalLink, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSavedJobs, type SavedJob } from "@/hooks/useSavedJobs";
import { useState } from "react";

const STATUSES = ["Saved", "Applied", "Interview", "Rejected"];

export function SavedJobsTab() {
  const { saved, loading, unsaveByUrl, updateSaved } = useSavedJobs();
  const [filter, setFilter] = useState<string>("All");

  const rows = filter === "All" ? saved : saved.filter((s) => s.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Filter status:</span>
        {["All", ...STATUSES].map((s) => (
          <Button
            key={s}
            size="sm"
            variant={filter === s ? "default" : "outline"}
            onClick={() => setFilter(s)}
          >
            {s}
          </Button>
        ))}
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}

      {!loading && rows.length === 0 && (
        <p className="text-sm text-muted-foreground">No saved jobs yet.</p>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((s) => (
          <SavedJobCard
            key={s.id}
            job={s}
            onDelete={() => unsaveByUrl(s.job_url)}
            onUpdate={(patch) => updateSaved(s.id, patch)}
          />
        ))}
      </div>
    </div>
  );
}

function SavedJobCard({
  job,
  onDelete,
  onUpdate,
}: {
  job: SavedJob;
  onDelete: () => void;
  onUpdate: (patch: Partial<SavedJob>) => void;
}) {
  const [notes, setNotes] = useState(job.notes ?? "");

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-semibold text-sm line-clamp-2">{job.job_title}</h4>
          <p className="text-xs text-muted-foreground truncate">{job.company}</p>
        </div>
        <Badge variant="outline" className="text-[10px]">{job.source}</Badge>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
        {job.location && <span>{job.location}</span>}
        {job.is_remote && <Badge variant="secondary" className="text-[10px] h-5">Remote</Badge>}
      </div>

      <Select value={job.status} onValueChange={(v) => onUpdate({ status: v })}>
        <SelectTrigger className="h-8 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUSES.map((s) => (
            <SelectItem key={s} value={s}>{s}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => {
          if (notes !== (job.notes ?? "")) onUpdate({ notes });
        }}
        placeholder="Add notes..."
        rows={2}
        className="text-xs"
      />

      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onDelete} className="h-7 text-xs">
          <Trash2 className="h-3 w-3" /> Remove
        </Button>
        <Button asChild size="sm" className="h-7 text-xs">
          <a href={job.job_url} target="_blank" rel="noopener noreferrer">
            Open <ExternalLink className="h-3 w-3" />
          </a>
        </Button>
      </div>
    </Card>
  );
}
