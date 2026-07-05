import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useWorkspaceId() {
  const { user } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user) { setWorkspaceId(null); setLoading(false); return; }
      const { data } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1);
      if (!alive) return;
      setWorkspaceId(data?.[0]?.workspace_id ?? null);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [user]);

  return { workspaceId, loading };
}
