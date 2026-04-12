import { Card, CardContent } from "@/components/ui/card";

const TRICKS = [
  {
    n: 1,
    title: "Broad audience testing",
    body: "Interest targeting বাদ দাও। Broad + strong pixel = cheaper CPR. Bangladesh market এ Bangla copy + Broad = best combo।",
    color: "hsl(264 67% 65%)",
  },
  {
    n: 2,
    title: "Advantage+ audience hint",
    body: "Hard limit না, hint হিসেবে interest দাও। Facebook প্রথমে সেখান থেকে খোঁজে, পরে broader হয়।",
    color: "hsl(210 80% 56%)",
  },
  {
    n: 3,
    title: "Post ID social proof stacking",
    body: '"Use Existing Post" → Post ID দিলে পুরনো ad এর সব like/comment নতুন campaign এ আসে।',
    color: "hsl(152 60% 40%)",
  },
  {
    n: 4,
    title: "Comment funnel",
    body: '"PRICE লিখুন" comment CTA → engagement বাড়ায়, CPM কমায়, ManyChat দিয়ে auto-reply দাও।',
    color: "hsl(38 92% 50%)",
  },
  {
    n: 5,
    title: "3-2-2 creative testing",
    body: "3 hook + 2 body + 2 CTA। Hook winner আগে বের করো, তারপর body, তারপর CTA — budget বাঁচে।",
    color: "hsl(340 65% 55%)",
  },
  {
    n: 6,
    title: "Auction overlap finder",
    body: "Ad Set → Delivery → Auction Overlap। ৯৫% advertiser এটা কখনো খোলে না — নিজেই নিজের সাথে compete বন্ধ করো।",
    color: "hsl(280 60% 55%)",
  },
  {
    n: 7,
    title: "Value-based lookalike",
    body: "Customer list এ LTV column যোগ করো। Facebook highest spender এর মতো মানুষ খোঁজে — ROAS ৩০-৫০% বাড়ে।",
    color: "hsl(200 70% 50%)",
  },
];

export function HiddenTricksTab() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {TRICKS.map((trick) => (
        <Card key={trick.n} className="border shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div
              className="inline-flex items-center justify-center h-7 w-7 rounded-full text-xs font-semibold text-white mb-3"
              style={{ backgroundColor: trick.color }}
            >
              {trick.n}
            </div>
            <h4 className="text-sm font-semibold mb-1.5">{trick.title}</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">{trick.body}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
