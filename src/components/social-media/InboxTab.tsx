import { useMemo, useState } from "react";
import { Facebook, Instagram, Linkedin, Sparkles, Star, MailOpen, Loader2, Send, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { InboxItem } from "@/hooks/useSocialInbox";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "facebook", label: "Facebook", Icon: Facebook, color: "text-brand-fb" },
  { key: "instagram", label: "Instagram", Icon: Instagram, color: "text-[hsl(var(--brand-ig-to))]" },
  { key: "linkedin", label: "LinkedIn", Icon: Linkedin, color: "text-brand-li" },
];

interface Props {
  items: InboxItem[];
  loading?: boolean;
  syncing?: boolean;
  onSync?: () => Promise<void>;
  onUpdate: (id: string, patch: Partial<InboxItem>) => Promise<void>;
}

type Thread = {
  key: string;
  page_id: string | null;
  sender_id: string | null;
  sender_name: string | null;
  platform: string;
  latest: InboxItem;
  unread: number;
  messages: InboxItem[];
};

export function InboxTab({ items, loading = false, syncing = false, onSync, onUpdate }: Props) {
  const [filter, setFilter] = useState("all");
  const [pageFilter, setPageFilter] = useState<string>("all");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [sending, setSending] = useState(false);

  // Distinct pages appearing in the current data
  const pageOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const i of items) {
      if (i.page_id) map.set(i.page_id, i.page_id);
    }
    return Array.from(map.keys());
  }, [items]);

  // Group messages into one thread per (page_id, sender_id)
  const threads = useMemo<Thread[]>(() => {
    const map = new Map<string, Thread>();
    // items are already newest-first from the query
    const sortedAsc = [...items].sort((a, b) => a.created_at.localeCompare(b.created_at));
    for (const m of sortedAsc) {
      if (filter !== "all" && m.platform !== filter) continue;
      if (pageFilter !== "all" && m.page_id !== pageFilter) continue;
      const key = `${m.page_id ?? "_"}::${m.sender_id ?? "_"}`;
      const existing = map.get(key);
      if (existing) {
        existing.messages.push(m);
        existing.latest = m;
        if (!m.is_read && m.type !== "outbound") existing.unread += 1;
        // Prefer a real name over "You"
        if ((!existing.sender_name || existing.sender_name === "You") && m.sender_name && m.sender_name !== "You") {
          existing.sender_name = m.sender_name;
        }
      } else {
        map.set(key, {
          key,
          page_id: m.page_id ?? null,
          sender_id: m.sender_id,
          sender_name: m.sender_name && m.sender_name !== "You" ? m.sender_name : null,
          platform: m.platform,
          latest: m,
          unread: !m.is_read && m.type !== "outbound" ? 1 : 0,
          messages: [m],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.latest.created_at.localeCompare(a.latest.created_at));
  }, [items, filter, pageFilter]);

  const active = threads.find(t => t.key === activeKey) ?? threads[0] ?? null;

  const runAIReply = async () => {
    if (!active) return;
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("social-ai", {
        body: { action: "reply", message: active.latest.message, platform: active.platform },
      });
      if (error) throw error;
      if ((data as any)?.text) setReply((data as any).text);
    } catch (e: any) { toast.error(e.message); }
    finally { setAiLoading(false); }
  };

  const sendReply = async () => {
    if (!active || !reply.trim()) return;
    if (!active.sender_id) {
      toast.error("This message has no sender ID to reply to.");
      return;
    }
    setSending(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Not signed in");
      const res = await fetch(
        "https://vwcrqqwbxgpazfpdidfp.supabase.co/functions/v1/meta-reply",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y3JxcXdieGdwYXpmcGRpZGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2Njk0OTksImV4cCI6MjA5MTI0NTQ5OX0._lvRKIN-tA-VgAHucklyKaVQT1hqczctZSiTeT6z-z0",
          },
          body: JSON.stringify({
            platform: active.platform,
            recipient_id: active.sender_id,
            message: reply.trim(),
            workspace_id: active.latest.workspace_id,
            page_id: active.page_id,
          }),
        }
      );
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Send failed");
      toast.success("Reply sent");
      setReply("");
    } catch (e: any) {
      toast.error(e.message ?? "Failed to send reply");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center gap-1 border-b border-border p-2">
          <div className="flex flex-1 flex-wrap gap-1">
            {FILTERS.map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                  filter === f.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
                )}
              >
                {f.Icon && <f.Icon className="h-3 w-3" />}{f.label}
              </button>
            ))}
          </div>
          {onSync && (
            <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" disabled={syncing} onClick={onSync}>
              {syncing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
              Sync
            </Button>
          )}
        </div>
        {pageOptions.length > 1 && (
          <div className="border-b border-border p-2">
            <Select value={pageFilter} onValueChange={setPageFilter}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="All pages" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All pages</SelectItem>
                {pageOptions.map(pid => (
                  <SelectItem key={pid} value={pid}>Page {pid}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="max-h-[540px] overflow-y-auto">
          {loading && threads.length === 0 && (
            <div className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          )}
          {!loading && threads.length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">No messages yet.</div>
          )}
          {threads.map(t => {
            const P = t.platform === "facebook" ? Facebook : t.platform === "instagram" ? Instagram : Linkedin;
            const preview = t.latest.type === "outbound" ? `You: ${t.latest.message}` : t.latest.message;
            return (
              <button
                key={t.key}
                onClick={() => {
                  setActiveKey(t.key);
                  t.messages.forEach(m => { if (!m.is_read) onUpdate(m.id, { is_read: true }); });
                }}
                className={cn(
                  "flex w-full items-start gap-2 border-b border-border px-3 py-2.5 text-left transition-colors hover:bg-accent",
                  active?.key === t.key && "bg-accent"
                )}
              >
                <div className="mt-0.5 h-8 w-8 shrink-0 rounded-full bg-muted" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={cn("truncate text-sm", t.unread > 0 ? "font-semibold text-foreground" : "text-foreground")}>
                      {t.sender_name ?? "Unknown"}
                    </span>
                    <P className="h-3 w-3 shrink-0 text-muted-foreground" />
                    <span className="ml-auto text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(t.latest.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{preview}</div>
                </div>
                {t.unread > 0 && (
                  <div className="mt-1 flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                    {t.unread}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex min-h-[540px] flex-col rounded-xl border border-border bg-card">
        {!active ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            Select a message to view.
          </div>
        ) : (
          <>
            <div className="border-b border-border p-4">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-full bg-muted" />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm font-semibold text-foreground">{active.sender_name ?? "Unknown"}</div>
                  <div className="text-xs capitalize text-muted-foreground">
                    {active.platform} · {active.messages.length} message{active.messages.length === 1 ? "" : "s"}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onUpdate(active.latest.id, { is_read: !active.latest.is_read })}
                  className="gap-1"
                >
                  <MailOpen className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {active.messages.map(m => {
                const outbound = m.type === "outbound";
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "max-w-[80%] rounded-2xl px-3 py-2 text-sm",
                      outbound
                        ? "ml-auto rounded-tr-sm bg-primary text-primary-foreground"
                        : "rounded-tl-sm bg-muted text-foreground"
                    )}
                  >
                    {m.message}
                    <div className={cn("mt-0.5 text-[10px]", outbound ? "text-primary-foreground/70" : "text-muted-foreground")}>
                      {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-border p-3">
              <div className="mb-2 flex justify-end">
                <Button size="sm" onClick={runAIReply} disabled={aiLoading} className="gap-1">
                  {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} AI Reply
                </Button>
              </div>
              <div className="flex gap-2">
                <Textarea value={reply} onChange={e => setReply(e.target.value)} placeholder="Write a reply…" className="min-h-[60px] flex-1" />
                <Button size="icon" disabled={!reply.trim() || sending} onClick={sendReply}>
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
