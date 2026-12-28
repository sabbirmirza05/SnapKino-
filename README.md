# SnapKino সেটআপ
**নতুন:** `001`, `002`-এর পর `supabase/003_team_audit.sql` একবার চালান। অ্যাডমিন না থাকলে প্রথম যে লগইন করবে সে super_admin হবে, তাই নিচের ৩ নম্বর ধাপের SQL আর লাগবে না। আগে sign up বন্ধ করুন।
1. Supabase প্রজেক্ট খুলে SQL Editor-এ `supabase/001_schema.sql`, তারপর `002_seed.sql` চালান।
2. Authentication → Sign In / Providers থেকে "Allow new users to sign up" বন্ধ করুন।
3. Authentication → Users → Add user দিয়ে অ্যাডমিন ইউজার বানান, তারপর SQL Editor-এ:
   `insert into public.admin_users (user_id) select id from auth.users where email = 'you@example.com';`
4. কোড GitHub-এ পুশ করে Vercel-এ Import করুন, `.env.example`-এর ভ্যারিয়েবলগুলো দিন।
5. Vercel → Settings → Domains থেকে কাস্টম ডোমেইন যোগ করুন।
6. অ্যাডমিন প্যানেল: `/admin/login`

Keep-alive: Supabase ফ্রি প্রজেক্ট প্রায় ৭ দিন ব্যবহার না হলে pause হতে পারে। মাঝে মাঝে সাইট/ড্যাশবোর্ড চেক করুন, বা একটি uptime monitor দিন যা ডেটাবেস থেকে পড়ে এমন পেজ (`/checkout`) ভিজিট করে।
