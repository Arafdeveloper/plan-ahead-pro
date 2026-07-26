import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export interface SimpleClient {
  id: string;
  name: string;
  color: string;
}

export function useClientsList() {
  const { workspaceId } = useWorkspaceId();
  const [clients, setClients] = useState<SimpleClient[]>([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!workspaceId) return;
      const { data } = await supabase
        .from("clients")
        .select("id,name,color")
        .eq("workspace_id", workspaceId)
        .is("deleted_at", null)
        .order("position", { ascending: true });
      if (alive) setClients((data ?? []) as SimpleClient[]);
    })();
    return () => {
      alive = false;
    };
  }, [workspaceId]);

  return clients;
}
