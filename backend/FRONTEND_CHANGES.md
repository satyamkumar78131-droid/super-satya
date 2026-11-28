# Frontend changes for real sending — apply to the LIVE GitHub copy

## ⚠️ Pehle ye padho — bahut zaroori

- **Local `app.js` ko seedha upload MAT karo.** Local copy me Supabase ki lines
  abhi bhi `PASTE_YOUR_SUPABASE_URL_HERE` / `PASTE_YOUR_ANON_KEY_HERE` hain,
  jabki GitHub wali copy me live keys hain (commit 6634602). Local app.js upload
  karne se live Supabase connection toot jayega.
- **Sahi tareeka:** neeche ke 3 changes GitHub wali `app.js` par web editor se
  lagao (exact old text → exact new text, copy-paste karke). `index.html` seedha
  upload kar sakte ho — usme koi secret nahi hai.
- Local files me ye changes **already lage hue hain** — ye doc sirf GitHub copy
  ko sync karne ke liye hai.

---

## Change 1 — app.js: send config block (Supabase config ke turant baad)

**Old text** (exact):
```js
const CONFIGURED = SUPABASE_URL.indexOf("PASTE_YOUR") !== 0 && SUPABASE_ANON_KEY.indexOf("PASTE_YOUR") !== 0;
let sb = null;
if (CONFIGURED && window.supabase) {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
```

**New text** (old text + neeche ka block jod do):
```js
const CONFIGURED = SUPABASE_URL.indexOf("PASTE_YOUR") !== 0 && SUPABASE_ANON_KEY.indexOf("PASTE_YOUR") !== 0;
let sb = null;
if (CONFIGURED && window.supabase) {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// ---------- real message sending (backend) ----------
// Backend (Render) ka URL yahan paste karo — tab tak real sending OFF rehta hai.
// Backend code: backend/ folder me hai, setup: backend/SETUP.md padho.
// TOKEN KABHI YAHAN MAT DAALO — token sirf backend ke env vars me rehta hai.
// (SEND_API_KEY soft gate hai — public app me ye dikhegi, asli secret nahi.)
const SEND_BACKEND_URL = ""; // jaise "https://super-satya-sender.onrender.com"
const SEND_API_KEY = "";     // backend ke SEND_API_KEY jaisa hi
let SEND_STATUS = { configured: false, whatsapp: false, instagram: false, facebook: false };
async function refreshSendStatus() {
  SEND_STATUS = { configured: false, whatsapp: false, instagram: false, facebook: false };
  const el = $("sendStatus");
  if (!SEND_BACKEND_URL) {
    if (el) el.textContent = "Real sending abhi connected nahi hai — backend setup baaki hai (backend/SETUP.md).";
    return;
  }
  try {
    const r = await fetch(SEND_BACKEND_URL.replace(/\/$/, "") + "/config");
    if (!r.ok) throw new Error("config " + r.status);
    SEND_STATUS = await r.json();
    if (el) {
      const live = ["whatsapp", "instagram", "facebook"].filter((c) => SEND_STATUS[c]);
      el.textContent = live.length
        ? "✅ Real sending ON hai: " + live.join(", ") + " — yahan se bheja gaya message asal me jayega."
        : "⚠️ Backend to connected hai, par koi channel configured nahi hai — backend/SETUP.md ke env vars check karo.";
    }
  } catch (e) {
    if (el) el.textContent = "⚠️ Backend se connect nahi ho paya (URL galat ya Render so raha hai) — real sending OFF hai.";
  }
}
```

## Change 2 — app.js: renderInbox me out-message tag (honest status)

**Old text** (exact, ek line):
```js
    "<li><span class='tag'>" + esc(m.channel) + "</span> <b>" + esc(m.sender) + "</b> " + (m.direction === "out" ? "<span class='tag green'>Reply (saved)</span>" : "") +
```

**New text** (exact, ek line):
```js
    "<li><span class='tag'>" + esc(m.channel) + "</span> <b>" + esc(m.sender) + "</b> " + (m.direction === "out" ? (m.status === "sent" ? "<span class='tag green'>✅ Sent (Meta)</span>" : m.status === "failed" ? "<span class='tag red'>❌ Failed</span>" : "<span class='tag'>Saved (record)</span>") : "") +
```

## Change 3 — app.js: replyForm handler poora badlo (real send)

**Old text** (exact):
```js
$("replyForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), channel: "whatsapp", sender: $("rTo").value.trim(), text: $("rText").value.trim(), direction: "out", status: "done" };
  if (!row.sender || !row.text) { alert("Kisko aur kya reply — dono bharo."); return; }
  if (await save("ss_messages", row)) { await logActivity("Reply saved for " + row.sender); e.target.reset(); await refresh(); }
});
```

**New text** (exact — poora block replace karo):
```js
// ---------- real send (backend) — kabhi fake "sent" nahi ----------
// Backend connected nahi hai to kuch bheja nahi jata — sirf saaf wajah dikhti hai.
async function sendRealMessage(channel, to, text) {
  const r = await fetch(SEND_BACKEND_URL.replace(/\/$/, "") + "/send/" + channel, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Send-Key": SEND_API_KEY },
    body: JSON.stringify({ to, text })
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.detail || data.message || ("Backend error " + r.status));
  return data; // {ok, channel, message_id, status} — backend ne 'sent' tabhi likha jab Meta ne accept kiya
}
$("replyForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const channel = $("rChannel").value;
  const to = $("rTo").value.trim();
  const text = $("rText").value.trim();
  if (!to || !text) { alert("Kisko aur kya reply — dono bharo."); return; }
  const statusEl = $("sendStatus");
  // 1) Backend hi nahi hai — bhejna impossible hai, saaf batao, kuch save mat karo.
  if (!SEND_STATUS.configured) {
    if (channel === "whatsapp") {
      statusEl.textContent = "⚠️ Real WhatsApp sending abhi connected nahi hai — tumhara number PERSONAL hai.\n\n3 raaste hain:\n(1) WhatsApp Business app me convert karo (same number, free) — Away Message + Greeting kaam karenge, par SUPER SATYA se send nahi hoga.\n(2) Isi number ko WhatsApp Cloud API par register karo — tab SUPER SATYA se asli message jayega, par number phone app me band ho jayega.\n(3) Personal hi rakho — manual bhejoge, phone se.\n\n🚫 Koi unofficial WhatsApp bot nahi — number ban hone ka risk hai.\nDetails: backend/SETUP.md\n\nKuch bheja nahi gaya — manual bhejne ke liye WhatsApp app me jaakar bhejo.";
    } else {
      statusEl.textContent = "⚠️ Real sending abhi connected nahi hai — backend (Render) setup baaki hai. backend/SETUP.md dekho.\n\nKuch bheja nahi gaya — manual bhejne ke liye usi app me jaakar bhejo.";
    }
    return;
  }
  // 2) Backend hai, par ye channel configured nahi hai.
  if (!SEND_STATUS[channel]) {
    statusEl.textContent = "⚠️ " + channel + " sending backend par configured nahi hai — pehle backend/SETUP.md ke steps poore karo (token/IDs). Kuch bheja nahi gaya.";
    return;
  }
  // 3) Asli send — backend Meta ko bhejega; 'sent' tabhi jab Meta accept kare.
  statusEl.textContent = "⏳ Bhej raha hoon...";
  try {
    const res = await sendRealMessage(channel, to, text);
    await logActivity("✅ Real " + channel + " message bheja: " + to + " (Meta id " + (res.message_id || "—") + ")");
    statusEl.textContent = "✅ Bhej diya! Meta message id: " + (res.message_id || "—");
    e.target.reset();
    await refresh();
  } catch (err) {
    // Backend ne row 'failed' ke roop me save kar li; yahan Meta ki asli wajah dikhao.
    statusEl.textContent = "❌ Bheja nahi gaya: " + err.message + "\nRow 'failed' ke roop me Inbox me save hui hai — kabhi fake 'sent' nahi dikhaya jata.";
    await refresh();
  }
});
```

## Change 4 — app.js: init() me send status check jodo

**Old text** (exact):
```js
  $("app").classList.remove("hidden");
  try { await refresh(); } catch (err) { alert("Supabase se connect nahi ho paya: " + (err && err.message ? err.message : err)); }
```

**New text** (exact):
```js
  $("app").classList.remove("hidden");
  await refreshSendStatus(); // real-send status pata karo (backend connected hai ya nahi)
  try { await refresh(); } catch (err) { alert("Supabase se connect nahi ho paya: " + (err && err.message ? err.message : err)); }
```

---

## index.html — change (seedha upload kar sakte ho, koi secret nahi)

Inbox section (`sec-inbox`) badlo — naya note (3 WhatsApp options) + reply form me
channel dropdown (`rChannel`) + status line (`sendStatus`) + button text
"📤 Asli Reply Bhejo". Local `index.html` me ye change already laga hua hai —
wahi file upload karo.

## Verify karne ke baad

1. `node --check app.js` pass hona chahiye.
2. Site kholo — Inbox me "Real sending abhi connected nahi hai" dikhna chahiye
   (backend URL khaali hai, isliye). Koi fake "sent" nahi dikhna chahiye.
3. Backend URL + key bharne ke baad status badal kar "✅ Real sending ON hai"
   dikhana chahiye (sirf un channels ke liye jo backend par configured hain).
