import { useState, useEffect, useRef, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Search, Send, MessageSquare, UserPlus, StickyNote, RefreshCw, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { LabelPill } from "@/components/social/LabelPill";
import { LabelPickerDropdown } from "@/components/social/LabelPickerDropdown";
import { LabelFilterBar } from "@/components/social/LabelFilterBar";
import { CreateLabelModal } from "@/components/social/CreateLabelModal";
import { PageSelector } from "@/components/social/PageSelector";
import { useLabels } from "@/hooks/useLabels";

type Platform = "facebook" | "instagram" | "whatsapp";
type SortMode = "latest" | "unread";

interface Conversation {
  id: string;
  workspace_id: string;
  platform: Platform;
  sender_id: string;
  sender_name: string | null;
  sender_profile_pic: string | null;
  message: string;
  direction: string;
  is_read: boolean;
  lead_id: string | null;
  created_at: string;
  page_id: string | null;
}

interface ConnectedPage {
  id: string;
  page_id: string;
  page_name: string | null;
  page_picture_url: string | null;
  platform: string;
  fan_count?: number | null;
  is_active?: boolean;
}

interface GroupedThread {
  sender_id: string;
  platform: Platform;
  sender_name: string;
  sender_profile_pic: string | null;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
  messages: Conversation[];
  lead_id: string | null;
  page_id: string | null;
}

const formatSenderName = (name: string | null, senderId: string): string => {
  if (name && name !== senderId) return name;
  if (senderId.length > 10) return `User #${senderId.slice(-5)}`;
  return senderId;
};

const platformConfig: Record<Platform, { label: string; color: string; bg: string; icon: string }> = {
  facebook: { label: "Facebook", color: "text-[hsl(220,80%,52%)]", bg: "bg-[hsl(220,80%,95%)]", icon: "f" },
  instagram: { label: "Instagram", color: "text-[hsl(340,80%,50%)]", bg: "bg-[hsl(340,80%,95%)]", icon: "📷" },
  whatsapp: { label: "WhatsApp", color: "text-[hsl(142,70%,40%)]", bg: "bg-[hsl(142,70%,93%)]", icon: "💬" },
};

export default function SocialLeads() {
  const { session } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [platformFilter, setPlatformFilter] = useState<"all" | Platform>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("latest");
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [leadNote, setLeadNote] = useState("");
  const [leadStatus, setLeadStatus] = useState("new");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncingPages, setSyncingPages] = useState(false);
  const [connectedPages, setConnectedPages] = useState<ConnectedPage[]>([]);
  const [selectedPageIds, setSelectedPageIds] = useState<string[]>([]);
  const [loadingPages, setLoadingPages] = useState(false);

  // Label state
  const {
    labels,
    getLabelsForConversation,
    getAppliedLabelIds,
    toggleLabel,
    createLabel,
    conversationLabelCounts,
  } = useLabels(workspaceId);
  const [activeLabelFilter, setActiveLabelFilter] = useState<string | null>(null);
  const [createLabelOpen, setCreateLabelOpen] = useState(false);

  // Get workspace
  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", session.user.id)
      .limit(1)
      .single()
      .then(({ data }) => {
        if (data) setWorkspaceId(data.workspace_id);
      });
  }, [session]);

  // Fetch connected pages
  useEffect(() => {
    if (!workspaceId) return;
    setLoadingPages(true);
    supabase
      .from("connected_pages")
      .select("id, page_id, page_name, page_picture_url, platform, fan_count, is_active")
      .eq("workspace_id", workspaceId)
      .then(({ data }) => {
        setConnectedPages((data as ConnectedPage[]) || []);
        setLoadingPages(false);
      });
  }, [workspaceId]);

  // Fetch conversations
  useEffect(() => {
    if (!workspaceId) return;
    setLoading(true);
    supabase
      .from("social_conversations")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (error) {
          console.error("Fetch error:", error);
          toast.error("Failed to load conversations");
        }
        setConversations((data as Conversation[]) || []);
        setLoading(false);
      });
  }, [workspaceId]);

  // Realtime subscription
  useEffect(() => {
    if (!workspaceId) return;
    const channel = supabase
      .channel("social-inbox")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "social_conversations",
          filter: `workspace_id=eq.${workspaceId}`,
        },
        (payload) => {
          setConversations((prev) => [...prev, payload.new as Conversation]);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [workspaceId]);

  // Group by sender_id + platform into threads
  const threads = useMemo(() => {
    let filtered = conversations;
    if (selectedPageIds.length > 0) {
      filtered = conversations.filter((c) => c.page_id && selectedPageIds.includes(c.page_id));
    }

    const map = new Map<string, GroupedThread>();
    for (const c of filtered) {
      const key = `${c.platform}::${c.sender_id}`;
      if (!map.has(key)) {
        map.set(key, {
          sender_id: c.sender_id,
          platform: c.platform,
          sender_name: formatSenderName(c.sender_name, c.sender_id),
          sender_profile_pic: c.sender_profile_pic || null,
          lastMessage: c.message,
          lastTime: c.created_at,
          unreadCount: 0,
          messages: [],
          lead_id: c.lead_id,
          page_id: c.page_id,
        });
      }
      const thread = map.get(key)!;
      thread.messages.push(c);
      if (c.created_at > thread.lastTime) {
        thread.lastTime = c.created_at;
        thread.lastMessage = c.message;
      }
      if (!c.is_read && c.direction === "inbound") thread.unreadCount++;
      if (c.lead_id) thread.lead_id = c.lead_id;
    }
    let arr = Array.from(map.values());

    // Platform filter
    if (platformFilter !== "all") arr = arr.filter((t) => t.platform === platformFilter);

    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      arr = arr.filter((t) => t.sender_name.toLowerCase().includes(q) || t.lastMessage.toLowerCase().includes(q));
    }

    // Label filter
    if (activeLabelFilter) {
      arr = arr.filter((thread) => {
        const msgIds = thread.messages.map((m) => m.id);
        const appliedIds = getAppliedLabelIds(msgIds);
        return appliedIds.includes(activeLabelFilter);
      });
    }

    // Sort
    arr.sort((a, b) => {
      if (sortMode === "unread") return b.unreadCount - a.unreadCount || new Date(b.lastTime).getTime() - new Date(a.lastTime).getTime();
      return new Date(b.lastTime).getTime() - new Date(a.lastTime).getTime();
    });
    return arr;
  }, [conversations, platformFilter, searchQuery, sortMode, selectedPageIds, activeLabelFilter, getAppliedLabelIds]);

  const activeThread = threads.find((t) => `${t.platform}::${t.sender_id}` === selectedThread);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages.length]);

  // Send reply
  const handleSendReply = async () => {
    if (!replyText.trim() || !activeThread || !workspaceId) return;
    setSending(true);
    try {
      const { data: { session: sess } } = await supabase.auth.getSession();
      if (!sess?.access_token) throw new Error("No session");

      const res = await fetch(
        `https://vwcrqqwbxgpazfpdidfp.supabase.co/functions/v1/meta-reply`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sess.access_token}`,
            apikey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y3JxcXdieGdwYXpmcGRpZGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2Njk0OTksImV4cCI6MjA5MTI0NTQ5OX0._lvRKIN-tA-VgAHucklyKaVQT1hqczctZSiTeT6z-z0",
          },
          body: JSON.stringify({
            platform: activeThread.platform,
            recipient_id: activeThread.sender_id,
            message: replyText.trim(),
            workspace_id: workspaceId,
            page_id: activeThread.page_id,
          }),
        }
      );
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Send failed");
      setReplyText("");
      toast.success("Message sent!");
    } catch (err: any) {
      toast.error(err.message || "Failed to send message");
    }
    setSending(false);
  };

  // Convert to lead
  const handleConvertToLead = async () => {
    if (!activeThread || !workspaceId) return;
    try {
      const { data, error } = await supabase.from("leads").insert({
        workspace_id: workspaceId,
        name: activeThread.sender_name,
        source: activeThread.platform,
        status: "new",
        notes: `Converted from ${activeThread.platform} conversation`,
      }).select("id").single();
      if (error) throw error;

      const ids = activeThread.messages.map((m) => m.id);
      await supabase.from("social_conversations").update({ lead_id: data.id }).in("id", ids);
      setConversations((prev) => prev.map((c) => ids.includes(c.id) ? { ...c, lead_id: data.id } : c));
      toast.success("Lead created!");
    } catch {
      toast.error("Failed to convert to lead");
    }
  };

  const getInitials = (name: string) => name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  const handleToggleLabel = (thread: GroupedThread, labelId: string) => {
    if (!session?.user?.id) return;
    const msgIds = thread.messages.map((m) => m.id);
    toggleLabel(msgIds, labelId, session.user.id);
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden rounded-xl border border-border bg-card">
      {/* Column 1 — Conversation List */}
      <div className="w-[280px] shrink-0 border-r border-border flex flex-col">
        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" /> Social Leads
            </h2>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs gap-1"
              disabled={syncing || !workspaceId}
              onClick={async () => {
                if (!workspaceId) return;
                setSyncing(true);
                try {
                  const { data, error } = await supabase
                    .from("social_conversations")
                    .select("*")
                    .eq("workspace_id", workspaceId)
                    .order("created_at", { ascending: true });
                  if (error) throw error;
                  setConversations((data as Conversation[]) || []);
                  toast.success("Inbox synced!");
                } catch {
                  toast.error("Sync failed");
                }
                setSyncing(false);
              }}
            >
              {syncing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
              Sync
            </Button>
          </div>
          {/* Page Selector */}
          {connectedPages.length > 0 && (
            <div className="space-y-1">
              <PageSelector
                pages={connectedPages}
                selectedPageIds={selectedPageIds}
                onTogglePage={(pageId) => {
                  if (pageId === "all") {
                    setSelectedPageIds([]);
                  } else {
                    setSelectedPageIds((prev) =>
                      prev.includes(pageId)
                        ? prev.filter((id) => id !== pageId)
                        : [...prev, pageId]
                    );
                  }
                }}
                unreadCounts={(() => {
                  const counts: Record<string, number> = {};
                  conversations.forEach((c) => {
                    if (c.page_id && !c.is_read && c.direction === "inbound") {
                      counts[c.page_id] = (counts[c.page_id] || 0) + 1;
                    }
                  });
                  return counts;
                })()}
              />
              <Button
                size="sm"
                variant="ghost"
                className="h-6 text-[10px] gap-1 text-muted-foreground hover:text-foreground w-full"
                disabled={syncingPages || !workspaceId}
                onClick={async () => {
                  if (!workspaceId) return;
                  setSyncingPages(true);
                  try {
                    const { data: { session: sess } } = await supabase.auth.getSession();
                    if (!sess?.access_token) throw new Error("Not authenticated");
                    const res = await fetch(
                      `https://vwcrqqwbxgpazfpdidfp.supabase.co/functions/v1/facebook-list-pages`,
                      {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          Authorization: `Bearer ${sess.access_token}`,
                          apikey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y3JxcXdieGdwYXpmcGRpZGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2Njk0OTksImV4cCI6MjA5MTI0NTQ5OX0._lvRKIN-tA-VgAHucklyKaVQT1hqczctZSiTeT6z-z0",
                        },
                        body: JSON.stringify({ workspace_id: workspaceId }),
                      }
                    );
                    const pageData = await res.json();
                    if (pageData.pages?.length) {
                      const { data: pgs } = await supabase
                        .from("connected_pages")
                        .select("id, page_id, page_name, page_picture_url, platform, fan_count, is_active")
                        .eq("workspace_id", workspaceId);
                      setConnectedPages((pgs as ConnectedPage[]) || []);
                    }
                    toast.success(`${pageData.pages?.length || 0} pages synced from Meta`);
                  } catch {
                    toast.error("Failed to sync pages");
                  }
                  setSyncingPages(false);
                }}
              >
                {syncingPages ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <RefreshCw className="h-2.5 w-2.5" />}
                Sync Pages from Meta
              </Button>
            </div>
          )}
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search conversations…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>
          <Tabs value={platformFilter} onValueChange={(v) => setPlatformFilter(v as any)}>
            <TabsList className="w-full h-8">
              <TabsTrigger value="all" className="text-xs flex-1">All</TabsTrigger>
              <TabsTrigger value="facebook" className="text-xs flex-1">FB</TabsTrigger>
              <TabsTrigger value="instagram" className="text-xs flex-1">IG</TabsTrigger>
              <TabsTrigger value="whatsapp" className="text-xs flex-1">WA</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-1">
            <Button size="sm" variant={sortMode === "latest" ? "default" : "ghost"} className="text-xs h-6 px-2" onClick={() => setSortMode("latest")}>Latest</Button>
            <Button size="sm" variant={sortMode === "unread" ? "default" : "ghost"} className="text-xs h-6 px-2" onClick={() => setSortMode("unread")}>Unread</Button>
          </div>

          {/* Label Filter Bar */}
          <LabelFilterBar
            labels={labels}
            activeLabelId={activeLabelFilter}
            onSelect={setActiveLabelFilter}
            conversationLabelCounts={conversationLabelCounts}
          />
        </div>
        <Separator />
        <ScrollArea className="flex-1">
          {loading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">Loading…</div>
          ) : threads.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">No conversations yet</div>
          ) : (
            threads.map((thread) => {
              const key = `${thread.platform}::${thread.sender_id}`;
              const active = selectedThread === key;
              const cfg = platformConfig[thread.platform];
              const threadMsgIds = thread.messages.map((m) => m.id);
              const threadLabels = getLabelsForConversation(threadMsgIds);
              const appliedIds = getAppliedLabelIds(threadMsgIds);

              return (
                <button
                  key={key}
                  onClick={() => setSelectedThread(key)}
                  className={`w-full text-left px-3 py-2.5 flex items-start gap-2.5 transition-colors border-b border-border/50 hover:bg-accent/50 ${active ? "bg-accent" : ""} ${thread.unreadCount > 0 ? "bg-primary/5" : ""}`}
                >
                  <div className="h-8 w-8 rounded-full shrink-0 overflow-hidden">
                    {thread.sender_profile_pic ? (
                      <img src={thread.sender_profile_pic} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className={`h-full w-full flex items-center justify-center text-xs font-bold ${cfg.bg} ${cfg.color}`}>
                        {getInitials(thread.sender_name)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium truncate text-foreground">{thread.sender_name}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {formatDistanceToNow(new Date(thread.lastTime), { addSuffix: false })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Badge variant="outline" className={`text-[9px] px-1 py-0 h-3.5 ${cfg.color} border-current/20`}>{cfg.label}</Badge>
                      {thread.unreadCount > 0 && (
                        <span className="ml-auto h-2 w-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    {(() => {
                      const page = connectedPages.find(p => p.page_id === thread.page_id);
                      return page ? (
                        <div className="flex items-center gap-1 mt-0.5">
                          {page.page_picture_url ? (
                            <img src={page.page_picture_url} alt="" className="h-3.5 w-3.5 rounded-full object-cover" />
                          ) : null}
                          <span className="text-[10px] text-muted-foreground truncate">{page.page_name}</span>
                        </div>
                      ) : null;
                    })()}
                    {/* Label pills on conversation row */}
                    {threadLabels.length > 0 && (
                      <div className="flex flex-wrap gap-0.5 mt-1">
                        {threadLabels.map((label) => (
                          <LabelPill
                            key={label.id}
                            name={label.name}
                            color={label.color}
                            icon={label.icon}
                            onRemove={() => handleToggleLabel(thread, label.id)}
                          />
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{thread.lastMessage}</p>
                  </div>
                </button>
              );
            })
          )}
        </ScrollArea>
      </div>

      {/* Column 2 — Chat Window */}
      <div className="flex-1 flex flex-col min-w-0">
        {!activeThread ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
            <div className="text-center space-y-2">
              <MessageSquare className="h-10 w-10 mx-auto text-muted-foreground/40" />
              <p>Select a conversation to start</p>
            </div>
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full overflow-hidden">
                  {activeThread.sender_profile_pic ? (
                    <img src={activeThread.sender_profile_pic} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className={`h-full w-full flex items-center justify-center text-xs font-bold ${platformConfig[activeThread.platform].bg} ${platformConfig[activeThread.platform].color}`}>
                      {getInitials(activeThread.sender_name)}
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold text-foreground">{activeThread.sender_name}</span>
                    <Badge variant="outline" className={`ml-1 text-[10px] ${platformConfig[activeThread.platform].color}`}>
                      {platformConfig[activeThread.platform].label}
                    </Badge>
                  </div>
                  {(() => {
                    const page = connectedPages.find(p => p.page_id === activeThread.page_id);
                    return page ? (
                      <div className="flex items-center gap-1 mt-0.5">
                        {page.page_picture_url ? (
                          <img src={page.page_picture_url} alt="" className="h-4 w-4 rounded-full object-cover" />
                        ) : null}
                        <span className="text-xs text-muted-foreground">{page.page_name}</span>
                      </div>
                    ) : null;
                  })()}
                  {/* Labels in chat header */}
                  {(() => {
                    const msgIds = activeThread.messages.map((m) => m.id);
                    const threadLabels = getLabelsForConversation(msgIds);
                    const appliedIds = getAppliedLabelIds(msgIds);
                    return (
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        {threadLabels.map((label) => (
                          <LabelPill
                            key={label.id}
                            name={label.name}
                            color={label.color}
                            icon={label.icon}
                            size="md"
                            onRemove={() => handleToggleLabel(activeThread, label.id)}
                          />
                        ))}
                        <LabelPickerDropdown
                          labels={labels}
                          appliedLabelIds={appliedIds}
                          onToggle={(labelId) => handleToggleLabel(activeThread, labelId)}
                          onCreateNew={() => setCreateLabelOpen(true)}
                        />
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!activeThread.lead_id && (
                  <Button size="sm" variant="outline" className="text-xs gap-1" onClick={handleConvertToLead}>
                    <UserPlus className="h-3.5 w-3.5" /> Convert to Lead
                  </Button>
                )}
                {activeThread.lead_id && (
                  <Badge className="bg-primary/10 text-primary border-primary/20">Lead Created</Badge>
                )}
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-3 max-w-2xl mx-auto">
                {activeThread.messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.direction === "outbound" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[70%] rounded-2xl px-3.5 py-2 text-sm ${msg.direction === "outbound" ? "bg-primary text-primary-foreground rounded-br-md" : "bg-muted text-foreground rounded-bl-md"}`}>
                      <p>{msg.message}</p>
                      <span className={`text-[10px] mt-1 block ${msg.direction === "outbound" ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                        {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            </ScrollArea>

            {/* Reply input */}
            <div className="p-3 border-t border-border">
              <div className="flex gap-2 max-w-2xl mx-auto">
                <Input
                  placeholder="Type a message…"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendReply()}
                  className="flex-1"
                  disabled={sending}
                />
                <Button size="icon" onClick={handleSendReply} disabled={sending || !replyText.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Column 3 — Lead Info Panel */}
      <div className="w-[260px] shrink-0 border-l border-border flex flex-col">
        {!activeThread ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-xs p-4 text-center">
            Select a conversation to view details
          </div>
        ) : (
          <ScrollArea className="flex-1">
            <div className="p-4 space-y-4">
              {/* Sender info */}
              <div className="space-y-2">
                <div className="h-12 w-12 rounded-full overflow-hidden mx-auto">
                  {activeThread.sender_profile_pic ? (
                    <img src={activeThread.sender_profile_pic} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className={`h-full w-full flex items-center justify-center text-lg font-bold ${platformConfig[activeThread.platform].bg} ${platformConfig[activeThread.platform].color}`}>
                      {getInitials(activeThread.sender_name)}
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <p className="font-semibold text-sm text-foreground">{activeThread.sender_name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{activeThread.platform}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    First contact: {new Date(activeThread.messages[0]?.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Labels section in side panel */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Labels</p>
                {(() => {
                  const msgIds = activeThread.messages.map((m) => m.id);
                  const threadLabels = getLabelsForConversation(msgIds);
                  const appliedIds = getAppliedLabelIds(msgIds);
                  return (
                    <div className="flex flex-wrap gap-1">
                      {threadLabels.map((label) => (
                        <LabelPill
                          key={label.id}
                          name={label.name}
                          color={label.color}
                          icon={label.icon}
                          size="md"
                          onRemove={() => handleToggleLabel(activeThread, label.id)}
                        />
                      ))}
                      <LabelPickerDropdown
                        labels={labels}
                        appliedLabelIds={appliedIds}
                        onToggle={(labelId) => handleToggleLabel(activeThread, labelId)}
                        onCreateNew={() => setCreateLabelOpen(true)}
                      />
                    </div>
                  );
                })()}
              </div>

              <Separator />

              {/* Quick actions */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Quick Actions</p>
                {!activeThread.lead_id ? (
                  <Button size="sm" variant="outline" className="w-full text-xs gap-1" onClick={handleConvertToLead}>
                    <UserPlus className="h-3.5 w-3.5" /> Mark as Lead
                  </Button>
                ) : (
                  <Badge className="w-full justify-center bg-primary/10 text-primary">Already a Lead</Badge>
                )}
              </div>

              <Separator />

              {/* Lead status */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Lead Status</p>
                <Select value={leadStatus} onValueChange={setLeadStatus}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="contacted">Contacted</SelectItem>
                    <SelectItem value="qualified">Qualified</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              {/* Notes */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <StickyNote className="h-3 w-3" /> Notes
                </p>
                <Textarea
                  placeholder="Add notes…"
                  value={leadNote}
                  onChange={(e) => setLeadNote(e.target.value)}
                  className="text-xs min-h-[80px] resize-none"
                />
              </div>

              <Separator />

              {/* Stats */}
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Conversation Stats</p>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-muted/50">
                    <p className="text-lg font-semibold text-foreground">{activeThread.messages.length}</p>
                    <p className="text-[10px] text-muted-foreground">Messages</p>
                  </div>
                  <div className="p-2 rounded-lg bg-muted/50">
                    <p className="text-lg font-semibold text-foreground">{activeThread.unreadCount}</p>
                    <p className="text-[10px] text-muted-foreground">Unread</p>
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Create Label Modal */}
      <CreateLabelModal
        open={createLabelOpen}
        onOpenChange={setCreateLabelOpen}
        onSave={(name, color, icon) => {
          if (session?.user?.id) {
            createLabel(name, color, icon, session.user.id);
          }
        }}
      />
    </div>
  );
}
