import { useCallback, useState } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { parseCsvFile, type ParsedCampaign } from "@/lib/csv-parser";
import { toast } from "sonner";

interface CsvUploadZoneProps {
  onDataParsed: (data: ParsedCampaign[]) => void;
  compact?: boolean;
}

export function CsvUploadZone({ onDataParsed, compact }: CsvUploadZoneProps) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.match(/\.(csv|xlsx?)$/i)) {
      toast.error("Please upload a .csv or .xlsx file");
      return;
    }
    setLoading(true);
    try {
      const data = await parseCsvFile(file);
      if (data.length === 0) {
        toast.error("No valid rows found in file");
      } else {
        toast.success(`Loaded ${data.length} campaigns from ${file.name}`);
        onDataParsed(data);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to parse file");
    } finally {
      setLoading(false);
    }
  }, [onDataParsed]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  if (loading) {
    return (
      <div className={cn("flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/40 bg-primary/5", compact ? "p-8" : "p-16")}>
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-primary">Analyzing your data...</p>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors cursor-pointer",
        dragging ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/40",
        compact ? "p-8" : "p-16"
      )}
      onClick={() => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".csv,.xlsx,.xls";
        input.onchange = (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (file) handleFile(file);
        };
        input.click();
      }}
    >
      <Upload className={cn("text-muted-foreground", compact ? "h-8 w-8" : "h-12 w-12")} />
      <p className={cn("mt-3 font-medium", compact ? "text-sm" : "text-base")}>
        {compact ? "Upload CSV" : "Drop your ads CSV file here"}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Supports Facebook, Google & TikTok Ads exports (.csv, .xlsx)
      </p>
    </div>
  );
}
