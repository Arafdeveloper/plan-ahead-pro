import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import { useSocialAccounts } from "@/hooks/useSocialAccounts";
import { useScheduledPosts } from "@/hooks/useScheduledPosts";
import { useSocialInbox } from "@/hooks/useSocialInbox";
import { ConnectedAccountsBar } from "@/components/social-media/ConnectedAccountsBar";
import { ComposerTab } from "@/components/social-media/ComposerTab";
import { CalendarTab } from "@/components/social-media/CalendarTab";
import { AnalyticsTab } from "@/components/social-media/AnalyticsTab";
import { InboxTab } from "@/components/social-media/InboxTab";
import { AccountSelectionDialog } from "@/components/social/AccountSelectionDialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const SUPABASE_URL = "https://vwcrqqwbxgpazfpdidfp.supabase.co";
const SUPABASE_ANON =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y3JxcXdieGdwYXpmcGRpZGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2Njk0OTksImV4cCI6MjA5MTI0NTQ5OX0._lvRKIN-tA-VgAHucklyKaVQT1hqczctZSiTeT6z-z0";

export default function SocialMedia() {
  const { workspaceId, loading } = useWorkspaceId();
  const { accounts, loading: accountsLoading, refresh } = useSocialAccounts(workspaceId);
  const { posts, create, updateSchedule } = useScheduledPosts(workspaceId);
  const selectedInboxPageIds = useMemo(() => {
    return Array.from(new Set(
      accounts
        .filter((account) => account.is_connected && account.platform === "facebook" && account.account_id)
        .map((account) => account.account_id as string)
    ));
  }, [accounts]);
  const inboxPageScope = accountsLoading ? null : selectedInboxPageIds;
  const { items, loading: inboxLoading, syncing: inboxSyncing, syncFromMeta, update } = useSocialInbox(workspaceId, inboxPageScope);
  const [searchParams, setSearchParams] = useSearchParams();
  const [pickerPlatform, setPickerPlatform] = useState<"facebook" | "instagram" | null>(null);

  useEffect(() => {
    const select = searchParams.get("select");
    if (searchParams.get("fb_connected") === "true") {
      toast.success("Facebook connected");
      refresh();
      searchParams.delete("fb_connected");
      if (select === "fb") setPickerPlatform("facebook");
    }
    if (searchParams.get("ig_connected") === "true") {
      toast.success("Instagram connected");
      refresh();
      searchParams.delete("ig_connected");
      if (select === "ig") setPickerPlatform("instagram");
    }
    if (select) { searchParams.delete("select"); searchParams.delete("count"); }
    const err = searchParams.get("fb_error");
    if (err) {
      const message = err === "instagram_permission_missing"
        ? "Instagram permission was not approved. Please allow instagram_basic when reconnecting."
        : err === "no_instagram"
          ? "No Instagram Business/Creator account found on the Facebook Pages you selected."
          : `Facebook connection failed: ${err}`;
      toast.error(message);
      searchParams.delete("fb_error");
    }
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, setSearchParams, refresh]);

  const handleConnect = async (platform: string) => {
    if (!workspaceId) return;
    if (platform === "linkedin") {
      toast.info("LinkedIn connect coming soon.");
      return;
    }
    const purpose = platform === "instagram" ? "instagram" : "social";
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${SUPABASE_URL}/functions/v1/facebook-oauth`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
          apikey: SUPABASE_ANON,
        },
        body: JSON.stringify({ workspace_id: workspaceId, purpose }),
      });
      const { url, error } = await res.json();
      if (error) throw new Error(error);
      window.location.href = url;
    } catch (e: any) {
      toast.error(e.message ?? "Failed to start Facebook OAuth");
    }
  };

  if (loading) return <div className="text-sm text-muted-foreground">Loading…</div>;
  if (!workspaceId) return <div className="text-sm text-muted-foreground">No workspace found.</div>;

  return (
    <div className="space-y-6 font-display">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">Social Media Manager</h1>
        <p className="text-sm text-muted-foreground">Compose, schedule, and monitor your presence across platforms.</p>
      </div>

      <ConnectedAccountsBar
        accounts={accounts}
        onConnect={handleConnect}
        onManage={(p) => setPickerPlatform(p as "facebook" | "instagram")}
      />

      {pickerPlatform && workspaceId && (
        <AccountSelectionDialog
          open={!!pickerPlatform}
          platform={pickerPlatform}
          workspaceId={workspaceId}
          onClose={() => setPickerPlatform(null)}
          onSaved={refresh}
        />
      )}

      <Tabs defaultValue="composer" className="w-full">
        <TabsList className="grid w-full grid-cols-4 md:w-auto md:inline-flex">
          <TabsTrigger value="composer">Composer</TabsTrigger>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
        </TabsList>
        <TabsContent value="composer" className="mt-4">
          <ComposerTab accounts={accounts} onCreate={create} />
        </TabsContent>
        <TabsContent value="calendar" className="mt-4">
          <CalendarTab posts={posts} onReschedule={updateSchedule} />
        </TabsContent>
        <TabsContent value="analytics" className="mt-4">
          <AnalyticsTab />
        </TabsContent>
        <TabsContent value="inbox" className="mt-4">
          <InboxTab
            items={items}
            loading={inboxLoading}
            syncing={inboxSyncing}
            selectedPageIds={selectedInboxPageIds}
            onSync={syncFromMeta}
            onUpdate={update}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
