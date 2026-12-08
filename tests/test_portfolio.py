from pathlib import Path
import os
import uuid
import pytest
import requests

from scripts.migrate_mongo_to_supabase import normalize_uuid

ROOT = Path(__file__).resolve().parent.parent
API_BASE = "http://localhost:8001/api"


def test_supabase_migrations_exist_and_have_rls():
    sql = (ROOT / "supabase" / "migrations" / "001_initial_schema.sql").read_text(encoding="utf-8")
    for table in ("profiles", "contact_messages", "notification_logs", "site_settings"):
        assert f"create table if not exists public.{table}" in sql
        assert f"alter table public.{table} enable row level security" in sql
    assert "public.is_admin()" in sql
    assert "alter publication supabase_realtime add table public.contact_messages" in sql

    storage_sql = (ROOT / "supabase" / "migrations" / "002_storage_buckets.sql").read_text(encoding="utf-8")
    assert "portfolio-assets" in storage_sql
    assert "admin-documents" in storage_sql


def test_edge_function_has_validation_and_resend():
    fn = (ROOT / "supabase" / "functions" / "submit-contact" / "index.ts").read_text(encoding="utf-8")
    assert "https://api.resend.com/emails" in fn
    assert "New Portfolio Message —" in fn
    assert "notification_logs" in fn
    assert "sendResendWithRetry" in fn


def test_normalize_uuid():
    valid = str(uuid.uuid4())
    assert normalize_uuid(valid) == valid
    deterministic = normalize_uuid("legacy-mongo-id-123")
    assert uuid.UUID(deterministic)
    assert deterministic == normalize_uuid("legacy-mongo-id-123")


def test_local_api_unauthorized_messages_blocked():
    resp = requests.get(f"{API_BASE}/messages", timeout=5)
    assert resp.status_code == 401


def test_local_api_contact_validation():
    resp = requests.post(
        f"{API_BASE}/contact",
        json={"name": "A", "email": "bad-email", "subject": "", "message": "short"},
        timeout=5,
    )
    assert resp.status_code == 422


def test_local_api_contact_admin_roundtrip():
    s = requests.Session()
    unique_msg = f"Automated test message {uuid.uuid4()}"
    r_post = s.post(
        f"{API_BASE}/contact",
        json={
            "name": "Pytest Runner",
            "email": "pytest@example.com",
            "subject": "Automated Check",
            "message": unique_msg,
        },
        timeout=5,
    )
    assert r_post.status_code == 200
    msg_id = r_post.json()["id"]

    admin_email = os.environ.get("ADMIN_EMAIL", "")
    admin_password = os.environ.get("ADMIN_PASSWORD", "")
    if not admin_email or not admin_password:
        pytest.skip("ADMIN_EMAIL and ADMIN_PASSWORD env vars required for login roundtrip test")

    r_login = s.post(
        f"{API_BASE}/auth/login",
        json={"email": admin_email, "password": admin_password},
        timeout=5,
    )
    assert r_login.status_code == 200

    r_list = s.get(f"{API_BASE}/messages", timeout=5)
    assert r_list.status_code == 200
    assert any(m["id"] == msg_id for m in r_list.json()["messages"])

    r_del = s.delete(f"{API_BASE}/messages/{msg_id}", timeout=5)
    assert r_del.status_code == 200
