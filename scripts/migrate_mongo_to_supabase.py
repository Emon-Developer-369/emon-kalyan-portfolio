#!/usr/bin/env python3
"""
Safe MongoDB -> Supabase PostgreSQL migration script.

Features:
1. Exports a timestamped JSON backup of MongoDB `contact_messages` and `users`
   (without password hashes in stdout) before touching Supabase.
2. Migrates `contact_messages` into Supabase `public.contact_messages` via REST
   (idempotent upsert on `id`, preserving timestamps and soft-delete state).
3. Ensures the admin user exists in Supabase Auth + `public.profiles`
   (reads ADMIN_EMAIL and ADMIN_PASSWORD from environment; never hardcodes secrets).
4. Verifies record counts between MongoDB and Supabase.

Usage:
  python3 scripts/migrate_mongo_to_supabase.py --backup-only
  SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... ADMIN_EMAIL=... ADMIN_PASSWORD=... \
    python3 scripts/migrate_mongo_to_supabase.py
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

import httpx
from dotenv import load_dotenv
from pymongo import MongoClient

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / "backend" / ".env")


def backup_mongodb(mongo_url: str, db_name: str, backup_dir: Path) -> tuple[list[dict], list[dict], Path]:
    client = MongoClient(mongo_url, serverSelectionTimeoutMS=5000)
    db = client[db_name]

    messages = list(db.contact_messages.find({}, {"_id": 0}))
    users = list(db.users.find({}, {"_id": 0, "password_hash": 0}))

    backup_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup_path = backup_dir / f"mongo_backup_{ts}.json"
    backup_path.write_text(
        json.dumps(
            {
                "exported_at": ts,
                "db_name": db_name,
                "contact_messages_count": len(messages),
                "users_count": len(users),
                "contact_messages": messages,
                "users": users,
            },
            indent=2,
            default=str,
        ),
        encoding="utf-8",
    )
    client.close()
    return messages, users, backup_path


def normalize_uuid(raw_id: str | None) -> str:
    if raw_id:
        try:
            return str(uuid.UUID(str(raw_id)))
        except ValueError:
            pass
    return str(uuid.uuid5(uuid.NAMESPACE_URL, str(raw_id or uuid.uuid4())))


def ensure_supabase_admin(
    client: httpx.Client,
    supabase_url: str,
    service_key: str,
    admin_email: str,
    admin_password: str,
) -> str:
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
    }

    # Look up existing auth user by email
    resp = client.get(
        f"{supabase_url}/auth/v1/admin/users",
        headers=headers,
        params={"page": 1, "per_page": 200},
    )
    resp.raise_for_status()
    users = resp.json().get("users", [])
    existing = next((u for u in users if (u.get("email") or "").lower() == admin_email.lower()), None)

    if existing:
        user_id = existing["id"]
        print(f"[auth] Found existing Supabase Auth user: {admin_email} ({user_id})")
    else:
        if not admin_password:
            raise RuntimeError("ADMIN_PASSWORD is required to create the Supabase admin user.")
        create_resp = client.post(
            f"{supabase_url}/auth/v1/admin/users",
            headers=headers,
            json={
                "email": admin_email,
                "password": admin_password,
                "email_confirm": True,
                "user_metadata": {"display_name": "Emon Kalyan"},
            },
        )
        create_resp.raise_for_status()
        user_id = create_resp.json()["id"]
        print(f"[auth] Created Supabase Auth user: {admin_email} ({user_id})")

    # Upsert admin profile
    prof_resp = client.post(
        f"{supabase_url}/rest/v1/profiles?on_conflict=id",
        headers={**headers, "Prefer": "resolution=merge-duplicates"},
        json={
            "id": user_id,
            "email": admin_email,
            "display_name": "Emon Kalyan",
            "role": "admin",
        },
    )
    prof_resp.raise_for_status()
    print(f"[profiles] Admin profile ensured for {admin_email}")
    return user_id


def migrate_messages(
    client: httpx.Client,
    supabase_url: str,
    service_key: str,
    messages: list[dict],
) -> int:
    if not messages:
        print("[messages] No MongoDB messages to migrate.")
        return 0

    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates",
    }

    rows = []
    for m in messages:
        deleted_at = m.get("deleted_at")
        if m.get("deleted") and not deleted_at:
            deleted_at = datetime.now(timezone.utc).isoformat()
        rows.append(
            {
                "id": normalize_uuid(m.get("id")),
                "name": str(m.get("name", "Visitor"))[:100],
                "email": str(m.get("email", ""))[:254].strip().lower(),
                "subject": str(m.get("subject", ""))[:200],
                "message": str(m.get("message", ""))[:3000],
                "read_status": bool(m.get("read_status", False)),
                "email_notification_status": m.get("email_notification_status", "skipped"),
                "created_at": str(m.get("created_at") or datetime.now(timezone.utc).isoformat()),
                "deleted_at": str(deleted_at) if deleted_at else None,
            }
        )

    resp = client.post(
        f"{supabase_url}/rest/v1/contact_messages?on_conflict=id",
        headers=headers,
        json=rows,
    )
    resp.raise_for_status()
    print(f"[messages] Migrated {len(rows)} message(s) to Supabase.")

    # Verify count in Supabase
    count_resp = client.get(
        f"{supabase_url}/rest/v1/contact_messages?select=id",
        headers={**headers, "Prefer": "count=exact"},
    )
    count_resp.raise_for_status()
    content_range = count_resp.headers.get("content-range", "")
    print(f"[verify] Supabase contact_messages content-range: {content_range}")
    return len(rows)


def main() -> int:
    parser = argparse.ArgumentParser(description="Backup MongoDB and migrate data to Supabase.")
    parser.add_argument("--backup-only", action="store_true", help="Only export MongoDB backup JSON.")
    args = parser.parse_args()

    mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
    db_name = os.environ.get("DB_NAME", "test_database")
    backup_dir = ROOT / "backups"

    messages, users, backup_path = backup_mongodb(mongo_url, db_name, backup_dir)
    print(
        f"[backup] Saved {len(messages)} contact_messages and {len(users)} users "
        f"from MongoDB ({db_name}) -> {backup_path}"
    )

    if args.backup_only:
        return 0

    supabase_url = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    admin_email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "")

    if not supabase_url or not service_key:
        print(
            "ERROR: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set to migrate.",
            file=sys.stderr,
        )
        return 1

    with httpx.Client(timeout=30) as client:
        if admin_email:
            ensure_supabase_admin(client, supabase_url, service_key, admin_email, admin_password)
        migrate_messages(client, supabase_url, service_key, messages)

    print("[done] Migration completed without deleting MongoDB source data.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
