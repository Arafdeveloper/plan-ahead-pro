import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ExternalLink, Loader2, Save, Eye } from "lucide-react";
import { useClarityProjectId } from "@/hooks/useClarityProjectId";
import { toast } from "sonner";

export function ClarityTab() {
  const { projectId, loading, saving, save } = useClarityProjectId();
  const [value, setValue] = useState("");

  useEffect(() => { setValue(projectId ?? ""); }, [projectId]);

  const handleSave = async () => {
    const { error } = await save(value);
    if (error) toast.error("Failed to save: " + error.message);
    else toast.success(value.trim() ? "Clarity Project ID saved" : "Clarity disconnected");
  };

  const dashboardUrl = projectId
    ? `https://clarity.microsoft.com/projects/view/${projectId}/dashboard`
    : null;

  return (
    <div className="space-y-4 max-w-3xl">
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div>
            <h3 className="font-semibold">Microsoft Clarity</h3>
            <p className="text-sm text-muted-foreground">
              Connect this workspace to a Clarity project to enable heatmaps and session recordings.
              Each client workspace can use its own Project ID.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="clarity-id">Project ID</Label>
            <div className="flex gap-2">
              <Input
                id="clarity-id"
                placeholder="e.g. abc123xyz"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                disabled={loading || saving}
              />
              <Button onClick={handleSave} disabled={loading || saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
                Save
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Find it in clarity.microsoft.com → Settings → Setup.
            </p>
          </div>

          {dashboardUrl && (
            <div className="flex flex-wrap gap-2 pt-2 border-t">
              <Button asChild variant="outline" size="sm">
                <a href={dashboardUrl} target="_blank" rel="noreferrer">
                  <Eye className="h-3.5 w-3.5 mr-1.5" /> Open Dashboard
                  <ExternalLink className="h-3 w-3 ml-1.5" />
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`https://clarity.microsoft.com/projects/view/${projectId}/heatmaps`} target="_blank" rel="noreferrer">
                  Heatmaps <ExternalLink className="h-3 w-3 ml-1.5" />
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`https://clarity.microsoft.com/projects/view/${projectId}/impressions`} target="_blank" rel="noreferrer">
                  Recordings <ExternalLink className="h-3 w-3 ml-1.5" />
                </a>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {projectId && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground mb-2">
              Tracking is active on this app. Data will appear in your Clarity dashboard within a few minutes.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
