# SnapKino সেটআপ
**অ্যাডমিন:** `001` → `002` → `003` চালান, Supabase-এ অ্যাডমিন ইউজার বানান, তারপর `004_single_owner.sql` চালান (ইউজার পরে বানালে `004` আবার চালান)। অ্যাডমিন ইমেইল বদলাতে হলে `ADMIN_EMAIL`, `lib/admin-email.ts` ও `004` তিন জায়গাতেই বদলান।
1. Supabase প্রজেক্ট খুলে SQL Editor-এ `supabase/001_schema.sql`, তারপর `002_seed.sql` চালান।
2. Authentication → Sign In / Providers থেকে "Allow new users to sign up" বন্ধ করুন।
3. Authentication → Users → Add user দিয়ে অ্যাডমিন ইউজার বানান, তারপর SQL Editor-এ `004_single_owner.sql` চালান।
4. কোড GitHub-এ পুশ করে Vercel-এ Import করুন, `.env.example`-এর ভ্যারিয়েবলগুলো দিন।
5. Vercel → Settings → Domains থেকে কাস্টম ডোমেইন যোগ করুন।
6. অ্যাডমিন প্যানেল: `/admin/login`

Keep-alive: Supabase ফ্রি প্রজেক্ট প্রায় ৭ দিন ব্যবহার না হলে pause হতে পারে। মাঝে মাঝে সাইট/ড্যাশবোর্ড চেক করুন, বা একটি uptime monitor দিন যা ডেটাবেস থেকে পড়ে এমন পেজ (`/checkout`) ভিজিট করে।
