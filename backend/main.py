"""SUPER SATYA — real message sender backend (FastAPI).

Sends REAL messages on three channels via Meta Graph API:
  - WhatsApp  → WhatsApp Business Cloud API
  - Instagram → Instagram Messaging API (Professional account, Page-connected)
  - Facebook  → Messenger Send API

Tokens live ONLY in environment variables. NEVER put a token in this file,
in chat, or in the public frontend repo — anyone with the link could steal it.

Honest WhatsApp note (user's number is PERSONAL):
  A personal WhatsApp number CANNOT send through the Cloud API. The Cloud API
  route below works only for a number registered as a WhatsApp Business
  number on the Cloud API — and such a number stops working in the WhatsApp
  phone app at the same time. There is deliberately NO unofficial WhatsApp
  Web automation here: it violates WhatsApp's terms and risks the number
  being banned. See backend/SETUP.md for the three honest options.

A message is marked 'sent' in Supabase ONLY when Meta actually accepted it
(returns a message id). Anything Meta rejects is stored as 'failed' with the
real error shown to the user. Nothing is ever faked.
"""

import os
import re
import time
import uuid
from datetime import date

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

GRAPH = "https://graph.facebook.com/v19.0"

# --- env config (all secrets come from here, never hardcoded) ---
META_ACCESS_TOKEN = os.environ.get("META_ACCESS_TOKEN", "")
WHATSAPP_PHONE_NUMBER_ID = os.environ.get("WHATSAPP_PHONE_NUMBER_ID", "")
IG_USER_ID = os.environ.get("IG_USER_ID", "")
META_PAGE_ID = os.environ.get("META_PAGE_ID", "")
SUPABASE_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
SEND_API_KEY = os.environ.get("SEND_API_KEY", "")
CORS_ORIGINS = [
    o.strip()
    for o in os.environ.get(
        "CORS_ORIGINS",
        "https://satyamkumar78131-droid.github.io,http://localhost:8000,http://127.0.0.1:8000",
    ).split(",")
    if o.strip()
]
DAILY_SEND_LIMIT = int(os.environ.get("DAILY_SEND_LIMIT", "100"))
RATE_LIMIT_PER_MINUTE = int(os.environ.get("RATE_LIMIT_PER_MINUTE", "10"))

# Per-channel text limits (Meta's own limits)
LIMITS = {"whatsapp": 4096, "instagram": 1000, "facebook": 2000}

app = FastAPI(title="SUPER SATYA sender")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# --- soft abuse guards (in-memory; reset when the free service restarts/sleeps) ---
_hits = {}  # ip -> [timestamps within last 60s]
_sent_today = {"date": str(date.today()), "count": 0}


def _rate_ok(ip: str) -> bool:
    now = time.time()
    lst = [t for t in _hits.get(ip, []) if now - t < 60]
    if len(lst) >= RATE_LIMIT_PER_MINUTE:
        return False
    lst.append(now)
    _hits[ip] = lst
    return True


def _daily_ok() -> bool:
    today = str(date.today())
    if _sent_today["date"] != today:
        _sent_today["date"] = today
        _sent_today["count"] = 0
    return _sent_today["count"] < DAILY_SEND_LIMIT


def channel_configured(ch: str) -> bool:
    """True only when the env vars for that channel are actually present."""
    if not META_ACCESS_TOKEN:
        return False
    if ch == "whatsapp":
        return bool(WHATSAPP_PHONE_NUMBER_ID)
    if ch == "instagram":
        return bool(IG_USER_ID)
    if ch == "facebook":
        return bool(META_PAGE_ID)
    return False


# --- models ---
class SendReq(BaseModel):
    to: str = Field(..., min_length=1, max_length=100)
    text: str = Field(..., min_length=1, max_length=4096)
    # WhatsApp only: approved template name. Free-form text outside the 24h
    # customer-service window is rejected by Meta — then a template is needed.
    template: str | None = None
    # Messenger only: message tag (e.g. ACCOUNT_UPDATE) for outside-24h sends.
    tag: str | None = None


class SendRes(BaseModel):
    ok: bool
    channel: str
    status: str
    message_id: str | None = None
    detail: str | None = None


# --- Supabase logging (service_role key bypasses RLS; backend only) ---
async def log_to_supabase(channel: str, to: str, text: str, status: str):
    if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
        return
    row = {
        "id": "id" + uuid.uuid4().hex[:12],
        "channel": channel,
        "sender": to,
        "text": text,
        "direction": "out",
        "status": status,  # 'sent' ONLY when Meta accepted it, else 'failed'
        "assigned_to": "",
    }
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            await c.post(
                f"{SUPABASE_URL}/rest/v1/ss_messages",
                json=row,
                headers={
                    "apikey": SUPABASE_SERVICE_KEY,
                    "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
                    "Content-Type": "application/json",
                    "Prefer": "return=minimal",
                },
            )
    except Exception:
        pass  # logging must never break the send result


# --- Meta Graph API helper ---
async def meta_post(path: str, payload: dict) -> dict:
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(
            f"{GRAPH}{path}",
            json=payload,
            headers={
                "Authorization": f"Bearer {META_ACCESS_TOKEN}",
                "Content-Type": "application/json",
            },
        )
    try:
        data = r.json()
    except Exception:
        data = {}
    if r.status_code >= 400 or "error" in data:
        err = data.get("error", {}) or {}
        # Surface Meta's REAL reason (e.g. 24h window, permissions, template)
        raise HTTPException(
            status_code=502,
            detail=err.get("message", f"Meta error {r.status_code}"),
        )
    return data


# --- channel senders ---
def _clean_phone(to: str) -> str:
    digits = re.sub(r"\D", "", to)
    if len(digits) < 8 or len(digits) > 15:
        raise HTTPException(
            status_code=400,
            detail="WhatsApp number galat hai — country code ke saath number likho, jaise 919876543210.",
        )
    return digits


async def send_whatsapp(to: str, text: str, template: str | None) -> str:
    phone = _clean_phone(to)
    if template:
        payload = {
            "messaging_product": "whatsapp",
            "to": phone,
            "type": "template",
            "template": {"name": template, "language": {"code": "en_US"}},
        }
    else:
        payload = {
            "messaging_product": "whatsapp",
            "to": phone,
            "type": "text",
            "text": {"preview_url": False, "body": text},
        }
    data = await meta_post(f"/{WHATSAPP_PHONE_NUMBER_ID}/messages", payload)
    msgs = data.get("messages") or []
    if not msgs or not msgs[0].get("id"):
        raise HTTPException(
            status_code=502,
            detail="Meta ne message accept nahi kiya (koi message id nahi mili).",
        )
    return msgs[0]["id"]


async def send_instagram(to: str, text: str) -> str:
    # 'to' = recipient's Instagram-scoped user id (IGSID), NOT the @username.
    # IGSID comes from a previous conversation (webhook / inbox) — see SETUP.md.
    payload = {"recipient": {"id": to}, "message": {"text": text}}
    data = await meta_post(f"/{IG_USER_ID}/messages", payload)
    mid = data.get("message_id")
    if not mid:
        raise HTTPException(
            status_code=502,
            detail="Meta ne message accept nahi kiya (koi message id nahi mili).",
        )
    return mid


async def send_facebook(to: str, text: str, tag: str | None) -> str:
    # 'to' = recipient's Page-scoped id (PSID) from a previous conversation.
    payload = {
        "recipient": {"id": to},
        "message": {"text": text},
        "messaging_type": "MESSAGE_TAG" if tag else "RESPONSE",
    }
    if tag:
        payload["tag"] = tag
    data = await meta_post("/me/messages", payload)
    mid = data.get("message_id")
    if not mid:
        raise HTTPException(
            status_code=502,
            detail="Meta ne message accept nahi kiya (koi message id nahi mili).",
        )
    return mid


# --- endpoints ---
@app.get("/")
async def root():
    return {
        "service": "super-satya-sender",
        "ok": True,
        "channels": {ch: channel_configured(ch) for ch in ("whatsapp", "instagram", "facebook")},
    }


@app.get("/health")
async def health():
    return {
        "ok": True,
        "service": "super-satya-sender",
        "channels": {ch: channel_configured(ch) for ch in ("whatsapp", "instagram", "facebook")},
    }


@app.get("/config")
async def config():
    """Frontend asks this to show honestly which channels can really send.
    No token value is ever returned."""
    chs = {ch: channel_configured(ch) for ch in ("whatsapp", "instagram", "facebook")}
    return {"configured": any(chs.values()), **chs}


def _check_key(x_send_key: str | None):
    if not SEND_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Sending is not configured on the backend (SEND_API_KEY missing).",
        )
    if x_send_key != SEND_API_KEY:
        raise HTTPException(status_code=401, detail="Wrong send key.")


@app.post("/send/{channel}", response_model=SendRes)
async def send(
    channel: str,
    req: SendReq,
    request: Request,
    x_send_key: str | None = Header(default=None, alias="X-Send-Key"),
):
    channel = channel.lower()
    if channel not in LIMITS:
        raise HTTPException(
            status_code=400, detail="Unknown channel. Use whatsapp, instagram or facebook."
        )
    _check_key(x_send_key)
    ip = request.client.host if request.client else "unknown"
    if not _rate_ok(ip):
        raise HTTPException(
            status_code=429, detail="Too many requests — thoda ruk kar dobara try karo."
        )
    if len(req.text) > LIMITS[channel]:
        raise HTTPException(
            status_code=400,
            detail=f"Message bahut lamba hai ({channel} limit {LIMITS[channel]} characters).",
        )
    if not channel_configured(channel):
        raise HTTPException(
            status_code=503,
            detail=f"{channel} is backend par configured nahi hai — backend/SETUP.md dekho.",
        )
    if not _daily_ok():
        raise HTTPException(status_code=429, detail="Aaj ka send limit khatam ho gaya.")

    to = req.to.strip()
    text = req.text.strip()
    try:
        if channel == "whatsapp":
            mid = await send_whatsapp(to, text, req.template)
        elif channel == "instagram":
            mid = await send_instagram(to, text)
        else:
            mid = await send_facebook(to, text, req.tag)
    except HTTPException:
        await log_to_supabase(channel, to, text, "failed")
        raise
    _sent_today["count"] += 1
    await log_to_supabase(channel, to, text, "sent")
    return SendRes(
        ok=True, channel=channel, status="sent", message_id=mid,
        detail="Meta ne accept kar liya.",
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", "8000")))
