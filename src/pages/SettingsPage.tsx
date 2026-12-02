import { Settings2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CourierSettings } from "@/components/profit-loss/CourierSettings";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary"><Settings2 className="h-5 w-5" /></div>
        <div><h1 className="text-2xl font-bold">Settings</h1><p className="text-sm text-muted-foreground">Manage your workspace integrations.</p></div>
      </header>
      <Card className="rounded-md p-5"><CourierSettings /></Card>
    </div>
  );
}