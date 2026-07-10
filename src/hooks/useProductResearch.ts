import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface TrendingProduct {
  id?: string;
  marketplace: string;
  country: string;
  category: string | null;
  title: string;
  image_url: string | null;
  price: number | null;
  currency: string | null;
  product_url: string;
  rating: number | null;
  review_count: number | null;
  trend_ratio: number | null;
  trend_data: any;
  fetched_at?: string;
  product_native_id?: string | null;
}

export interface ResearchFilters {
  country: string;
  marketplaces: string[];
  category?: string;
  keyword?: string;
}

export function useProductResearch() {
  const { user } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [products, setProducts] = useState<TrendingProduct[]>([]);
  const [shortlist, setShortlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [cached, setCached] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1)
      .then(({ data }) => setWorkspaceId(data?.[0]?.workspace_id ?? null));
  }, [user]);

  const loadShortlist = useCallback(async () => {
    if (!workspaceId) return;
    const { data } = await supabase.from("product_shortlist").select("*").eq("workspace_id", workspaceId).order("created_at", { ascending: false });
    setShortlist(data ?? []);
  }, [workspaceId]);

  useEffect(() => { loadShortlist(); }, [loadShortlist]);

  const search = useCallback(async (filters: ResearchFilters, forceRefresh = false) => {
    if (!workspaceId) { toast.error("Workspace not ready"); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("product-research", {
        body: { workspace_id: workspaceId, ...filters, forceRefresh },
      });
      if (error) throw error;
      setProducts(data.products ?? []);
      setCached(!!data.cached);
      if ((data.products ?? []).length === 0) toast.info("No products found. Try different filters.");
    } catch (e: any) {
      toast.error(e.message ?? "Search failed");
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  const saveToShortlist = useCallback(async (product: TrendingProduct) => {
    if (!workspaceId || !user) return;
    const { error } = await supabase.from("product_shortlist").insert({
      workspace_id: workspaceId,
      user_id: user.id,
      trending_product_id: product.id ?? null,
      snapshot: product as any,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Saved to shortlist");
    loadShortlist();
  }, [workspaceId, user, loadShortlist]);

  const removeFromShortlist = useCallback(async (id: string) => {
    await supabase.from("product_shortlist").delete().eq("id", id);
    loadShortlist();
  }, [loadShortlist]);

  return { products, shortlist, loading, cached, search, saveToShortlist, removeFromShortlist, workspaceReady: !!workspaceId };
}
