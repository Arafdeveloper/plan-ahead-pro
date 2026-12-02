import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export function AddStockPurchaseDialog({
  open,
  onOpenChange,
  workspaceId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string | null;
  onCreated: () => void;
}) {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!workspaceId) return toast.error("Workspace not available");
    const total = Number(amount);
    const qty = Number(quantity) || 1;
    if (!description.trim() || !Number.isFinite(total) || total <= 0) {
      return toast.error("পণ্যর বিবরণ ও সঠিক টাকা লিখুন");
    }
    setSaving(true);
    const { error } = await supabase.from("stock_purchases" as any).insert({
      workspace_id: workspaceId,
      purchase_date: date,
      description: description.trim(),
      quantity: qty,
      amount_bdt: total,
      note: note.trim() || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("মাল কেনা সংরক্ষণ হয়েছে");
    onCreated();
    onOpenChange(false);
    setDescription("");
    setAmount("");
    setNote("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>মাল কেনা যোগ করুন (Stock Purchase)</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="purchase-date">তারিখ (Date)</Label>
            <Input id="purchase-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="purchase-qty">পরিমাণ / পিস (Qty)</Label>
            <Input id="purchase-qty" type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="purchase-desc">পণ্য / বিবরণ</Label>
            <Input
              id="purchase-desc"
              placeholder="যেমন: নমুনা পণ্য - ২০ পিস"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="purchase-amount">মোট কেনা টাকা (BDT ৳)</Label>
            <Input
              id="purchase-amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="16000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="purchase-note">নোট (ঐচ্ছিক)</Label>
            <Input id="purchase-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving} className="bg-violet-600 hover:bg-violet-700 text-white">
            {saving ? "Saving…" : "Save Purchase"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
