import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open, onOpenChange, title, description,
  confirmLabel = "Delete", destructive = true, onConfirm,
}: Props) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="bg-[#111327] border-[#1e2240] text-[#c4c9e8]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[#e9d5ff]">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-[#8b92b8]">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-transparent border-[#1e2240] text-[#8b92b8] hover:bg-[#0d0f1a] hover:text-[#c4c9e8]">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            style={destructive
              ? { background: "#dc2626", color: "#fff", boxShadow: "0 2px 8px rgba(220,38,38,0.35)" }
              : { background: "#7c3aed", color: "#fff" }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
