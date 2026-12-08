from __future__ import annotations

import asyncio
import os
import re
import uuid
import logging
from pathlib import Path
from typing import Optional
from contextlib import suppress
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI, APIRouter, HTTPException, Query, Request, Response
import bcrypt
import jwt
import httpx
import ipaddress
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlparse, quote
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel
from pydantic import BaseModel, Field, ConfigDict

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

INDEXES: dict[str, list[IndexModel]] = {
    "contact_messages": [
        IndexModel([("created_at", DESCENDING)], name="created_at_desc"),
        IndexModel([("email", ASCENDING), ("created_at", DESCENDING)], name="email_created_desc"),
    ],
    "users": [
        IndexModel([("email", ASCENDING)], name="email", unique=True),
    ],
    "login_attempts": [
        IndexModel([("identifier", ASCENDING)], name="identifier"),
    ],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app = FastAPI()
api_router = APIRouter(prefix="/api")


class ContactMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    subject: str = ""
    message: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

JWT_ALGORITHM = "HS256"


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=60),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, access_token: str) -> None:
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=os.environ.get("COOKIE_SECURE", "false").lower() == "true",
        samesite="lax",
        max_age=3600,
        path="/",
    )


class AdminLogin(BaseModel):
    email: str
    password: str


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"email": payload.get("email")})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return {"email": user["email"], "name": user.get("name", "Admin"), "role": user.get("role", "admin")}


@api_router.post("/auth/login")
async def admin_login(payload: AdminLogin, response: Response):
    email = payload.email.strip().lower()
    identifier = f"admin:{email}"
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("attempts", 0) >= 5:
        locked_until = attempt.get("locked_until")
        if locked_until and datetime.fromisoformat(locked_until) > datetime.now(timezone.utc):
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in 15 minutes.")

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        new_attempts = (attempt.get("attempts", 0) + 1) if attempt else 1
        update = {"attempts": new_attempts}
        if new_attempts >= 5:
            update["locked_until"] = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
        await db.login_attempts.update_one({"identifier": identifier}, {"$set": update}, upsert=True)
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    await db.login_attempts.delete_one({"identifier": identifier})
    token = create_access_token(str(user.get("_id", email)), email)
    set_auth_cookies(response, token)
    return {
        "user": {"email": email, "name": user.get("name", "Admin"), "role": user.get("role", "admin")},
        "access_token": token,
    }


@api_router.get("/auth/me")
async def auth_me(request: Request):
    return await get_current_user(request)


@api_router.post("/auth/logout")
async def admin_logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api_router.get("/messages")
async def list_messages(request: Request, limit: int = Query(100, ge=1, le=200)):
    user = await get_current_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access only")
    cutoff = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    messages = await db.contact_messages.find(
        {"deleted": {"$ne": True}, "created_at": {"$gte": cutoff}},
        {"_id": 0},
    ).sort("created_at", -1).limit(limit).to_list(limit)
    return {"count": len(messages), "messages": messages}


@api_router.delete("/messages/{message_id}")
async def delete_message(message_id: str, request: Request):
    user = await get_current_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access only")
    result = await db.contact_messages.update_one(
        {"id": message_id},
        {"$set": {"deleted": True, "deleted_at": datetime.now(timezone.utc).isoformat()}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Message not found")
    return {"ok": True}


async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@example.com").strip().lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    try:
        existing = await db.users.find_one({"email": admin_email})
        if existing is None:
            await db.users.insert_one({
                "email": admin_email,
                "password_hash": hash_password(admin_password),
                "name": "Emon Kalyan",
                "role": "admin",
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
            logger.info("Admin user seeded for %s", admin_email)
    except Exception as exc:
        logger.error("seed_admin: %s", exc)


# ---- Email notifications (Emergent managed Resend) ----
EMAIL_BASE_URL = "https://integrations.emergentagent.com"
EMAIL_KEY = os.environ.get("EMERGENT_EMAIL_KEY", "").strip()
EMAIL_FROM_NAME = os.environ.get("EMAIL_FROM_NAME", "Midnight Ember").strip() or "Midnight Ember"
EMAIL_REPLY_TO = os.environ.get("EMAIL_REPLY_TO")

_SHORTENERS = ("bit.ly", "tinyurl.com", "t.co", "is.gd", "cutt.ly", "goo.gl", "rebrand.ly")
_CRED_ASK = ("reply with your password", "reply with the code", "send your password", "cvv",
             "send us your password", "enter your password below", "confirm your card number",
             "your full card number", "seed phrase", "recovery phrase", "verify your card",
             "social security number", "confirm your bank details")
_HOSTISH = re.compile(r"\b(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})", re.I)


def _host_ok(host: str) -> bool:
    if not host or "xn--" in host:
        return False
    try:
        ipaddress.ip_address(host)
        return False
    except ValueError:
        pass
    return not any(host == s or host.endswith("." + s) for s in _SHORTENERS)


def _same_site(shown: str, real: str) -> bool:
    return shown == real or real.endswith("." + shown) or shown.endswith("." + real)


class _EmailScan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags, self.urls, self.anchors = set(), [], []
        self._href, self._text = None, []

    def handle_starttag(self, tag, attrs):
        self.tags.add(tag.lower())
        self.urls += [v for k, v in attrs if k.lower() in ("href", "src") and v]
        if tag.lower() == "a":
            self._href = dict((k.lower(), v) for k, v in attrs).get("href")
            self._text = []

    def handle_data(self, data):
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._href is not None:
            self.anchors.append((self._href, "".join(self._text)))
            self._href, self._text = None, []


def _assert_safe_email(subject: str, html: str) -> None:
    scan = _EmailScan()
    scan.feed(html)
    if scan.tags & {"form", "input", "textarea", "select"}:
        raise ValueError("No forms or input fields in email (G2)")
    body = f"{subject}\n{html}".lower()
    for p in _CRED_ASK:
        if p in body:
            raise ValueError(f"Email asks the recipient for credentials: {p!r} (G2)")
    for url in scan.urls:
        low = url.strip().lower()
        if low.startswith(("mailto:", "tel:", "cid:", "#")):
            continue
        if not low.startswith("https://"):
            raise ValueError(f"Email links/assets must be absolute https: {url!r} (G3)")
        host = urlparse(low).hostname or ""
        if not _host_ok(host) or urlparse(low).username is not None:
            raise ValueError(f"Shortened, numeric-host or credential-bearing URL: {url!r} (G3)")
    for href, text in scan.anchors:
        real = urlparse(href.strip().lower()).hostname or ""
        if not real:
            continue
        for m in _HOSTISH.finditer(text):
            if not _same_site(m.group(1).lower(), real):
                raise ValueError(f"Anchor text {m.group(1)!r} ≠ real link host {real!r} (G3)")


async def send_email(*, to: str, subject: str, html: str, reply_to: str | None = None) -> str | None:
    _assert_safe_email(subject, html)
    payload = {"to": [to], "subject": subject, "html": html, "from_name": EMAIL_FROM_NAME}
    if reply_to or EMAIL_REPLY_TO:
        payload["contact_email"] = reply_to or EMAIL_REPLY_TO
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{EMAIL_BASE_URL}/api/v1/email/send",
            headers={"X-Email-Key": EMAIL_KEY},
            json=payload,
        )
    resp.raise_for_status()
    return resp.json().get("id")


async def notify_new_message(msg: dict) -> None:
    if not EMAIL_KEY:
        logger.info("EMERGENT_EMAIL_KEY not set — skipping email notification")
        return
    admin_email = os.environ.get("ADMIN_EMAIL", "").strip()
    if not admin_email:
        logger.info("ADMIN_EMAIL not set — skipping email notification")
        return
    name = escape((msg.get("name") or "Someone")[:60])
    visitor_email = escape((msg.get("email") or "")[:80])
    subject_line = escape((msg.get("subject") or "No subject")[:80])
    body_lines = escape((msg.get("message") or "")[:2000]).replace("\n", "<br />")
    subject = f"New portfolio message from {name}"
    html = (
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px">'
        "<tr><td align='center'>"
        "<table role='presentation' width='100%' style='max-width:560px;background:#ffffff;border-radius:12px;border:1px solid #e4e4e7'>"
        "<tr><td style='padding:24px 28px;border-bottom:1px solid #e4e4e7'>"
        "<p style='margin:0;font-family:Arial,sans-serif;font-size:12px;letter-spacing:2px;color:#FF7417'>MIDNIGHT EMBER — NEW MESSAGE</p>"
        f"<p style='margin:8px 0 0;font-family:Arial,sans-serif;font-size:20px;font-weight:bold;color:#111111'>{name} sent you a message</p>"
        "</td></tr>"
        "<tr><td style='padding:24px 28px;font-family:Arial,sans-serif;font-size:14px;color:#3f3f46;line-height:1.6'>"
        f"<p style='margin:0 0 12px'><strong>Email:</strong> {visitor_email}</p>"
        f"<p style='margin:0 0 12px'><strong>Subject:</strong> {subject_line}</p>"
        "<p style='margin:0 0 12px;font-size:12px;letter-spacing:1px;color:#a1a1aa'>MESSAGE</p>"
        f"<p style='margin:0;background:#fafafa;border:1px solid #e4e4e7;border-radius:8px;padding:16px'>{body_lines}</p>"
        "<p style='margin:24px 0 0'>"
        f"<a href='mailto:{visitor_email}?subject={quote('Re: ' + (msg.get('subject') or 'Your message'))}' style='display:inline-block;background:#FF7417;color:#111111;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;padding:12px 28px;border-radius:24px;text-decoration:none'>Reply to {name} by email</a>"
        "</p>"
        f"<p style='margin:12px 0 0;font-size:13px;color:#71717a'>The button above opens your mail app addressed to {visitor_email}. You can also read and reply from your admin inbox (add <strong>/admin</strong> to your site address).</p>"
        "</td></tr>"
        "<tr><td style='padding:16px 28px;border-top:1px solid #e4e4e7'>"
        "<p style='margin:0;font-family:Arial,sans-serif;font-size:11px;color:#a1a1aa'>Sent by Midnight Ember — the notification service for your portfolio. We never ask for your password or card details by email. Messages auto-archive after 30 days.</p>"
        "</td></tr>"
        "</table>"
        "</td></tr>"
        "</table>"
    )
    try:
        await send_email(to=admin_email, subject=subject, html=html, reply_to=EMAIL_REPLY_TO)
    except Exception as exc:
        logger.error("notify_new_message failed: %s", exc)


@api_router.get("/")
async def root():
    return {"message": "Midnight Ember API is running"}


@api_router.get("/health")
async def health():
    return {"status": "ok"}


@api_router.post("/contact", response_model=ContactMessage)
async def create_contact_message(payload: ContactMessage):
    name = payload.name.strip()
    email = payload.email.strip().lower()
    subject = (payload.subject or "").strip()
    message = payload.message.strip()

    if not (2 <= len(name) <= 100):
        raise HTTPException(status_code=422, detail="Name must be between 2 and 100 characters.")
    if not EMAIL_RE.match(email) or len(email) > 254:
        raise HTTPException(status_code=422, detail="Please provide a valid email address.")
    if len(subject) > 200:
        raise HTTPException(status_code=422, detail="Subject is too long (max 200 characters).")
    if not (10 <= len(message) <= 3000):
        raise HTTPException(status_code=422, detail="Message must be between 10 and 3000 characters.")

    window_start = (datetime.now(timezone.utc) - timedelta(seconds=90)).isoformat()
    duplicate = await db.contact_messages.find_one(
        {"email": email, "message": message, "created_at": {"$gte": window_start}},
        {"_id": 0},
    )
    if duplicate:
        raise HTTPException(status_code=429, detail="This exact message was just received. Please wait a moment.")

    obj = ContactMessage(name=name, email=email, subject=subject, message=message)
    doc = obj.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.contact_messages.insert_one(doc)
    asyncio.create_task(notify_new_message(doc))
    return obj


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def start_index_build():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    app.state.seed_task = asyncio.create_task(seed_admin())


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    app.state.seed_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    with suppress(asyncio.CancelledError):
        await app.state.seed_task
    client.close()
