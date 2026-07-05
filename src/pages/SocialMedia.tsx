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
import { toast } from "sonner";

export default function SocialMedia() {
  const { workspaceId, loading } = useWorkspaceId();
  const { accounts, upsertMock } = useSocialAccounts(workspaceId);
  const { posts, create, updateSchedule } = useScheduledPosts(workspaceId);
  const { items, update } = useSocialInbox(workspaceId);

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
        onConnect={async p => { await upsertMock(p); toast.success(`${p} connected (demo mode)`); }}
      />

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
          <InboxTab items={items} onUpdate={update} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
