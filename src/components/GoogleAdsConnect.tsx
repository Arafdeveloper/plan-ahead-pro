import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { useGoogleAdsConnection } from "@/hooks/useGoogleAdsConnection";

interface Props {
  workspaceId: string | null;
  onSynced?: () => void;
}

export function GoogleAdsConnect({ workspaceId, onSynced }: Props) {
  const { connection, connecting, syncing, connect, disconnect, sync } = useGoogleAdsConnection(workspaceId);

  return (
    <div className="flex items-center justify-between p-3 rounded-lg border">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-white border flex items-center justify-center">
          <svg className="h-5 w-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.3 0-.6-.1-1.1-.2-1.6H12z"/></svg>
        </div>
        <div>
          <p className="font-medium text-sm">Google Ads</p>
          {connection ? (
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant="outline" className="text-xs text-green-600 border-green-200 bg-green-50">
                <CheckCircle2 className="h-3 w-3 mr-1" /> Connected
              </Badge>
              <span className="text-xs text-muted-foreground">
                {connection.customer_name} ({connection.customer_id})
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 mt-0.5">
              <AlertCircle className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Not connected</span>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {connection ? (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => { await sync(); onSynced?.(); }}
              disabled={syncing}
            >
              {syncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Sync
            </Button>
            <Button variant="ghost" size="sm" onClick={disconnect} className="text-destructive hover:text-destructive">
              Disconnect
            </Button>
          </>
        ) : (
          <Button onClick={connect} disabled={connecting} size="sm">
            {connecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Connect
          </Button>
        )}
      </div>
    </div>
  );
}
