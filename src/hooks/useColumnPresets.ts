import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_COLUMN_KEYS, COLUMN_PRESETS } from "@/lib/ad-columns";
import { toast } from "@/hooks/use-toast";

export interface SavedPreset {
  id: string;
  name: string;
  columns: string[];
  isBuiltIn: boolean;
}

export function useColumnPresets(workspaceId: string | null) {
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>([]);
  const [activePresetName, setActivePresetName] = useState("default");
  const [columnKeys, setColumnKeys] = useState<string[]>(DEFAULT_COLUMN_KEYS);
  const [loading, setLoading] = useState(true);

  // Built-in presets
  const builtInPresets: SavedPreset[] = Object.entries(COLUMN_PRESETS).map(([key, p]) => ({
    id: `builtin_${key}`,
    name: p.label,
    columns: p.keys,
    isBuiltIn: true,
  }));

  // Load user presets + active selection
  useEffect(() => {
    if (!workspaceId) return;
    (async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data: rows } = await supabase
        .from("column_preferences")
        .select("*")
        .eq("workspace_id", workspaceId)
        .eq("user_id", user.id);

      const userPresets: SavedPreset[] = [];
      let activeColumns: string[] | null = null;
      let activeName = "default";

      for (const row of rows || []) {
        if (row.preset_name === "active") {
          activeColumns = Array.isArray(row.columns) ? (row.columns as string[]) : null;
        } else if (row.preset_name === "__active_preset_name") {
          activeName = (row.columns as any)?.[0] || "default";
        } else if (!row.preset_name.startsWith("builtin_")) {
          userPresets.push({
            id: row.id,
            name: row.preset_name,
            columns: Array.isArray(row.columns) ? (row.columns as string[]) : DEFAULT_COLUMN_KEYS,
            isBuiltIn: false,
          });
        }
      }

      setSavedPresets(userPresets);
      setActivePresetName(activeName);
      if (activeColumns) setColumnKeys(activeColumns);
      setLoading(false);
    })();
  }, [workspaceId]);

  const saveActive = useCallback(async (keys: string[], presetName: string) => {
    if (!workspaceId) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Save active columns
    await supabase.from("column_preferences").upsert({
      workspace_id: workspaceId,
      user_id: user.id,
      preset_name: "active",
      columns: keys,
    }, { onConflict: "workspace_id,user_id,preset_name" });

    // Save active preset name reference
    await supabase.from("column_preferences").upsert({
      workspace_id: workspaceId,
      user_id: user.id,
      preset_name: "__active_preset_name",
      columns: [presetName] as any,
    }, { onConflict: "workspace_id,user_id,preset_name" });
  }, [workspaceId]);

  const applyPreset = useCallback((preset: SavedPreset) => {
    setColumnKeys(preset.columns);
    setActivePresetName(preset.name);
    saveActive(preset.columns, preset.name);
  }, [saveActive]);

  const applyColumns = useCallback((keys: string[]) => {
    setColumnKeys(keys);
    setActivePresetName("Custom");
    saveActive(keys, "Custom");
  }, [saveActive]);

  const saveAsPreset = useCallback(async (name: string, keys: string[]) => {
    if (!workspaceId) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase.from("column_preferences").upsert({
      workspace_id: workspaceId,
      user_id: user.id,
      preset_name: name,
      columns: keys,
    }, { onConflict: "workspace_id,user_id,preset_name" }).select().single();

    if (error) {
      toast({ title: "Error saving preset", description: error.message, variant: "destructive" });
      return;
    }

    setSavedPresets(prev => {
      const existing = prev.findIndex(p => p.name === name);
      const newPreset: SavedPreset = { id: data.id, name, columns: keys, isBuiltIn: false };
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = newPreset;
        return updated;
      }
      return [...prev, newPreset];
    });

    setActivePresetName(name);
    setColumnKeys(keys);
    saveActive(keys, name);
    toast({ title: "Preset saved", description: `"${name}" has been saved.` });
  }, [workspaceId, saveActive]);

  const deletePreset = useCallback(async (presetId: string) => {
    const preset = savedPresets.find(p => p.id === presetId);
    if (!preset || preset.isBuiltIn) return;

    await supabase.from("column_preferences").delete().eq("id", presetId);
    setSavedPresets(prev => prev.filter(p => p.id !== presetId));

    if (activePresetName === preset.name) {
      setActivePresetName("default");
      setColumnKeys(DEFAULT_COLUMN_KEYS);
      saveActive(DEFAULT_COLUMN_KEYS, "default");
    }
    toast({ title: "Preset deleted", description: `"${preset.name}" removed.` });
  }, [savedPresets, activePresetName, saveActive]);

  const allPresets = [...builtInPresets, ...savedPresets];

  return {
    columnKeys,
    activePresetName,
    allPresets,
    savedPresets,
    builtInPresets,
    loading,
    applyPreset,
    applyColumns,
    saveAsPreset,
    deletePreset,
  };
}
