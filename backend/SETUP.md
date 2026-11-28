# SUPER SATYA — Real Message Sending SETUP

**Kya already ban gaya hai:** backend code (`main.py`) + frontend wiring (Inbox me
asli Send) taiyaar hai. **Kya baaki hai:** neeche ke steps — Meta app, tokens,
Render deploy aur frontend config. Ye steps sirf tum khud kar sakte ho, kyunki
inme tumhare Meta accounts aur tokens hain. **Koi token kabhi chat me mat bhejo.**

---

## 0. Pehle ye samajh lo — WhatsApp (tumhara number PERSONAL hai)

Tumne kaha: **"hme usi pe karna h"** — same personal number par asli sending
chahiye. Sach ye hai:

| Raasta | Kya milega | Kya khona padega |
|---|---|---|
| **1. Same number → WhatsApp Business APP** (free, same number, chats wahi rehte hain) | Away Message + Greeting Message app se kaam karenge | SUPER SATYA se API sending **kabhi nahi** hogi — Business app ka koi send API nahi hota |
| **2. Same number → WhatsApp Cloud API par register** | Backend (SUPER SATYA) se **asli WhatsApp message jayega** | Number **phone app me band ho jayega** — Cloud API wala number WhatsApp phone app me ek saath use nahi ho sakta |
| **3. Personal hi rakho, jaise hai** | Kuch badalna nahi, chats jaise hain waise | Koi API sending nahi — manual bhejoge, phone se |

**Yehi ek API raasta hai (option 2).** Iske alawa koi official tareeka nahi hai.

> 🚫 **NO unofficial WhatsApp bot / WhatsApp Web automation:** koi `whatsapp-web.js`,
> Baileys ya aisi library is app me **nahi** banayi gayi aur kabhi nahi banegi.
> Ye WhatsApp ke rules ke khilaf hai aur **number ban hone ka risk** hai.
> Agar kabhi koi ye raasta bole to mana kar dena — number bachana zyada zaroori hai.

**Instagram aur Facebook par iska koi asar nahi** — unke send routes neeche
bina kisi number ke kaam karte hain.

---

## PART A — Meta developer app banao (Instagram + Facebook + WhatsApp, teeno ke liye)

1. https://developers.facebook.com → **My Apps** → **Create App** → App type: **Business**.
2. App ka naam: `SUPER SATYA Sender` (kuch bhi rakh sakte ho).
3. App khulne ke baad left menu **Add Product**:
   - **Messenger** → Set up
   - **Instagram** → Set up (Instagram API with Facebook Login / Instagram Graph API)
   - **WhatsApp** → Set up (sirf tab jab option 2 chahiye — Cloud API)
4. **App Settings → Basic** me: Privacy Policy URL aur Terms URL — Meta maangta hai.
   (Apni site ka link de sakte ho: `https://satyamkumar78131-droid.github.io/super-satya/`)
5. **App Review:** shuru me app **Development mode** me hota hai — sirf tum (aur
   test users) se baat kar sakta hai. Dusre logo ko message bhejne ke liye
   permissions ki **App Review** (Meta approval) chahiye:
   - `pages_messaging` (Messenger)
   - `instagram_manage_messages` (Instagram DM)
   - `whatsapp_business_messaging` (WhatsApp Cloud API)
   - Ye review Meta khud karta hai — isme kuch din lag sakte hain. Tab tak sirf
     test users par kaam karega.

## PART B — Facebook Page + Instagram @64_s4tya connect karo

1. Facebook Page hona chahiye (business ke liye). Nahi hai to
   https://www.facebook.com/pages/create par banao.
2. Instagram **@64_s4tya** (Professional account) ko us Page se connect karo:
   Instagram app → Settings → Accounts Centre → Pages → apna Page choose karo.
   (Ya Page Settings → Linked Accounts → Instagram.)
3. Page → Settings → **Advanced Messaging** me Instagram ko allow karo.
4. WhatsApp (sirf option 2 ke liye): Meta developers app → WhatsApp → **API Setup**
   → apna Business number add/register karo. Yahan se **Phone Number ID**
   milega — wahi `WHATSAPP_PHONE_NUMBER_ID` hai.

## PART C — Access token banao (teeno channels ka ek hi token)

1. Meta developers app → **Tools → Graph API Explorer**.
2. **Meta App:** apna `SUPER SATYA Sender` app choose karo.
3. **User or Page:** apna Facebook Page choose karo → **Generate Access Token**.
4. Permissions add karo (Add a Permission): `pages_messaging`,
   `instagram_basic`, `instagram_manage_messages`, `whatsapp_business_messaging`,
   `pages_read_engagement`, `pages_manage_metadata`.
5. Ye token short-lived hota hai. **Long-lived token** ke liye: Graph API Explorer
   me **Extend Access Token** dabao (60 din) — ya behtar: **System User token**
   banao (Business Settings → System Users → token with same permissions,
   kabhi expire nahi hota). System User hi best hai.
6. Token ko **sirf Render ke Environment variables** me daalo (`META_ACCESS_TOKEN`).
   **Kabhi GitHub, chat ya app.js me mat daalo.**

IDs kahan se milegi:
- **Page ID** (`META_PAGE_ID`): Page → Settings → Page info, ya Graph API Explorer me `me/accounts`.
- **Instagram User ID** (`IG_USER_ID`): Graph API Explorer me `GET /{page-id}?fields=instagram_business_account` — jo `id` mile wahi hai.
- **WhatsApp Phone Number ID** (`WHATSAPP_PHONE_NUMBER_ID`): developers app → WhatsApp → API Setup me "Phone number ID" likha hota hai.

## PART D — Render par backend deploy karo (RAMA wala pattern)

1. https://dashboard.render.com → **New +** → **Web Service** → apna GitHub repo
   `satyamkumar78131-droid/super-satya` choose karo.
2. Settings:
   - **Name:** `super-satya-sender`
   - **Region:** Singapore (ya jo free me mile)
   - **Branch:** main
   - **Root Directory:** `backend`
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Plan:** Free
3. **Environment → Add Environment Variable** — `.env.example` ki poori list daalo:
   `META_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `IG_USER_ID`, `META_PAGE_ID`,
   `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SEND_API_KEY`, `CORS_ORIGINS`,
   `DAILY_SEND_LIMIT`, `RATE_LIMIT_PER_MINUTE`.
   - `SUPABASE_SERVICE_KEY` = Supabase Dashboard → Project Settings → API →
     **service_role** key (anon key NAHI — service key RLS bypass karti hai).
   - `SEND_API_KEY` = koi lamba random string (jaise `openssl rand -hex 16` ka output).
     Yehi key frontend me bhi daalni hai.
4. **Create Web Service** → deploy hone do (2–3 min). URL milega, jaise:
   `https://super-satya-sender.onrender.com`
5. Check karo: browser me `<url>/health` kholo — `{"ok": true, ...}` aana chahiye,
   aur channels `true/false` dikhenge (jo env vars daale wahi true).
   > Render free tier sota hai: pehla request 30–60 sec lag sakta hai. Ye normal hai.

## PART E — Frontend me backend URL daalo

1. `app.js` ke upar ye do lines bharo (backend/SETUP ke baad):
   - `SEND_BACKEND_URL = "https://super-satya-sender.onrender.com"` (apna Render URL)
   - `SEND_API_KEY = "<wahi key jo Render me daali>"`
2. ⚠️ **DHYAAN:** local `app.js` me Supabase ki lines abhi bhi `PASTE_YOUR_…`
   placeholders hain — GitHub wali copy me live keys hain. **Local app.js ko
   seedha upload mat karo** — pehle wahi send-wiring wale changes GitHub wali
   copy par bhi lagao (exact changes: `backend/FRONTEND_CHANGES.md` me likhe
   hain), phir upload karo. Nahi to live Supabase connection toot jayega.
3. `index.html` (inbox note + reply form) seedha upload kar sakte ho — usme koi
   secret nahi hai.
4. GitHub Pages rebuild hone ke baad site kholo: Inbox me channel choose karo,
   "Kisko" me ID/number daalo, message likho, **📤 Asli Reply Bhejo** dabao.
   - Kaamyab hua to: `✅ Bhej diya! Meta message id: ...` dikhega aur Inbox me
     `✅ Sent (Meta)` tag aayega.
   - Fail hua to: Meta ki asli wajah dikhegi (jaise 24h window, permission,
     template) aur row `❌ Failed` mark hogi. Kabhi fake "sent" nahi dikhega.

## "Kisko" me kya daalein (har channel alag hai)

| Channel | "Kisko" field me kya likhein |
|---|---|
| WhatsApp | Number, country code ke saath, bina `+` — jaise `919876543210` |
| Instagram | Recipient ka **IGSID** (Instagram-scoped user id) — `@username` NAHI chalega. IGSID pehle ki conversation se milta hai (Inbox me log kiya hua message / Meta webhook). |
| Facebook | Recipient ka **PSID** (Page-scoped id) — pehle ki conversation se milta hai. |

## Honest limits (ye sab app me bhi likha hai)

- **WhatsApp 24h window:** customer ke last message ke 24 ghante ke baad
  free-form text Meta reject kar deta hai — tab sirf **approved template**
  chalega (`template` field se). Template pehle Meta se approve karwana padta hai.
- **Instagram/Facebook 24h window:** 24h ke baad Messenger me `tag` chahiye
  (jaise `ACCOUNT_UPDATE`); Instagram par bhi human-agent window rules hain.
- **App Review:** Development mode me sirf test users ko bhej sakte ho. Sabko
  bhejne ke liye Meta approval (Part A, step 5) chahiye.
- **Incoming sync NAHI hai:** ye backend sirf **bhejta** hai. Asli inbox me aane
  wale messages ko live padhne ke liye Meta webhook chahiye — wo alag kaam hai,
  is build me nahi hai. Inbox me aane wale message abhi bhi manually log hote hain.
- **Render free tier sota hai:** pehla send 30–60 sec lag sakta hai.
- **Public app hai:** `SEND_API_KEY` frontend me dikhti hai — ye asli secret nahi,
  sirf casual misuse rokne ke liye hai. Asli suraksha: per-minute + daily limits
  aur Meta ke apne limits. Abuse dikhe to Render me key badal do.
- **Rate limits (backend):** default 10 requests/min per IP, 100 successful
  sends/day. Env vars se badal sakte ho.

## Checklist (user ke liye)

- [ ] Meta app banaya (Part A)
- [ ] Page + @64_s4tya connected (Part B)
- [ ] Long-lived / System User token banaya (Part C)
- [ ] WhatsApp option chuna: 1 (Business app) / 2 (Cloud API) / 3 (personal, manual)
- [ ] Render service deploy ki + env vars daale (Part D)
- [ ] `/health` check kiya — channels true dikhe (Part D)
- [ ] app.js me backend URL + key daali, GitHub par publish kiya (Part E)
- [ ] Inbox se ek test message bheja — `✅ Sent (Meta)` dekha (Part E)
