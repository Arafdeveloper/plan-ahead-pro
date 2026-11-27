# পরিকল্পনা: Team login ও Profit & Loss

## বর্তমান অবস্থা
- Murad-এর ইমেইলে কোনো Supabase login account নেই। Team record inactive, `invited_user_id` খালি। সেখানে role `Media Buyer`, permission `view_reports`, এবং assigned client `Bbazar Shop` রাখা আছে—তাই এখনো সে লগইন বা report access পায়নি।
- বর্তমান database-এ `campaign_insights` নেই; Meta ad spend-এর উৎস হবে বিদ্যমান `ad_metrics.spend`।

## ১) Team member login ও সীমিত access
- Team সদস্যের জন্য বিদ্যমান email/password login ব্যবহার করে নিরাপদ account provisioning, login reset, এবং একবার দেখানো temporary credential যোগ করা।
- ইমেইলের `@`-এর আগের অংশকে password করা হবে না: এটি সহজে অনুমান করা যায়। তার বদলে শক্তিশালী অস্থায়ী password দেখানো হবে এবং প্রথম login-এ বদলাতে হবে।
- Murad-এর account তৈরি ও তার বিদ্যমান Team record-এর সঙ্গে link হবে; account/link সফল না হওয়া পর্যন্ত inactive থাকবে। তার নাম ও ইমেইলই profile-এ ব্যবহার হবে—প্রশ্নের অন্য উত্তর এলে সে অনুযায়ী বদলাব।
- `view_reports` হলে report কেবল দেখা যাবে; সম্পাদনা বা team-management ক্ষমতা দেওয়া হবে না। Assigned client-এ সীমা server-side access rules দিয়ে নিশ্চিত করতে হবে। বর্তমানে campaign metrics-এর সঙ্গে client-এর নির্ভরযোগ্য account mapping নেই এবং workspace RLS অনেক টেবিলে সব workspace member-কে data দেয়; এই সীমা নিরাপদে enforce না করা পর্যন্ত broader workspace membership দেওয়া হবে না।

## ২) Profit & Loss tab
- বিদ্যমান `/admin/orders` tab/menu-টিকেই Profit & Loss হিসেবে ব্যবহার করব—নতুন URL তৈরি হবে না।
- Steadfast, Pathao, RedX ও Paperfly-এর API credentials শুধু server-side encrypted অবস্থায় থাকবে; API call হবে Edge Function থেকে। পেজ খোলার সময় sync হবে না; manual Sync Now এবং প্রতি ৬ ঘণ্টায় scheduled sync চলবে। প্রতি configured courier-এ দিনে ৪ বার scheduled check হবে।
- Courier orders cache/upsert, last-sync সময়, delivered COD revenue, এবং delivery/return/COD fee সংগ্রহ হবে। Duplicate consignment ঠেকাতে workspace + courier + consignment-এ unique key থাকবে।
- Date-wise manual/recurring costs, custom categories, product cost per unit, daily exchange-rate cache ও monthly/manual override যোগ হবে। USD ad spend daily BDT rate এবং optional extra fee দিয়ে রূপান্তর হবে।
- রিপোর্টের সূত্র: delivered COD-ই revenue; returned/cancelled revenue শূন্য। Net profit = revenue − সব cost; margin = net profit/revenue; ROI = net profit/total invested; cost/order = total cost/delivered orders; break-even = costs-এর সমান revenue। সূত্রগুলোর জন্য নির্দিষ্ট test থাকবে।
- Today/7d/30d/This month/Last month/Custom, previous-period comparison, order funnel, KPI cards, date-wise table, campaign profit (campaign reference পাওয়া গেলে), এবং Recharts-এর revenue/cost/profit, cost mix, status mix, profit trend, ROAS ও return-rate reports থাকবে। PDF/CSV export যোগ হবে।
- App-এর Day/Night ও EN/BN সমর্থন এবং আপনার নির্ধারিত purple accent (#7c3aed) ও colored-border card direction অনুসরণ করা হবে।

## প্রযুক্তিগত ও নিরাপত্তা বিবরণ
- নতুন courier order, courier connection, business cost, এবং exchange-rate data workspace-scoped হবে; প্রতিটি নতুন public table-এ প্রয়োজনীয় grants-এর পর RLS থাকবে।
- Courier key encrypt/decrypt শুধু Edge Function-এ হবে; encryption key Supabase secret-এ থাকবে, browser-এ নয়। Official provider API documentation অনুযায়ী endpoint ও pagination যাচাই হবে।
- Team login-এ existing profile creation flow ও HIBP password protection অক্ষুণ্ণ থাকবে; roles/permissions trusted server-side data থেকে যাচাই হবে, user-editable metadata থেকে নয়।
- Supabase API credentials এবং courier account credentials এখনো সরবরাহ করা হয়নি; integration settings-এ এগুলো যোগ না করা পর্যন্ত ওই courier-এর live sync যাচাই করা যাবে না।