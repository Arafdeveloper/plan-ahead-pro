import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export interface ClientDocument {
  id: string;
  workspace_id: string;
  client_id: string;
  file_name: string;
  file_path: string;
  file_size: number | null;
  folder: string;
  uploaded_by: string | null;
  uploaded_at: string;
}

export const BUCKET = "client-files";

export function useClientDocuments(clientId?: string) {
  const { workspaceId } = useWorkspaceId();
  const { user } = useAuth();
  const [docs, setDocs] = useState<ClientDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    if (!clientId) return;
    const { data } = await supabase
      .from("client_documents")
      .select("*")
      .eq("client_id", clientId)
      .order("uploaded_at", { ascending: false });
    setDocs((data ?? []) as ClientDocument[]);
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  const upload = useCallback(
    async (file: File, folder = "General") => {
      if (!workspaceId || !clientId) return { error: new Error("Missing context") };
      setUploading(true);
      const safe = file.name.replace(/[^\w.\-]/g, "_");
      const path = `${workspaceId}/${clientId}/${Date.now()}-${safe}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file);
      if (upErr) {
        setUploading(false);
        return { error: upErr };
      }
      const { error } = await supabase.from("client_documents").insert({
        workspace_id: workspaceId,
        client_id: clientId,
        file_name: file.name,
        file_path: path,
        file_size: file.size,
        folder,
        uploaded_by: user?.id ?? null,
      });
      setUploading(false);
      if (!error) await load();
      return { error };
    },
    [workspaceId, clientId, user, load]
  );

  const getUrl = useCallback(async (path: string) => {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
    return data?.signedUrl ?? null;
  }, []);

  const remove = useCallback(
    async (doc: ClientDocument) => {
      await supabase.storage.from(BUCKET).remove([doc.file_path]);
      const { error } = await supabase.from("client_documents").delete().eq("id", doc.id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  return { docs, loading, uploading, reload: load, upload, getUrl, remove };
}
