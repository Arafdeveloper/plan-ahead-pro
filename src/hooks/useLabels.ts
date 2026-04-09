import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Label {
  id: string;
  workspace_id: string;
  name: string;
  color: string;
  icon: string;
}

export interface ConversationLabel {
  id: string;
  conversation_id: string;
  label_id: string;
}

export function useLabels(workspaceId: string | null) {
  const [labels, setLabels] = useState<Label[]>([]);
  const [conversationLabels, setConversationLabels] = useState<ConversationLabel[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch labels
  useEffect(() => {
    if (!workspaceId) return;
    setLoading(true);
    supabase
      .from("labels")
      .select("id, workspace_id, name, color, icon")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (error) console.error("Labels fetch error:", error);
        setLabels((data as Label[]) || []);
        setLoading(false);
      });
  }, [workspaceId]);

  // Fetch conversation labels
  useEffect(() => {
    if (!workspaceId) return;
    supabase
      .from("conversation_labels")
      .select("id, conversation_id, label_id")
      .then(({ data, error }) => {
        if (error) console.error("Conv labels fetch error:", error);
        setConversationLabels((data as ConversationLabel[]) || []);
      });
  }, [workspaceId]);

  const getLabelsForConversation = useCallback(
    (conversationIds: string[]) => {
      const labelIds = conversationLabels
        .filter((cl) => conversationIds.includes(cl.conversation_id))
        .map((cl) => cl.label_id);
      const unique = [...new Set(labelIds)];
      return labels.filter((l) => unique.includes(l.id));
    },
    [labels, conversationLabels]
  );

  const getAppliedLabelIds = useCallback(
    (conversationIds: string[]) => {
      const labelIds = conversationLabels
        .filter((cl) => conversationIds.includes(cl.conversation_id))
        .map((cl) => cl.label_id);
      return [...new Set(labelIds)];
    },
    [conversationLabels]
  );

  const toggleLabel = useCallback(
    async (conversationIds: string[], labelId: string, userId: string) => {
      // Check if any conversation already has this label
      const existing = conversationLabels.find(
        (cl) => conversationIds.includes(cl.conversation_id) && cl.label_id === labelId
      );

      if (existing) {
        // Remove from all conversations in thread
        const toRemove = conversationLabels.filter(
          (cl) => conversationIds.includes(cl.conversation_id) && cl.label_id === labelId
        );
        const ids = toRemove.map((cl) => cl.id);
        const { error } = await supabase.from("conversation_labels").delete().in("id", ids);
        if (error) {
          toast.error("Failed to remove label");
          return;
        }
        setConversationLabels((prev) => prev.filter((cl) => !ids.includes(cl.id)));
      } else {
        // Add to first conversation in thread (representative)
        const convId = conversationIds[0];
        const { data, error } = await supabase
          .from("conversation_labels")
          .insert({ conversation_id: convId, label_id: labelId, added_by: userId })
          .select("id, conversation_id, label_id")
          .single();
        if (error) {
          toast.error("Failed to add label");
          return;
        }
        setConversationLabels((prev) => [...prev, data as ConversationLabel]);
      }
    },
    [conversationLabels]
  );

  const createLabel = useCallback(
    async (name: string, color: string, icon: string, userId: string) => {
      if (!workspaceId) return;
      const { data, error } = await supabase
        .from("labels")
        .insert({ workspace_id: workspaceId, name, color, icon, created_by: userId })
        .select("id, workspace_id, name, color, icon")
        .single();
      if (error) {
        toast.error("Failed to create label");
        return;
      }
      setLabels((prev) => [...prev, data as Label]);
      toast.success(`Label "${name}" created!`);
    },
    [workspaceId]
  );

  // Count conversations per label
  const conversationLabelCounts = conversationLabels.reduce<Record<string, number>>((acc, cl) => {
    acc[cl.label_id] = (acc[cl.label_id] || 0) + 1;
    return acc;
  }, {});

  return {
    labels,
    conversationLabels,
    loading,
    getLabelsForConversation,
    getAppliedLabelIds,
    toggleLabel,
    createLabel,
    conversationLabelCounts,
  };
}
