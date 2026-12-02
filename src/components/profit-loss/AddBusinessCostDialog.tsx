import { useMemo, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { PnlOrder } from "@/lib/profit-loss";

const DEFAULT_CATEGORIES = [
  "Product cost",
  "Packaging",
  "Ad spend",
  "Staff salary",
  "Courier return charge",
  "Damage loss",
  "Page boost/Content",
  "Internet/Phone",
  "Photography",
  "Transport",
  "Office rent",
  "Employee salary",
  "Damage charge",
  "Software/tools",
  "Misc",
  "Other",
];

const AD_PLATFORMS = ["Facebook", "Google Ads", "TikTok", "Instagram", "YouTube", "Other"];

export function AddBusinessCostDialog({
  open,
  onOpenChange,
  workspaceId,
  rate,
  deliveredCount = 0,
  returnedOrders = [],
  existingCategories = [],
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string | null;
  rate: number;
  deliveredCount?: number;
  returnedOrders?: PnlOrder[];
  existingCategories?: string[];
  onCreated: () => void;
}) {
  const categories = useMemo(() => {
    const merged = [...DEFAULT_CATEGORIES];
    for (const c of existingCategories) {
      if (c && !merged.includes(c) && c !== "Ad spend" && c !== "Delivery" && c !== "Return charges" && c !== "COD fees") {
        merged.splice(merged.length - 1, 0, c);
      }
    }
    return merged;
  }, [existingCategories]);

  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [platform, setPlatform] = useState(AD_PLATFORMS[0]);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"BDT" | "USD">("BDT");
  const [quantity, setQuantity] = useState("1");
  const [unitMode, setUnitMode] = useState(false);
  const [recurring, setRecurring] = useState(false);
  const [linkedOrderId, setLinkedOrderId] = useState<string>("none");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!workspaceId) return toast.error("Workspace not available");
    const value = Number(amount);
    const units = unitMode ? Number(quantity) : 1;
    if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(units) || units <= 0) {
      return toast.error("Enter a positive amount and quantity");
    }
    if (currency === "USD" && rate <= 0) {
      return toast.error("A valid USD to BDT rate is required first");
    }
    const total = value * units;
    const amountBdt = currency === "BDT" ? total : total * rate;
    const finalCategory = category === "Other" && customCategory.trim() ? customCategory.trim() : category;
    setSaving(true);
    const { error } = await supabase.from("business_costs").insert({
      workspace_id: workspaceId,
      cost_date: date,
      category: finalCategory,
      amount: total,
      currency,
      amount_bdt: amountBdt,
      unit_cost: unitMode ? value : null,
      quantity: units,
      note: note.trim() || null,
      is_recurring: recurring,
      linked_order_id: (category === "Damage charge" || category === "Damage loss") && linkedOrderId !== "none" ? linkedOrderId : null,
      platform: category === "Ad spend" ? platform : null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Cost saved");
    onCreated();
    onOpenChange(false);
    setAmount("");
    setNote("");
    setRecurring(false);
    setLinkedOrderId("none");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add business cost</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="cost-date">Date</Label>
            <Input id="cost-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {categories.map((item) => (
                  <SelectItem key={item} value={item}>{item}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {category === "Other" && (
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="custom-cost-category">Custom category</Label>
              <Input
                id="custom-cost-category"
                placeholder="e.g. Influencer fee, Warehouse"
                value={customCategory}
                onChange={(event) => setCustomCategory(event.target.value)}
                maxLength={60}
              />
            </div>
          )}
          {category === "Ad spend" && (
            <div className="space-y-2 sm:col-span-2">
              <Label>Ad Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AD_PLATFORMS.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="cost-amount">{unitMode ? "Cost per unit" : "Amount"}</Label>
            <Input
              id="cost-amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Currency</Label>
            <Select value={currency} onValueChange={(value: "BDT" | "USD") => setCurrency(value)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="BDT">BDT (৳)</SelectItem>
                <SelectItem value="USD">USD ($)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {unitMode && (
            <div className="space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="cost-quantity">Units</Label>
                {deliveredCount > 0 && (
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs text-violet-500"
                    onClick={() => setQuantity(String(deliveredCount))}
                  >
                    Use delivered orders ({deliveredCount})
                  </Button>
                )}
              </div>
              <Input
                id="cost-quantity"
                type="number"
                min="0.01"
                step="0.01"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </div>
          )}
          <div className="flex items-center gap-2 sm:col-span-2">
            <Checkbox
              id="cost-unit-mode"
              checked={unitMode}
              onCheckedChange={(checked) => {
                const next = checked === true;
                setUnitMode(next);
                if (next && deliveredCount > 0 && quantity === "1") {
                  setQuantity(String(deliveredCount));
                }
              }}
            />
            <Label htmlFor="cost-unit-mode">Multiply cost per unit by delivered orders / quantity</Label>
          </div>
          {category === "Damage charge" && returnedOrders.length > 0 && (
            <div className="space-y-2 sm:col-span-2">
              <Label>Link to returned order (optional)</Label>
              <Select value={linkedOrderId} onValueChange={setLinkedOrderId}>
                <SelectTrigger><SelectValue placeholder="Select returned order" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not linked</SelectItem>
                  {returnedOrders.slice(0, 50).map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.order_ref || o.consignment_id || o.id.slice(0, 8)} — {o.courier} ({o.order_date})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex items-center gap-2 sm:col-span-2">
            <Checkbox
              id="cost-recurring"
              checked={recurring}
              onCheckedChange={(checked) => setRecurring(checked === true)}
            />
            <Label htmlFor="cost-recurring">Repeat monthly</Label>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="cost-note">Note</Label>
            <Input id="cost-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
          </div>
          {(currency === "USD" || unitMode) && rate > 0 && Number(amount) > 0 && (
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Saved total: ৳
              {(
                Number(amount || 0) *
                (unitMode ? Number(quantity || 0) : 1) *
                (currency === "USD" ? rate : 1)
              ).toLocaleString("en-US", { maximumFractionDigits: 2 })}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving} className="bg-violet-600 hover:bg-violet-700 text-white">
            {saving ? "Saving…" : "Save cost"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
