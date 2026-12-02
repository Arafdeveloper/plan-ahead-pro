import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { CourierSettings } from "@/components/profit-loss/CourierSettings";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Settings() {
  const { lang } = useLanguage();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {lang === "bn" ? "সেটিংস" : "Settings"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {lang === "bn"
            ? "আপনার ওয়ার্কস্পেস এবং কুরিয়ার ইন্টিগ্রেশন পরিচালনা করুন"
            : "Manage your workspace preferences and integrations"}
        </p>
      </div>

      <Tabs defaultValue="integrations" className="space-y-4">
        <TabsList>
          <TabsTrigger value="integrations">
            {lang === "bn" ? "ইন্টিগ্রেশন" : "Integrations"}
          </TabsTrigger>
          <TabsTrigger value="general">
            {lang === "bn" ? "সাধারণ" : "General"}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="integrations">
          <Tabs defaultValue="courier" className="space-y-4">
            <TabsList>
              <TabsTrigger value="courier">
                {lang === "bn" ? "কুরিয়ার (BD)" : "Courier"}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="courier">
              <CourierSettings />
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="general">
          <Card className="p-6 text-sm text-muted-foreground">
            {lang === "bn"
              ? "থিম, ভাষা এবং তারিখ ফিল্টার উপরের হেডার থেকে পরিবর্তন করা যাবে।"
              : "Theme (Day/Night), language (EN/BN), and date filters can be switched anytime from the top header."}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
