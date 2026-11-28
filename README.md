# SUPER SATYA — Public Version

All-in-one business management + automation platform (Meta Business Suite style).
Koi bhi public link khol kar use kar sakta hai. Sab kuch Supabase (shared backend)
me save hota hai — jo bhi add karoge, sab ko dikhega.

**REAL, NO DEMO:** app bilkul khaali shuru hota hai. Koi demo data, fake sales ya
dummy button nahi hai. Har form asal me Supabase me save karta hai.

## Files

| File | Kya hai |
|---|---|
| `index.html` | Poora app — 18 sections (Dashboard, Orders, Customers, Inbox, Social, Planner, Automation, Comments, Ads, Marketing, Leads, Insights, Reports, Team, AI Assistant, Accounts, Notifications, Settings) |
| `app.js` | Saara logic — Supabase client, saare forms, dashboard/reports charts, rule-based AI Assistant, automation test engine |
| `styles.css` | Mobile-first design (phone par best) |
| `supabase-setup.sql` | Saari tables + open policies (ek baar run karna hai) |

## Publish karne ke steps (3 steps)

### 1. Supabase project banao (free)
1. https://supabase.com → **Start your project** → sign in (GitHub/Google).
2. **New project** → naam `super-satya`, password set karo → Region: **Singapore** (India ke paas, fast) → Create.
3. Project khulne tak 1–2 min wait karo.

### 2. SQL run karo
1. Supabase Dashboard → left menu **SQL Editor** → **New query**.
2. `supabase-setup.sql` file ka poora content paste karo → **Run**.
3. Tables ban gayi — check: left menu **Table Editor** me `ss_customers`, `ss_orders` … dikhenge.

### 3. App me keys daalo aur GitHub Pages par host karo
1. Supabase Dashboard → **Project Settings** (⚙️) → **API**.
2. **Project URL** aur **anon public** key copy karo.
3. `app.js` ke upar `SUPABASE_URL` aur `SUPABASE_ANON_KEY` me paste karo
   (PASTE_YOUR_… wali jagah).
4. GitHub par naya public repo banao (jaise `super-satya`), chaaro files upload karo.
5. Repo → **Settings → Pages** → Branch: `main`, folder: `/ (root)` → Save.
6. Public link milega: `https://<username>.github.io/super-satya/`

> Setup hone tak app ek setup screen dikhayega (khaali, koi demo nahi).
> Setup ke baad jo bhi add karoge, sab save hoga aur dashboard/reports par dikhega.

## Honest limits (app me bhi likha hai)

- **Asal Facebook/Instagram posting, live inbox sync aur real ads** ke liye Meta ka
  official connection chahiye — app khud se tumhare real accounts par post/message
  nahi kar sakta. App me ye sections plan/record/track ke roop me kaam karte hain,
  aur jahan Meta connection chahiye wahan saaf note likha hai.
- **Automation rule-based hai** — intelligent AI chatbot nahi. Advanced AI
  conversations aur complex workflows ke liye alag tools chahiye.
- **AI Assistant rule-based hai** — tumhare REAL saved data se jawab deta hai
  (sale, orders, customers, leads). Koi bahari AI key nahi chahiye.
- **Data public hai:** jo bhi is app me daaloge, link wala koi bhi dekh/badal sakta
  hai. Passwords ya private details yahan kabhi mat daalo.

## Tables (Supabase)

`ss_customers`, `ss_orders`, `ss_messages`, `ss_comments`, `ss_social_posts`,
`ss_campaigns`, `ss_leads`, `ss_employees`, `ss_tasks`, `ss_automations`,
`ss_auto_replies`, `ss_followups`, `ss_notifications`, `ss_accounts`,
`ss_settings`, `ss_activity` — sab par open policies (ireel app wala pattern).
