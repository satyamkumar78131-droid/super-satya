// ============================================================
// SUPER SATYA (PUBLIC) — app logic
// Supabase backend. REAL data only — no demo, no fake numbers.
// ------------------------------------------------------------
// SETUP: apne Supabase project ki values yahan paste karo.
// Supabase Dashboard → Project Settings → API:
//   Project URL  → SUPABASE_URL
//   anon public  → SUPABASE_ANON_KEY
// (anon key public hoti hai — yehi ireel app me bhi use hoti hai.)
// ============================================================
const SUPABASE_URL = "https://lgtvmilclydqnqlaivlx.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxndHZtaWxjbHlkcW5xbGFpdmx4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MDk3MzgsImV4cCI6MjExMTM4NTczOH0.D111tb8zRSkDlz6EqenJE5sfw79xnotKJrC84IVq6bc";

const CONFIGURED = SUPABASE_URL.indexOf("PASTE_YOUR") !== 0 && SUPABASE_ANON_KEY.indexOf("PASTE_YOUR") !== 0;
let sb = null;
if (CONFIGURED && window.supabase) {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// ---------- helpers ----------
const $ = (id) => document.getElementById(id);
const uid = () => "id" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const dstr = (iso) => { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }); };
const dstrShort = (iso) => { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }); };
const startOfMonth = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); };
const monthKey = (iso) => { const d = new Date(iso); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
const thisMonthKey = () => monthKey(new Date().toISOString());

// ---------- state ----------
const S = { customers: [], orders: [], messages: [], comments: [], posts: [], campaigns: [], leads: [], employees: [], tasks: [], automations: [], replies: [], followups: [], notifications: [], accounts: [], settings: null, activity: [] };
const TABLES = [
  ["customers", "ss_customers"], ["orders", "ss_orders"], ["messages", "ss_messages"],
  ["comments", "ss_comments"], ["posts", "ss_social_posts"], ["campaigns", "ss_campaigns"],
  ["leads", "ss_leads"], ["employees", "ss_employees"], ["tasks", "ss_tasks"],
  ["automations", "ss_automations"], ["replies", "ss_auto_replies"], ["followups", "ss_followups"],
  ["notifications", "ss_notifications"], ["accounts", "ss_accounts"]
];

async function loadAll() {
  const jobs = TABLES.map(async ([key, table]) => {
    const r = await sb.from(table).select("*").order("created_at", { ascending: false }).limit(500);
    if (!r.error) S[key] = r.data || [];
  });
  await Promise.all(jobs);
  const st = await sb.from("ss_settings").select("*").eq("id", "main").maybeSingle();
  if (!st.error && st.data) S.settings = st.data;
  const act = await sb.from("ss_activity").select("*").order("created_at", { ascending: false }).limit(20);
  if (!act.error) S.activity = act.data || [];
}

async function logActivity(text) {
  try { await sb.from("ss_activity").insert({ id: uid(), text }); } catch (e) { /* activity is best-effort */ }
}
async function notify(title, body, kind) {
  try { await sb.from("ss_notifications").insert({ id: uid(), title, body: body || "", kind: kind || "info" }); } catch (e) { /* best-effort */ }
}
async function save(table, row) {
  const r = await sb.from(table).insert(row);
  if (r.error) { alert("Save nahi hua: " + r.error.message); return false; }
  return true;
}
async function removeRow(table, id) {
  if (!confirm("Delete karna hai?")) return false;
  const r = await sb.from(table).delete().eq("id", id);
  if (r.error) { alert("Delete nahi hua: " + r.error.message); return false; }
  return true;
}
async function updateRow(table, id, patch) {
  const r = await sb.from(table).update(patch).eq("id", id);
  if (r.error) { alert("Update nahi hua: " + r.error.message); return false; }
  return true;
}
async function refresh() { await loadAll(); renderAll(); }

// ---------- navigation ----------
function showSection(name) {
  document.querySelectorAll("#navChips button").forEach((b) => b.classList.toggle("active", b.dataset.sec === name));
  document.querySelectorAll("main .sec").forEach((s) => s.classList.toggle("active", s.id === "sec-" + name));
  window.scrollTo({ top: 0 });
}
document.querySelectorAll("#navChips button").forEach((b) => b.addEventListener("click", () => showSection(b.dataset.sec)));
$("bellBtn").addEventListener("click", () => showSection("notifications"));

// ---------- charts ----------
function drawBars(canvas, labels, values) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const max = Math.max.apply(null, values.concat([1]));
  const bw = Math.max(8, (W - 20) / values.length - 8);
  values.forEach((v, i) => {
    const h = Math.max(2, ((H - 34) * v) / max);
    const x = 10 + i * (bw + 8), y = H - 22 - h;
    ctx.fillStyle = "#6c2bd9";
    ctx.fillRect(x, y, bw, h);
    ctx.fillStyle = "#333";
    ctx.font = "9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(labels[i], x + bw / 2, H - 8);
    if (v > 0) ctx.fillText(String(v), x + bw / 2, y - 4);
  });
}

// ---------- dashboard ----------
function renderDashboard() {
  const rev = S.orders.reduce((a, o) => a + Number(o.amount || 0), 0);
  const paid = S.orders.filter((o) => o.payment === "paid").length;
  $("dRevenue").textContent = inr(rev);
  $("dSales").textContent = S.orders.length + " (" + paid + " paid)";
  $("dNewCust").textContent = S.customers.filter((c) => monthKey(c.created_at) === thisMonthKey()).length;
  $("dPending").textContent = S.orders.filter((o) => o.status === "placed" || o.status === "paid").length;
  $("dUnread").textContent = S.messages.filter((m) => m.status === "unread").length;
  $("dActiveCamp").textContent = S.campaigns.filter((c) => c.status === "active").length;
  $("dAutoOn").textContent = S.automations.filter((a) => a.enabled).length + S.replies.filter((r) => r.enabled).length + S.followups.filter((f) => f.enabled).length;
  $("dLeads").textContent = S.leads.filter((l) => l.status === "new").length;
  // 14-day revenue chart
  const days = [], vals = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = d.toDateString();
    days.push(d.getDate() + "/" + (d.getMonth() + 1));
    vals.push(S.orders.filter((o) => new Date(o.created_at).toDateString() === key).reduce((a, o) => a + Number(o.amount || 0), 0));
  }
  const has = vals.some((v) => v > 0);
  $("chart14").classList.toggle("hidden", !has);
  $("chart14Empty").classList.toggle("hidden", has);
  if (has) drawBars($("chart14"), days, vals);
  // activity
  $("activityList").innerHTML = S.activity.map((a) => "<li>" + esc(a.text) + "<div class='meta'>" + dstr(a.created_at) + "</div></li>").join("");
  $("activityEmpty").classList.toggle("hidden", S.activity.length > 0);
  // bell
  const unread = S.notifications.filter((n) => !n.is_read).length + S.messages.filter((m) => m.status === "unread").length;
  $("bellCount").textContent = unread;
  $("bellCount").classList.toggle("hidden", unread === 0);
}

// ---------- orders ----------
function orderTag(o) {
  const map = { placed: "amber", paid: "green", shipped: "", delivered: "green" };
  return "<span class='tag " + (map[o.status] || "") + "'>" + esc(o.status) + "</span><span class='tag " + (o.payment === "paid" ? "green" : "red") + "'>" + (o.payment === "paid" ? "Paid" : "Payment Pending") + "</span>";
}
function renderOrders() {
  $("orderList").innerHTML = S.orders.map((o) =>
    "<li><b>" + esc(o.product) + "</b> — " + inr(o.amount) + " <span class='meta'>(" + esc(o.customer_name) + " · " + esc(o.channel) + " · " + dstr(o.created_at) + ")</span><br>" + orderTag(o) +
    "<div class='actions'><button data-next='" + o.id + "'>Status aage badhao</button><button data-del-order='" + o.id + "' class='danger'>Delete</button></div></li>").join("");
  $("orderEmpty").classList.toggle("hidden", S.orders.length > 0);
  const byCh = {};
  S.orders.forEach((o) => { byCh[o.channel] = (byCh[o.channel] || 0) + 1; });
  $("orderChannels").textContent = Object.keys(byCh).map((k) => k + ": " + byCh[k]).join(" · ") || "—";
  document.querySelectorAll("[data-next]").forEach((b) => b.addEventListener("click", async () => {
    const o = S.orders.find((x) => x.id === b.dataset.next);
    const flow = ["placed", "paid", "shipped", "delivered"];
    const nx = flow[Math.min(flow.indexOf(o.status) + 1, 3)];
    if (await updateRow("ss_orders", o.id, { status: nx, payment: nx === "paid" || nx === "shipped" || nx === "delivered" ? "paid" : o.payment })) { await logActivity("Order status: " + o.product + " → " + nx); await refresh(); }
  }));
  document.querySelectorAll("[data-del-order]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_orders", b.dataset.delOrder)) await refresh(); }));
}
$("orderForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), customer_id: "", customer_name: $("oCustomer").value.trim(), product: $("oProduct").value.trim(), amount: Number($("oAmount").value || 0), channel: $("oChannel").value, status: $("oStatus").value, payment: $("oPayment").value };
  if (!row.customer_name || !row.product || !row.amount) { alert("Naam, product aur amount bharo."); return; }
  if (await save("ss_orders", row)) {
    await logActivity("New order: " + row.product + " — " + inr(row.amount) + " (" + row.customer_name + ")");
    await notify("New order", row.product + " — " + inr(row.amount), "order");
    e.target.reset(); await refresh();
  }
});

// ---------- customers ----------
function renderCustomers() {
  $("custList").innerHTML = S.customers.map((c) => {
    const ords = S.orders.filter((o) => o.customer_name.toLowerCase() === c.name.toLowerCase());
    const spent = ords.reduce((a, o) => a + Number(o.amount || 0), 0);
    return "<li><b>" + esc(c.name) + "</b> <span class='tag'>" + esc(c.channel) + "</span><div class='meta'>" + esc(c.phone) + (c.source ? " · Source: " + esc(c.source) : "") + (c.notes ? " · " + esc(c.notes) : "") + "</div><div class='meta'>Orders: " + ords.length + " · Total spend: " + inr(spent) + "</div><div class='actions'><button data-del-cust='" + c.id + "' class='danger'>Delete</button></div></li>";
  }).join("");
  $("custEmpty").classList.toggle("hidden", S.customers.length > 0);
  document.querySelectorAll("[data-del-cust]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_customers", b.dataset.delCust)) await refresh(); }));
}
$("custForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), name: $("cName").value.trim(), phone: $("cPhone").value.trim(), channel: $("cChannel").value, source: $("cSource").value.trim(), notes: $("cNotes").value.trim() };
  if (!row.name) { alert("Naam bharo."); return; }
  if (await save("ss_customers", row)) { await logActivity("New customer: " + row.name); e.target.reset(); await refresh(); }
});

// ---------- inbox ----------
function renderInbox() {
  $("msgList").innerHTML = S.messages.map((m) =>
    "<li><span class='tag'>" + esc(m.channel) + "</span> <b>" + esc(m.sender) + "</b> " + (m.direction === "out" ? "<span class='tag green'>Reply (saved)</span>" : "") +
    "<div>" + esc(m.text) + "</div><div class='meta'>" + dstr(m.created_at) + " · " + esc(m.status) + (m.assigned_to ? " · Assigned: " + esc(m.assigned_to) : "") + "</div>" +
    "<div class='actions'>" + (m.status !== "read" && m.status !== "done" ? "<button data-read='" + m.id + "'>Read mark karo</button>" : "") + (m.status !== "done" ? "<button data-done='" + m.id + "'>Complete karo</button>" : "") + "<button data-del-msg='" + m.id + "' class='danger'>Delete</button></div></li>").join("");
  $("msgEmpty").classList.toggle("hidden", S.messages.length > 0);
  document.querySelectorAll("[data-read]").forEach((b) => b.addEventListener("click", async () => { if (await updateRow("ss_messages", b.dataset.read, { status: "read" })) await refresh(); }));
  document.querySelectorAll("[data-done]").forEach((b) => b.addEventListener("click", async () => { if (await updateRow("ss_messages", b.dataset.done, { status: "done" })) await refresh(); }));
  document.querySelectorAll("[data-del-msg]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_messages", b.dataset.delMsg)) await refresh(); }));
}
$("msgForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), channel: $("mChannel").value, sender: $("mSender").value.trim(), text: $("mText").value.trim(), direction: "in", status: "unread" };
  if (!row.sender || !row.text) { alert("Sender aur message bharo."); return; }
  if (await save("ss_messages", row)) { await notify("New message", row.sender + ": " + row.text.slice(0, 60), "message"); e.target.reset(); await refresh(); }
});
$("replyForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), channel: "whatsapp", sender: $("rTo").value.trim(), text: $("rText").value.trim(), direction: "out", status: "done" };
  if (!row.sender || !row.text) { alert("Kisko aur kya reply — dono bharo."); return; }
  if (await save("ss_messages", row)) { await logActivity("Reply saved for " + row.sender); e.target.reset(); await refresh(); }
});

// ---------- social ----------
function renderSocial() {
  $("postList").innerHTML = S.posts.map((p) =>
    "<li><span class='tag'>" + esc(p.platform) + "</span><span class='tag'>" + esc(p.kind) + "</span><span class='tag " + (p.status === "published" ? "green" : p.status === "scheduled" ? "amber" : "") + "'>" + esc(p.status) + "</span>" +
    "<div>" + esc(p.caption) + "</div><div class='meta'>" + esc(p.hashtags) + (p.location ? " · 📍 " + esc(p.location) : "") + (p.scheduled_at ? " · 🕒 " + dstr(p.scheduled_at) : "") + "</div>" +
    "<div class='meta'>❤️ " + (p.likes || 0) + " · 👁 " + (p.reach || 0) + " reach · ↗ " + (p.shares || 0) + " shares · 💬 " + (p.comments_count || 0) + "</div>" +
    "<div class='actions'><button data-boost='" + p.id + "'>Boost → Campaign</button><button data-del-post='" + p.id + "' class='danger'>Delete</button></div></li>").join("");
  $("postEmpty").classList.toggle("hidden", S.posts.length > 0);
  $("pfPost").innerHTML = S.posts.map((p) => "<option value='" + p.id + "'>" + esc(p.caption.slice(0, 40)) + " (" + esc(p.platform) + " " + esc(p.kind) + ")</option>").join("");
  document.querySelectorAll("[data-boost]").forEach((b) => b.addEventListener("click", async () => {
    const p = S.posts.find((x) => x.id === b.dataset.boost);
    const row = { id: uid(), name: "Boost: " + p.caption.slice(0, 40), kind: "ad", platform: p.platform, objective: "Reach", audience: "", budget: 0, spend: 0, status: "draft", reach: 0, conversions: 0 };
    if (await save("ss_campaigns", row)) { await logActivity("Boost campaign banaya: " + row.name); await refresh(); showSection("ads"); }
  }));
  document.querySelectorAll("[data-del-post]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_social_posts", b.dataset.delPost)) await refresh(); }));
}
$("postForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), platform: $("pPlatform").value, kind: $("pKind").value, caption: $("pCaption").value.trim(), hashtags: $("pHashtags").value.trim(), location: $("pLocation").value.trim(), media_url: $("pMedia").value.trim(), status: $("pStatus").value, scheduled_at: $("pWhen").value ? new Date($("pWhen").value).toISOString() : null, likes: 0, comments_count: 0, shares: 0, reach: 0 };
  if (!row.caption) { alert("Caption bharo."); return; }
  if (await save("ss_social_posts", row)) { await logActivity("Post saved (" + row.platform + " " + row.kind + ", " + row.status + "): " + row.caption.slice(0, 40)); e.target.reset(); await refresh(); }
});
$("perfForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = $("pfPost").value;
  if (!id) { alert("Pehle koi post banao."); return; }
  const patch = {};
  if ($("pfLikes").value !== "") patch.likes = Number($("pfLikes").value);
  if ($("pfReach").value !== "") patch.reach = Number($("pfReach").value);
  if ($("pfShares").value !== "") patch.shares = Number($("pfShares").value);
  if (await updateRow("ss_social_posts", id, patch)) { e.target.reset(); await refresh(); }
});

// ---------- planner ----------
function renderPlanner() {
  const sched = S.posts.filter((p) => p.status === "scheduled").sort((a, b) => new Date(a.scheduled_at || 0) - new Date(b.scheduled_at || 0));
  $("plannerPosts").innerHTML = sched.map((p) => "<li><b>" + esc(p.platform) + " " + esc(p.kind) + "</b> — " + esc(p.caption.slice(0, 60)) + "<div class='meta'>🕒 " + dstr(p.scheduled_at) + "</div></li>").join("");
  $("plannerPostsEmpty").classList.toggle("hidden", sched.length > 0);
  const camps = S.campaigns.filter((c) => c.status === "active" || c.status === "draft");
  $("plannerCamps").innerHTML = camps.map((c) => "<li><b>" + esc(c.name) + "</b> <span class='tag'>" + esc(c.status) + "</span><div class='meta'>" + esc(c.platform) + " · " + (c.start_date ? dstrShort(c.start_date) : "") + (c.end_date ? " → " + dstrShort(c.end_date) : "") + "</div></li>").join("");
  $("plannerCampsEmpty").classList.toggle("hidden", camps.length > 0);
  const tasks = S.tasks.slice().sort((a, b) => new Date(a.due_date || "9999") - new Date(b.due_date || "9999"));
  $("plannerTasks").innerHTML = tasks.map((t) => "<li><b>" + esc(t.title) + "</b> <span class='tag " + (t.status === "done" ? "green" : "") + "'>" + esc(t.status) + "</span><div class='meta'>" + (t.assigned_to ? "👤 " + esc(t.assigned_to) + " · " : "") + (t.due_date ? "📅 " + dstrShort(t.due_date) : "No due date") + "</div></li>").join("");
  $("plannerTasksEmpty").classList.toggle("hidden", tasks.length > 0);
}

// ---------- automation ----------
const KIND_LABEL = { instant: "Instant Reply", away: "Away Message", faq: "FAQ", keyword: "Keyword Reply", welcome: "Welcome", saved: "Saved Reply" };
function renderAutomation() {
  $("arList").innerHTML = S.replies.map((r) =>
    "<li><span class='tag'>" + esc(KIND_LABEL[r.kind] || r.kind) + "</span> " + (r.trigger_text ? "<b>" + esc(r.trigger_text) + "</b> → " : "") + esc(r.reply_text) +
    "<div class='meta'>" + (r.enabled ? "✅ ON" : "⛔ OFF") + "</div>" +
    "<div class='actions'><button data-toggle-reply='" + r.id + "'>" + (r.enabled ? "OFF karo" : "ON karo") + "</button><button data-del-reply='" + r.id + "' class='danger'>Delete</button></div></li>").join("");
  $("arEmpty").classList.toggle("hidden", S.replies.length > 0);
  $("autoList").innerHTML = S.automations.map((a) =>
    "<li><b>" + esc(a.name) + "</b><div>Trigger: " + esc(a.trigger_text) + (a.condition_text ? " · Condition: " + esc(a.condition_text) : "") + " · Action: " + esc(a.action_text) + "</div>" +
    "<div class='meta'>" + (a.enabled ? "✅ ON" : "⛔ OFF") + "</div>" +
    "<div class='actions'><button data-toggle-auto='" + a.id + "'>" + (a.enabled ? "OFF karo" : "ON karo") + "</button><button data-del-auto='" + a.id + "' class='danger'>Delete</button></div></li>").join("");
  $("autoEmpty").classList.toggle("hidden", S.automations.length > 0);
  $("fuList").innerHTML = S.followups.map((f) =>
    "<li><b>" + esc(f.trigger_text) + "</b> → " + esc(f.message_text) + "<div class='meta'>Delay: " + (f.delay_minutes || 0) + " min · " + (f.enabled ? "✅ ON" : "⛔ OFF") + "</div>" +
    "<div class='actions'><button data-toggle-fu='" + f.id + "'>" + (f.enabled ? "OFF karo" : "ON karo") + "</button><button data-del-fu='" + f.id + "' class='danger'>Delete</button></div></li>").join("");
  $("fuEmpty").classList.toggle("hidden", S.followups.length > 0);
  // away form reflects saved settings
  if (S.settings) {
    if ($("awHours").value === "") $("awHours").value = S.settings.working_hours || "";
    $("awActive").checked = !!S.settings.away_active;
  }
  document.querySelectorAll("[data-toggle-reply]").forEach((b) => b.addEventListener("click", async () => { const r = S.replies.find((x) => x.id === b.dataset.toggleReply); if (await updateRow("ss_auto_replies", r.id, { enabled: !r.enabled })) await refresh(); }));
  document.querySelectorAll("[data-del-reply]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_auto_replies", b.dataset.delReply)) await refresh(); }));
  document.querySelectorAll("[data-toggle-auto]").forEach((b) => b.addEventListener("click", async () => { const a = S.automations.find((x) => x.id === b.dataset.toggleAuto); if (await updateRow("ss_automations", a.id, { enabled: !a.enabled })) await refresh(); }));
  document.querySelectorAll("[data-del-auto]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_automations", b.dataset.delAuto)) await refresh(); }));
  document.querySelectorAll("[data-toggle-fu]").forEach((b) => b.addEventListener("click", async () => { const f = S.followups.find((x) => x.id === b.dataset.toggleFu); if (await updateRow("ss_followups", f.id, { enabled: !f.enabled })) await refresh(); }));
  document.querySelectorAll("[data-del-fu]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_followups", b.dataset.delFu)) await refresh(); }));
}
$("irForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), kind: "instant", trigger_text: $("irChannel").value, reply_text: $("irText").value.trim(), enabled: true };
  if (!row.reply_text) { alert("Reply text bharo."); return; }
  if (await save("ss_auto_replies", row)) { await logActivity("Instant Reply set: " + row.reply_text.slice(0, 50)); e.target.reset(); await refresh(); }
});
$("awayForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), kind: "away", trigger_text: "away", reply_text: $("awText").value.trim(), enabled: true };
  if (!row.reply_text) { alert("Away message bharo."); return; }
  const ok = await save("ss_auto_replies", row);
  const st = await sb.from("ss_settings").upsert({ id: "main", working_hours: $("awHours").value.trim(), away_active: $("awActive").checked }, { onConflict: "id" });
  if (ok && !st.error) { await logActivity("Away Message set" + ($("awActive").checked ? " (Away ON)" : "") + ". Hours: " + ($("awHours").value.trim() || "—")); e.target.reset(); await refresh(); }
  else if (st.error) alert("Settings save nahi hui: " + st.error.message);
});
$("faqForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), kind: "faq", trigger_text: $("fqQ").value.trim(), reply_text: $("fqA").value.trim(), enabled: true };
  if (!row.trigger_text || !row.reply_text) { alert("Sawal aur jawab dono bharo."); return; }
  if (await save("ss_auto_replies", row)) { await logActivity("FAQ add: " + row.trigger_text.slice(0, 50)); e.target.reset(); await refresh(); }
});
$("kwForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), kind: "keyword", trigger_text: $("kwTrigger").value.trim().toLowerCase(), reply_text: $("kwReply").value.trim(), enabled: true };
  if (!row.trigger_text || !row.reply_text) { alert("Keyword aur reply dono bharo."); return; }
  if (await save("ss_auto_replies", row)) { await logActivity("Keyword reply add: " + row.trigger_text); e.target.reset(); await refresh(); }
});
$("fuForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), trigger_text: $("fuTrigger").value.trim(), message_text: $("fuMsg").value.trim(), delay_minutes: Number($("fuDelay").value || 0), enabled: true };
  if (!row.trigger_text || !row.message_text) { alert("Trigger aur message dono bharo."); return; }
  if (await save("ss_followups", row)) { await logActivity("Follow-up rule add: " + row.trigger_text.slice(0, 50)); e.target.reset(); await refresh(); }
});
$("autoForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), name: $("aName").value.trim(), trigger_text: $("aTrigger").value.trim(), condition_text: $("aCondition").value.trim(), action_text: $("aAction").value.trim(), enabled: true };
  if (!row.name || !row.trigger_text || !row.action_text) { alert("Naam, trigger aur action bharo."); return; }
  if (await save("ss_automations", row)) { await logActivity("Automation rule add: " + row.name); e.target.reset(); await refresh(); }
});
// --- rule-based test engine (no real sending — test only) ---
$("testForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = $("testMsg").value.trim();
  const low = msg.toLowerCase();
  let fired = null, reply = null;
  const awayOn = S.settings && S.settings.away_active;
  const away = S.replies.find((r) => r.kind === "away" && r.enabled);
  if (awayOn && away) { fired = "Away Message (business unavailable hai)"; reply = away.reply_text; }
  if (!fired) {
    const kw = S.replies.find((r) => r.kind === "keyword" && r.enabled && r.trigger_text && low.includes(r.trigger_text.toLowerCase()));
    if (kw) { fired = "Keyword Reply — keyword: '" + kw.trigger_text + "'"; reply = kw.reply_text; }
  }
  if (!fired) {
    const faq = S.replies.find((r) => {
      if (r.kind !== "faq" || !r.enabled) return false;
      const words = r.trigger_text.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length > 3);
      return words.some((w) => low.includes(w));
    });
    if (faq) { fired = "FAQ — sawal: '" + faq.trigger_text + "'"; reply = faq.reply_text; }
  }
  if (!fired) {
    const inst = S.replies.find((r) => r.kind === "instant" && r.enabled);
    if (inst) { fired = "Instant Reply (pehli baar contact / default)"; reply = inst.reply_text; }
  }
  const box = $("testResult");
  box.classList.remove("hidden");
  if (fired) box.textContent = "✅ Rule match: " + fired + "\n\nReply jo jayega:\n" + reply + "\n\n(Ye sirf test hai — asal me kuch bheja nahi gaya. Real auto-send ke liye Meta connection chahiye.)";
  else box.textContent = "❌ Koi rule match nahi hua.\n\nPehle Instant Reply, Keyword Reply ya FAQ set karo — phir test dobara karo.";
});

// ---------- comments ----------
function renderComments() {
  $("commentList").innerHTML = S.comments.map((c) =>
    "<li><span class='tag'>" + esc(c.platform) + "</span> <b>" + esc(c.author) + "</b> <span class='tag " + (c.status === "hidden" ? "amber" : c.status === "deleted" ? "red" : "green") + "'>" + esc(c.status) + "</span>" +
    "<div>" + esc(c.text) + "</div><div class='meta'>" + (c.post_ref ? "Post: " + esc(c.post_ref) + " · " : "") + dstr(c.created_at) + "</div>" +
    "<div class='actions'>" + (c.status !== "hidden" ? "<button data-hide-cm='" + c.id + "'>Hide karo</button>" : "<button data-show-cm='" + c.id + "'>Show karo</button>") + "<button data-del-cm='" + c.id + "' class='danger'>Delete</button></div></li>").join("");
  $("commentEmpty").classList.toggle("hidden", S.comments.length > 0);
  document.querySelectorAll("[data-hide-cm]").forEach((b) => b.addEventListener("click", async () => { if (await updateRow("ss_comments", b.dataset.hideCm, { status: "hidden" })) await refresh(); }));
  document.querySelectorAll("[data-show-cm]").forEach((b) => b.addEventListener("click", async () => { if (await updateRow("ss_comments", b.dataset.showCm, { status: "visible" })) await refresh(); }));
  document.querySelectorAll("[data-del-cm]").forEach((b) => b.addEventListener("click", async () => { if (await updateRow("ss_comments", b.dataset.delCm, { status: "deleted" })) await refresh(); }));
}
$("commentForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), platform: $("cmPlatform").value, post_ref: $("cmPost").value.trim(), author: $("cmAuthor").value.trim(), text: $("cmText").value.trim(), status: "visible" };
  if (!row.author || !row.text) { alert("Author aur comment bharo."); return; }
  if (await save("ss_comments", row)) { await notify("New comment", row.author + ": " + row.text.slice(0, 60), "comment"); e.target.reset(); await refresh(); }
});

// ---------- campaigns (ads + marketing) ----------
function renderCampaigns() {
  $("campList").innerHTML = S.campaigns.map((c) =>
    "<li><b>" + esc(c.name) + "</b> <span class='tag'>" + esc(c.kind) + "</span><span class='tag'>" + esc(c.platform) + "</span><span class='tag " + (c.status === "active" ? "green" : c.status === "paused" ? "amber" : "") + "'>" + esc(c.status) + "</span>" +
    "<div class='meta'>" + (c.objective ? "Objective: " + esc(c.objective) + " · " : "") + (c.audience ? "Audience: " + esc(c.audience) + " · " : "") + "Budget: " + inr(c.budget) + " · Spend: " + inr(c.spend) + "</div>" +
    "<div class='meta'>Reach: " + (c.reach || 0) + " · Conversions: " + (c.conversions || 0) + (c.start_date ? " · " + dstrShort(c.start_date) + (c.end_date ? " → " + dstrShort(c.end_date) : "") : "") + "</div>" +
    "<div class='actions'>" + (c.status !== "active" ? "<button data-start-cp='" + c.id + "'>Active karo</button>" : "<button data-pause-cp='" + c.id + "'>Pause karo</button>") + "<button data-del-cp='" + c.id + "' class='danger'>Delete</button></div></li>").join("");
  $("campEmpty").classList.toggle("hidden", S.campaigns.length > 0);
  $("crCamp").innerHTML = S.campaigns.map((c) => "<option value='" + c.id + "'>" + esc(c.name) + "</option>").join("");
  document.querySelectorAll("[data-start-cp]").forEach((b) => b.addEventListener("click", async () => { if (await updateRow("ss_campaigns", b.dataset.startCp, { status: "active" })) await refresh(); }));
  document.querySelectorAll("[data-pause-cp]").forEach((b) => b.addEventListener("click", async () => { if (await updateRow("ss_campaigns", b.dataset.pauseCp, { status: "paused" })) await refresh(); }));
  document.querySelectorAll("[data-del-cp]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_campaigns", b.dataset.delCp)) await refresh(); }));
}
$("campForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), name: $("cpName").value.trim(), kind: $("cpKind").value, platform: $("cpPlatform").value, objective: $("cpObjective").value.trim(), audience: $("cpAudience").value.trim(), budget: Number($("cpBudget").value || 0), spend: 0, status: $("cpStatus").value, reach: 0, conversions: 0, start_date: $("cpStart").value || null, end_date: $("cpEnd").value || null };
  if (!row.name) { alert("Campaign ka naam bharo."); return; }
  if (await save("ss_campaigns", row)) { await logActivity("Campaign banaya: " + row.name + " (" + row.platform + ")"); e.target.reset(); await refresh(); }
});
$("campResForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = $("crCamp").value;
  if (!id) { alert("Pehle koi campaign banao."); return; }
  const patch = {};
  if ($("crSpend").value !== "") patch.spend = Number($("crSpend").value);
  if ($("crReach").value !== "") patch.reach = Number($("crReach").value);
  if ($("crConv").value !== "") patch.conversions = Number($("crConv").value);
  if (await updateRow("ss_campaigns", id, patch)) { e.target.reset(); await refresh(); }
});

// ---------- marketing ----------
function renderMarketing() {
  $("mkTotal").textContent = S.campaigns.length;
  $("mkActive").textContent = S.campaigns.filter((c) => c.status === "active").length;
  $("mkBudget").textContent = inr(S.campaigns.reduce((a, c) => a + Number(c.budget || 0), 0));
  $("mkSpend").textContent = inr(S.campaigns.reduce((a, c) => a + Number(c.spend || 0), 0));
  $("mkReach").textContent = S.campaigns.reduce((a, c) => a + Number(c.reach || 0), 0);
  $("mkConv").textContent = S.campaigns.reduce((a, c) => a + Number(c.conversions || 0), 0);
  const byCh = {};
  S.customers.forEach((c) => { byCh[c.channel] = (byCh[c.channel] || 0) + 1; });
  $("mkSegments").innerHTML = Object.keys(byCh).map((k) => "<li><b>" + esc(k) + "</b> — " + byCh[k] + " customers</li>").join("");
  $("mkSegEmpty").classList.toggle("hidden", Object.keys(byCh).length > 0);
  const mk = S.campaigns.filter((c) => c.kind === "marketing");
  $("mkList").innerHTML = mk.map((c) => "<li><b>" + esc(c.name) + "</b> <span class='tag'>" + esc(c.status) + "</span><div class='meta'>Budget: " + inr(c.budget) + " · Reach: " + (c.reach || 0) + " · Conversions: " + (c.conversions || 0) + "</div></li>").join("");
  $("mkEmpty").classList.toggle("hidden", mk.length > 0);
}

// ---------- leads ----------
function renderLeads() {
  $("leadList").innerHTML = S.leads.map((l) =>
    "<li><b>" + esc(l.name) + "</b> <span class='tag " + (l.status === "converted" ? "green" : l.status === "new" ? "amber" : "") + "'>" + esc(l.status) + "</span>" +
    "<div class='meta'>" + esc(l.contact) + (l.source ? " · Source: " + esc(l.source) : "") + (l.assigned_to ? " · Assigned: " + esc(l.assigned_to) : "") + (l.notes ? " · " + esc(l.notes) : "") + " · " + dstr(l.created_at) + "</div>" +
    "<div class='actions'>" + (l.status !== "contacted" ? "<button data-lead-st='" + l.id + "|contacted'>Contacted</button>" : "") + (l.status !== "converted" ? "<button data-lead-st='" + l.id + "|converted'>Converted</button>" : "") + "<button data-del-lead='" + l.id + "' class='danger'>Delete</button></div></li>").join("");
  $("leadEmpty").classList.toggle("hidden", S.leads.length > 0);
  document.querySelectorAll("[data-lead-st]").forEach((b) => b.addEventListener("click", async () => { const [id, st] = b.dataset.leadSt.split("|"); if (await updateRow("ss_leads", id, { status: st })) await refresh(); }));
  document.querySelectorAll("[data-del-lead]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_leads", b.dataset.delLead)) await refresh(); }));
}
$("leadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), name: $("lName").value.trim(), contact: $("lContact").value.trim(), source: $("lSource").value.trim(), status: $("lStatus").value, assigned_to: "", notes: $("lNotes").value.trim() };
  if (!row.name) { alert("Lead ka naam bharo."); return; }
  if (await save("ss_leads", row)) { await logActivity("New lead: " + row.name); e.target.reset(); await refresh(); }
});

// ---------- insights ----------
function renderInsights() {
  $("iReach").textContent = S.posts.reduce((a, p) => a + Number(p.reach || 0), 0);
  $("iLikes").textContent = S.posts.reduce((a, p) => a + Number(p.likes || 0), 0);
  $("iComments").textContent = S.comments.length;
  $("iShares").textContent = S.posts.reduce((a, p) => a + Number(p.shares || 0), 0);
  $("iFollowers").textContent = S.accounts.reduce((a, x) => a + Number(x.followers || 0), 0);
  $("iPosts").textContent = S.posts.filter((p) => p.kind === "post").length;
  $("iReels").textContent = S.posts.filter((p) => p.kind === "reel").length;
  $("iSpend").textContent = inr(S.campaigns.reduce((a, c) => a + Number(c.spend || 0), 0));
  const top = S.posts.slice().sort((a, b) => Number(b.reach || 0) - Number(a.reach || 0)).slice(0, 5);
  $("topPosts").innerHTML = top.map((p) => "<li><b>" + esc(p.platform) + " " + esc(p.kind) + "</b> — " + esc(p.caption.slice(0, 60)) + "<div class='meta'>Reach: " + (p.reach || 0) + " · ❤️ " + (p.likes || 0) + " · ↗ " + (p.shares || 0) + "</div></li>").join("");
  $("topPostsEmpty").classList.toggle("hidden", top.length > 0);
  $("followerList").innerHTML = S.accounts.map((a) => "<li><b>" + esc(a.name) + "</b> <span class='tag'>" + esc(a.platform) + "</span><div class='meta'>" + esc(a.handle) + " · Followers: " + (a.followers || 0) + "</div></li>").join("");
  $("followerEmpty").classList.toggle("hidden", S.accounts.length > 0);
}

// ---------- reports ----------
function renderReports() {
  const labels = [], rev = [], cust = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    labels.push(d.toLocaleDateString("en-IN", { month: "short" }));
    rev.push(S.orders.filter((o) => monthKey(o.created_at) === key).reduce((a, o) => a + Number(o.amount || 0), 0));
    cust.push(S.customers.filter((c) => monthKey(c.created_at) === key).length);
  }
  const hasRev = rev.some((v) => v > 0);
  $("chart6m").classList.toggle("hidden", !hasRev);
  $("chart6mEmpty").classList.toggle("hidden", hasRev);
  if (hasRev) drawBars($("chart6m"), labels, rev);
  const hasCust = cust.some((v) => v > 0);
  $("chartCust6m").classList.toggle("hidden", !hasCust);
  $("chartCustEmpty").classList.toggle("hidden", hasCust);
  if (hasCust) drawBars($("chartCust6m"), labels, cust);
  const byProd = {};
  S.orders.forEach((o) => { byProd[o.product] = byProd[o.product] || { n: 0, amt: 0 }; byProd[o.product].n++; byProd[o.product].amt += Number(o.amount || 0); });
  const best = Object.keys(byProd).sort((a, b) => byProd[b].amt - byProd[a].amt).slice(0, 5);
  $("bestList").innerHTML = best.map((p) => "<li><b>" + esc(p) + "</b> — " + byProd[p].n + " orders · " + inr(byProd[p].amt) + "</li>").join("");
  $("bestEmpty").classList.toggle("hidden", best.length > 0);
  $("adList").innerHTML = S.campaigns.map((c) => "<li><b>" + esc(c.name) + "</b><div class='meta'>Spend: " + inr(c.spend) + " · Conversions: " + (c.conversions || 0) + " · Reach: " + (c.reach || 0) + "</div></li>").join("");
  $("adEmpty").classList.toggle("hidden", S.campaigns.length > 0);
}

// ---------- team ----------
function renderTeam() {
  $("empList").innerHTML = S.employees.map((e) =>
    "<li><b>" + esc(e.name) + "</b> <span class='tag'>" + esc(e.role) + "</span><div class='meta'>" + esc(e.phone) + (e.shift ? " · Shift: " + esc(e.shift) : "") + "</div><div class='actions'><button data-del-emp='" + e.id + "' class='danger'>Delete</button></div></li>").join("");
  $("empEmpty").classList.toggle("hidden", S.employees.length > 0);
  $("taskList").innerHTML = S.tasks.map((t) =>
    "<li><b>" + esc(t.title) + "</b> <span class='tag " + (t.status === "done" ? "green" : "") + "'>" + esc(t.status) + "</span><div class='meta'>" + (t.assigned_to ? "👤 " + esc(t.assigned_to) + " · " : "") + (t.due_date ? "📅 " + dstrShort(t.due_date) : "") + "</div>" +
    "<div class='actions'>" + (t.status !== "done" ? "<button data-task-done='" + t.id + "'>Done karo</button>" : "") + "<button data-del-task='" + t.id + "' class='danger'>Delete</button></div></li>").join("");
  $("taskEmpty").classList.toggle("hidden", S.tasks.length > 0);
  document.querySelectorAll("[data-del-emp]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_employees", b.dataset.delEmp)) await refresh(); }));
  document.querySelectorAll("[data-task-done]").forEach((b) => b.addEventListener("click", async () => { if (await updateRow("ss_tasks", b.dataset.taskDone, { status: "done" })) await refresh(); }));
  document.querySelectorAll("[data-del-task]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_tasks", b.dataset.delTask)) await refresh(); }));
}
$("empForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), name: $("eName").value.trim(), role: $("eRole").value, phone: $("ePhone").value.trim(), shift: $("eShift").value.trim() };
  if (!row.name) { alert("Naam bharo."); return; }
  if (await save("ss_employees", row)) { await logActivity("Employee add: " + row.name + " (" + row.role + ")"); e.target.reset(); await refresh(); }
});
$("taskForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), title: $("tTitle").value.trim(), assigned_to: $("tWho").value.trim(), status: $("tStatus").value, due_date: $("tDue").value || null };
  if (!row.title) { alert("Task bharo."); return; }
  if (await save("ss_tasks", row)) { await logActivity("Task add: " + row.title); e.target.reset(); await refresh(); }
});

// ---------- AI assistant (rule-based, real data only) ----------
function aiAnswer(q) {
  const low = q.toLowerCase();
  const monthRev = S.orders.filter((o) => monthKey(o.created_at) === thisMonthKey()).reduce((a, o) => a + Number(o.amount || 0), 0);
  const monthOrders = S.orders.filter((o) => monthKey(o.created_at) === thisMonthKey()).length;
  if (/sale|bikri|revenue|kamai|income/.test(low)) {
    return "Is mahine ki sale: " + inr(monthRev) + " (" + monthOrders + " orders).\nTotal revenue (sabhi): " + inr(S.orders.reduce((a, o) => a + Number(o.amount || 0), 0)) + " (" + S.orders.length + " orders).";
  }
  if (/pending/.test(low)) {
    const p = S.orders.filter((o) => o.status === "placed" || o.status === "paid");
    return "Pending orders: " + p.length + (p.length ? "\n" + p.slice(0, 5).map((o) => "• " + o.product + " — " + inr(o.amount) + " (" + o.customer_name + ")").join("\n") : "\nKoi pending order nahi — sab clear hai!");
  }
  if (/best|zyada bik|top product|sabse/.test(low)) {
    const byProd = {};
    S.orders.forEach((o) => { byProd[o.product] = (byProd[o.product] || 0) + Number(o.amount || 0); });
    const keys = Object.keys(byProd).sort((a, b) => byProd[b] - byProd[a]);
    return keys.length ? "Sabse zyada bikne wala product: " + keys[0] + " — " + inr(byProd[keys[0]]) + " ki sale." : "Abhi koi sale nahi hui — pehla order add karte hi best product bata dunga.";
  }
  if (/customer|grahak/.test(low)) {
    return "Total customers: " + S.customers.length + ". Is mahine naye: " + S.customers.filter((c) => monthKey(c.created_at) === thisMonthKey()).length + ".";
  }
  if (/unread|message|inbox/.test(low)) {
    return "Unread messages: " + S.messages.filter((m) => m.status === "unread").length + ". Total messages: " + S.messages.length + ".";
  }
  if (/lead/.test(low)) {
    return "Leads: total " + S.leads.length + " — New: " + S.leads.filter((l) => l.status === "new").length + ", Converted: " + S.leads.filter((l) => l.status === "converted").length + ".";
  }
  if (/campaign|ad|ads/.test(low)) {
    return "Campaigns: total " + S.campaigns.length + " — Active: " + S.campaigns.filter((c) => c.status === "active").length + ". Total spend: " + inr(S.campaigns.reduce((a, c) => a + Number(c.spend || 0), 0)) + ".";
  }
  if (/hour|timing|kab|khula|band/.test(low)) {
    return S.settings && S.settings.working_hours ? "Business hours: " + S.settings.working_hours + "." : "Business hours abhi set nahi hain — Automation section me Away Message ke saath set karo.";
  }
  return "Main tumhare saved data se ye bata sakta hoon:\n• Is month kitni sale hui?\n• Kitne pending orders hain?\n• Sabse zyada bikne wala product?\n• Kitne customers / leads hain?\n• Kitne unread messages hain?\n• Campaigns aur spend kitna hai?\n\nNeeche Generator se customer reply, ad copy, caption ya content idea bhi likhwa sakte ho.";
}
$("aiForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const box = $("aiAnswer");
  box.classList.remove("hidden");
  box.textContent = aiAnswer($("aiQ").value.trim());
});
document.querySelectorAll(".quick button").forEach((b) => b.addEventListener("click", () => {
  const box = $("aiAnswer");
  box.classList.remove("hidden");
  box.textContent = aiAnswer(b.dataset.q);
}));
$("genForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const kind = $("gKind").value, topic = $("gTopic").value.trim();
  const biz = (S.settings && S.settings.business_name) || "SUPER SATYA";
  let out = "";
  if (kind === "reply") out = "Namaste! 🙏 " + topic + " ke liye shukriya. Haan, available hai — order ke liye product ka naam aur apna address bhej dijiye. — " + biz;
  else if (kind === "ad") out = "🔥 " + topic + " — Limited Offer!\n\nBest quality, best price. Aaj hi order karo!\n📩 DM karo ya WhatsApp par message bhejo.\n— " + biz;
  else if (kind === "caption") {
    const tags = topic.split(/[\s,]+/).filter(Boolean).slice(0, 5).map((w) => "#" + w.replace(/[^a-zA-Z0-9]/g, "")).join(" ");
    out = "✨ " + topic + " ✨\n\nNaya collection aa gaya! Pasand aaye to DM karo. 💬\n\n" + tags + " #fashion #shopping #newcollection";
  } else out = "Content ideas — " + topic + ":\n1. Reel: " + topic + " ka close-up + price reveal.\n2. Story poll: Kaunsa colour pasand hai?\n3. Post: Customer review + photo.\n4. Reel: Packing aur delivery behind-the-scenes.";
  const box = $("genAnswer");
  box.classList.remove("hidden");
  box.textContent = out;
});

// ---------- accounts ----------
function renderAccounts() {
  $("accList").innerHTML = S.accounts.map((a) =>
    "<li><b>" + esc(a.name) + "</b> <span class='tag'>" + esc(a.platform) + "</span><span class='tag'>" + esc(a.status) + "</span><div class='meta'>" + esc(a.handle) + " · Followers: " + (a.followers || 0) + " · " + dstr(a.created_at) + "</div><div class='actions'><button data-del-acc='" + a.id + "' class='danger'>Delete</button></div></li>").join("");
  $("accEmpty").classList.toggle("hidden", S.accounts.length > 0);
  document.querySelectorAll("[data-del-acc]").forEach((b) => b.addEventListener("click", async () => { if (await removeRow("ss_accounts", b.dataset.delAcc)) await refresh(); }));
}
$("accForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), platform: $("acPlatform").value, name: $("acName").value.trim(), handle: $("acHandle").value.trim(), followers: Number($("acFollowers").value || 0), status: "recorded" };
  if (!row.name) { alert("Naam bharo."); return; }
  if (await save("ss_accounts", row)) { await logActivity("Account record: " + row.name + " (" + row.platform + ")"); e.target.reset(); await refresh(); }
});

// ---------- notifications ----------
function renderNotifications() {
  $("notifList").innerHTML = S.notifications.map((n) =>
    "<li><b>" + esc(n.title) + "</b> " + (n.is_read ? "" : "<span class='tag red'>NEW</span>") + "<div>" + esc(n.body) + "</div><div class='meta'>" + dstr(n.created_at) + "</div></li>").join("");
  $("notifEmpty").classList.toggle("hidden", S.notifications.length > 0);
}
$("notifForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: uid(), title: $("nTitle").value.trim(), body: $("nBody").value.trim(), kind: "info", is_read: false };
  if (!row.title) { alert("Title bharo."); return; }
  if (await save("ss_notifications", row)) { e.target.reset(); await refresh(); }
});
$("markReadBtn").addEventListener("click", async () => {
  const r = await sb.from("ss_notifications").update({ is_read: true }).eq("is_read", false);
  if (!r.error) await refresh(); else alert("Update nahi hua: " + r.error.message);
});

// ---------- settings ----------
$("setForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const row = { id: "main", business_name: $("sName").value.trim() || "SUPER SATYA", phone: $("sPhone").value.trim(), email: $("sEmail").value.trim(), address: $("sAddress").value.trim() };
  const r = await sb.from("ss_settings").upsert(row, { onConflict: "id" });
  if (r.error) { alert("Settings save nahi hui: " + r.error.message); return; }
  $("bizName").textContent = row.business_name;
  await logActivity("Business settings update ki gayi");
  await refresh();
});
function renderSettings() {
  if (S.settings) {
    $("bizName").textContent = S.settings.business_name || "SUPER SATYA";
    $("sName").value = S.settings.business_name || "";
    $("sPhone").value = S.settings.phone || "";
    $("sEmail").value = S.settings.email || "";
    $("sAddress").value = S.settings.address || "";
  }
}

// ---------- render all + init ----------
function renderAll() {
  renderDashboard(); renderOrders(); renderCustomers(); renderInbox(); renderSocial(); renderPlanner();
  renderAutomation(); renderComments(); renderCampaigns(); renderMarketing(); renderLeads();
  renderInsights(); renderReports(); renderTeam(); renderAccounts(); renderNotifications(); renderSettings();
}
async function init() {
  if (!CONFIGURED) { $("setupScreen").classList.remove("hidden"); return; }
  if (!sb) { $("setupScreen").classList.remove("hidden"); return; }
  $("app").classList.remove("hidden");
  try { await refresh(); } catch (err) { alert("Supabase se connect nahi ho paya: " + (err && err.message ? err.message : err)); }
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
