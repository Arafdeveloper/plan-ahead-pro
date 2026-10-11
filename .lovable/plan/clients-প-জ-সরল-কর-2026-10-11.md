# Clients পেজ সরল করা

- Tasks-এর সব ক্লায়েন্ট না দেখিয়ে শুধু পিন করা ক্লায়েন্ট Clients পেজের তালিকা ও হিসাবগুলোতে দেখাব। এই পেজ থেকে নতুন ক্লায়েন্ট যোগ করলে সেটি পিন করা থাকবে।
- একটিমাত্র **Active Clients** তালিকা রাখব; প্রত্যেকের **View Profile**, **Edit Profile** এবং মাসিক আয় পরিবর্তনের সুবিধা থাকবে।
- নিচের একই ক্লায়েন্টদের অতিরিক্ত কার্ড তালিকা সরাব। Active Clients তালিকার সঙ্গে নাম দিয়ে খোঁজা ও সোর্স ফিল্টার রাখব।
- Active Clients তালিকা সবসময় থাকবে; অন্য চার্ট ও অংশগুলোর বর্তমান customization বজায় থাকবে।

## Technical details
- Filter by existing `clients.is_pinned` in the Clients page only; leave Tasks and access permissions unchanged.
- Reuse `ClientFormSheet` for profile editing and the existing profile link.
- No database migration or new permissions required.
- Check filtering with targeted tests, check preview and errors; authenticated verification may be unavailable with external Supabase.