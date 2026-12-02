import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export function AddManualWithdrawDialog({
  open,
  onOpenChange,
  workspaceId,
  defaultUnitCost = 0,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string | null;
  defaultUnitCost?: number;
  onCreated: () => void;
}) {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [deliveredOrders, setDeliveredOrders] = useState("");
  const [deliveredPieces, setDeliveredPieces] = useState("");
  const [buyingPricePerUnit, setBuyingPricePerUnit] = useState(defaultUnitCost > 0 ? String(defaultUnitCost) : "");
  const [codReceived, setCodReceived] = useState("");
  const [returnedOrders, setReturnedOrders] = useState("0");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const ordersNum = Number(deliveredOrders) || 0;
  const piecesNum = Number(deliveredPieces) || ordersNum;
  const unitPriceNum = Number(buyingPricePerUnit) || 0;
  const autoBuyingTotal = piecesNum * unitPriceNum;

  const save = async () => {
    if (!workspaceId) return toast.error("Workspace not available");
    const cod = Number(codReceived);
    if (!Number.isFinite(cod) || cod < 0 || ordersNum < 0) {
      return toast.error("সঠিক তথ্য দিন");
    }
    setSaving(true);
    const { error } = await supabase.from("manual_withdrawals" as any).insert({
      workspace_id: workspaceId,
      withdraw_date: date,
      delivered_orders: ordersNum,
      delivered_pieces: piecesNum,
      buying_price_per_unit: unitPriceNum,
      total_buying_price: autoBuyingTotal,
      cod_received: cod,
      returned_orders: Number(returnedOrders) || 0,
      note: note.trim() || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("ম্যানুয়াল ডেলিভারি / COD সংরক্ষণ হয়েছে");
    onCreated();
    onOpenChange(false);
    setDeliveredOrders("");
    setDeliveredPieces("");
    setCodReceived("");
    setReturnedOrders("0");
    setNote("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>ম্যানুয়াল ডেলিভারি / COD যোগ করুন (Withdraw)</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="wd-date">তারিখ</Label>
            <Input id="wd-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wd-orders">ডেলিভারড অর্ডার</Label>
            <Input id="wd-orders" type="number" min="0" placeholder="6" value={deliveredOrders} onChange={(e) => setDeliveredOrders(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wd-pieces">ডেলিভারড পিস (ফাঁকা থাকলে অর্ডার)</Label>
            <Input id="wd-pieces" type="number" min="0" placeholder={deliveredOrders || "6"} value={deliveredPieces} onChange={(e) => setDeliveredPieces(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wd-unit">প্রতি পিসের কেনা দাম (৳)</Label>
            <Input id="wd-unit" type="number" min="0" step="0.01" placeholder="800" value={buyingPricePerUnit} onChange={(e) => setBuyingPricePerUnit(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wd-cod">COD / ক্যাশ পেয়েছি (৳)</Label>
            <Input id="wd-cod" type="number" min="0" step="0.01" placeholder="9000" value={codReceived} onChange={(e) => setCodReceived(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wd-ret">রিটার্ন অর্ডার (ঐচ্ছিক)</Label>
            <Input id="wd-ret" type="number" min="0" value={returnedOrders} onChange={(e) => setReturnedOrders(e.target.value)} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="wd-note">নোট (যেমন: পাঠাও / কুরিয়ার)</Label>
            <Input id="wd-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          {autoBuyingTotal > 0 && (
            <p className="text-xs text-muted-foreground sm:col-span-2">
              অটো হিসাবকৃত বিক্রিত পণ্যের কেনা দাম: ৳{autoBuyingTotal.toLocaleString("en-US")} ({piecesNum} পিস × ৳{unitPriceNum})
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving} className="bg-violet-600 hover:bg-violet-700 text-white">
            {saving ? "Saving…" : "Save Delivery"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
