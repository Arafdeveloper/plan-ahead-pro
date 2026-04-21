import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { CLIENT_COLORS } from "@/hooks/useTasksData";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (input: { name: string; color: string; business_type: string | null; platforms: string[] }) => Promise<any>;
}

export function AddClientModal({ open, onOpenChange, onSave }: Props) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(CLIENT_COLORS[0]);
  const [businessType, setBusinessType] = useState("");
  const [fb, setFb] = useState(true);
  const [google, setGoogle] = useState(false);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName(""); setColor(CLIENT_COLORS[0]); setBusinessType(""); setFb(true); setGoogle(false);
  };

  const handleSave = async () => {
    if (!name.trim()) { toast.error("Client name required"); return; }
    setSaving(true);
    const platforms = [fb && "facebook", google && "google"].filter(Boolean) as string[];
    const err = await onSave({ name: name.trim(), color, business_type: businessType.trim() || null, platforms });
    setSaving(false);
    if (err) { toast.error("Failed to save"); return; }
    toast.success("Client added");
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#111327] border-[#1e2240] text-[#c4c9e8]">
        <DialogHeader>
          <DialogTitle className="text-[#e9d5ff]">Add Client</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="text-[#8b92b8] text-xs">Client Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)}
              className="mt-1 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]" placeholder="Acme Co." />
          </div>

          <div>
            <Label className="text-[#8b92b8] text-xs">Color</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {CLIENT_COLORS.map(c => (
                <button
                  key={c} type="button" onClick={() => setColor(c)}
                  className="h-8 w-8 rounded-full transition-transform hover:scale-110"
                  style={{
                    background: c,
                    boxShadow: color === c ? `0 0 0 2px #0d0f1a, 0 0 0 4px ${c}` : "none",
                  }}
                />
              ))}
            </div>
          </div>

          <div>
            <Label className="text-[#8b92b8] text-xs">Business Type</Label>
            <Input value={businessType} onChange={(e) => setBusinessType(e.target.value)}
              className="mt-1 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]" placeholder="eCommerce" />
          </div>

          <div>
            <Label className="text-[#8b92b8] text-xs">Platforms</Label>
            <div className="mt-2 flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={fb} onCheckedChange={(v) => setFb(!!v)} />
                <span className="text-sm">Facebook Ads</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={google} onCheckedChange={(v) => setGoogle(!!v)} />
                <span className="text-sm">Google Ads</span>
              </label>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-[#8b92b8]">Cancel</Button>
          <Button onClick={handleSave} disabled={saving}
            style={{ background: "#7c3aed", color: "#fff", boxShadow: "0 2px 8px rgba(124,58,237,0.3)" }}>
            {saving ? "Saving…" : "Save Client"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
