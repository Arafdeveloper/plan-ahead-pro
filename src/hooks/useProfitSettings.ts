import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ProfitSettings {
  delivery_charge: number;
  cancel_rate: number;
  return_rate: number;
  damage_rate: number;
  product_price: number;
}

const DEFAULTS: ProfitSettings = {
  delivery_charge: 0,
  cancel_rate: 0,
  return_rate: 0,
  damage_rate: 0,
  product_price: 0,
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
          delivery_charge: Number(r.delivery_charge) || 0,
          cancel_rate: Number(r.cancel_rate) || 0,
          return_rate: Number(r.return_rate) || 0,
          damage_rate: Number(r.damage_rate) || 0,
          product_price: Number(r.product_price) || 0,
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
      delivery_charge: newSettings.delivery_charge,
      cancel_rate: newSettings.cancel_rate,
      return_rate: newSettings.return_rate,
      damage_rate: newSettings.damage_rate,
      product_price: newSettings.product_price,
    }, { onConflict: "workspace_id" });
    if (error) toast.error("Failed to save profit settings");
  }, [wsId]);

  return { settings, save, loading, wsId };
}
