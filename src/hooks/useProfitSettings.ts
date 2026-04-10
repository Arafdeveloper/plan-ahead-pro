import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ProfitSettings {
  sale_price: number;
  product_price: number;
  delivery_charge: number;
  return_charge: number;
  damage_cost: number;
}

const DEFAULTS: ProfitSettings = {
  sale_price: 0,
  product_price: 0,
  delivery_charge: 0,
  return_charge: 0,
  damage_cost: 0,
};

export function useProfitSettings() {
  const [settings, setSettings] = useState<ProfitSettings>(DEFAULTS);
  const [wsId, setWsId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data: members } = await supabase
        .from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1);
      const ws = members?.[0]?.workspace_id;
      if (!ws) { setLoading(false); return; }
      if (cancelled) return;
      setWsId(ws);

      const { data } = await supabase
        .from("profit_settings").select("*").eq("workspace_id", ws).limit(1);
      if (cancelled) return;
      if (data && data.length > 0) {
        const r = data[0];
        setSettings({
          sale_price: Number(r.sale_price) || 0,
          product_price: Number(r.product_price) || 0,
          delivery_charge: Number(r.delivery_charge) || 0,
          return_charge: Number(r.return_charge) || 0,
          damage_cost: Number(r.damage_cost) || 0,
        });
      }
      setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const save = useCallback(async (newSettings: ProfitSettings) => {
    setSettings(newSettings);
    if (!wsId) return;
    const { error } = await supabase.from("profit_settings").upsert({
      workspace_id: wsId,
      ...newSettings,
    }, { onConflict: "workspace_id" });
    if (error) toast.error("Failed to save profit settings");
  }, [wsId]);

  return { settings, save, loading };
}
