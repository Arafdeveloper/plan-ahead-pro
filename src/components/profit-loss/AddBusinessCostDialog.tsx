import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

const categories = ["Product cost", "Packaging", "Office rent", "Employee salary", "Damage charge", "Software/tools", "Other"];

export function AddBusinessCostDialog({
  open,
  onOpenChange,
  workspaceId,
  ratesByDate,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string | null;
  ratesByDate: Record<string, number>;
  onCreated: () => void;
}) {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [category, setCategory] = useState(categories[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"BDT" | "USD">("BDT");
  const [quantity, setQuantity] = useState("1");
  const [unitMode, setUnitMode] = useState(false);
  const [recurring, setRecurring] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const rate = Number(ratesByDate[date]) || 0;

  const save = async () => {
    if (!workspaceId) return toast.error("Workspace not available");
    const value = Number(amount);
    const units = unitMode ? Number(quantity) : 1;
    if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(units) || units <= 0) return toast.error("Enter a positive amount and quantity");
    if (currency === "USD" && rate <= 0) return toast.error("A valid USD to BDT rate is required first");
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
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Cost saved");
    onCreated();
    onOpenChange(false);
    setAmount("");
    setNote("");
    setRecurring(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>Add business cost</DialogTitle></DialogHeader>
        <div className="grid gap-4 py-2 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="cost-date">Date</Label>
            <Input id="cost-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{categories.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {category === "Other" && (
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="custom-cost-category">Custom category</Label>
              <Input id="custom-cost-category" value={customCategory} onChange={(event) => setCustomCategory(event.target.value)} maxLength={60} />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="cost-amount">{unitMode ? "Cost per unit" : "Amount"}</Label>
            <Input id="cost-amount" type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Currency</Label>
            <Select value={currency} onValueChange={(value: "BDT" | "USD") => setCurrency(value)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="BDT">BDT (৳)</SelectItem><SelectItem value="USD">USD ($)</SelectItem></SelectContent>
            </Select>
          </div>
          {unitMode && (
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="cost-quantity">Units</Label>
              <Input id="cost-quantity" type="number" min="0.01" step="0.01" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </div>
          )}
          <div className="flex items-center gap-2 sm:col-span-2">
            <Checkbox id="cost-unit-mode" checked={unitMode} onCheckedChange={(checked) => setUnitMode(checked === true)} />
            <Label htmlFor="cost-unit-mode">Multiply product cost per unit by quantity</Label>
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <Checkbox id="cost-recurring" checked={recurring} onCheckedChange={(checked) => setRecurring(checked === true)} />
            <Label htmlFor="cost-recurring">Repeat monthly</Label>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="cost-note">Note</Label>
            <Input id="cost-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
          </div>
          {currency === "USD" && rate > 0 && (
            <p className="text-xs text-muted-foreground sm:col-span-2">Saved total: ৳{(Number(amount || 0) * (unitMode ? Number(quantity || 0) : 1) * rate).toLocaleString("en-US", { maximumFractionDigits: 2 })}</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save cost"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}