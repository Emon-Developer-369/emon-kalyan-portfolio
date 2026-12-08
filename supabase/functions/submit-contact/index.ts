// Supabase Edge Function: submit-contact
// Validates visitor contact submissions, enforces rate/duplicate limits,
// persists to `contact_messages`, triggers Resend email notifications with retries,
// and records delivery outcomes in `notification_logs`.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = (Deno.env.get("ALLOWED_ORIGINS") ?? "*")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const allowOrigin =
    allowed.includes("*") || !origin
      ? "*"
      : allowed.includes(origin)
        ? origin
        : allowed[0] ?? "*";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function jsonResponse(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

async function sendResendWithRetry(
  apiKey: string,
  payload: Record<string, unknown>,
  maxAttempts = 3
): Promise<{ ok: boolean; id?: string; error?: string }> {
  let lastError = "Unknown email provider error";

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.id) {
        return { ok: true, id: String(data.id) };
      }

      lastError = data?.message || data?.error || `HTTP ${resp.status}`;
      // Retry only on transient rate-limit or 5xx responses
      if (resp.status !== 429 && resp.status < 500) {
        return { ok: false, error: lastError };
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }

    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }

  return { ok: false, error: lastError };
}

Deno.serve(async (req: Request) => {
  const headers = corsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }
  if (req.method !== "POST") {
    return jsonResponse({ detail: "Method not allowed" }, 405, headers);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ detail: "Invalid JSON payload" }, 400, headers);
  }

  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const subject = String(body?.subject ?? "").trim();
  const message = String(body?.message ?? "").trim();

  if (name.length < 2 || name.length > 100) {
    return jsonResponse({ detail: "Name must be between 2 and 100 characters." }, 422, headers);
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return jsonResponse({ detail: "Please provide a valid email address." }, 422, headers);
  }
  if (subject.length > 200) {
    return jsonResponse({ detail: "Subject is too long (max 200 characters)." }, 422, headers);
  }
  if (message.length < 10 || message.length > 3000) {
    return jsonResponse({ detail: "Message must be between 10 and 3000 characters." }, 422, headers);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse({ detail: "Server database configuration missing." }, 500, headers);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // 1. Prevent accidental duplicate submissions within 90 seconds
  const dupCutoff = new Date(Date.now() - 90_000).toISOString();
  const { data: dupRows } = await supabase
    .from("contact_messages")
    .select("id")
    .eq("email", email)
    .eq("message", message)
    .gte("created_at", dupCutoff)
    .limit(1);

  if (dupRows && dupRows.length > 0) {
    return jsonResponse(
      { detail: "This exact message was just received. Please wait a moment." },
      429,
      headers
    );
  }

  // 2. Basic rate limit: max 5 messages per email in 15 minutes
  const rateCutoff = new Date(Date.now() - 15 * 60_000).toISOString();
  const { count: recentCount } = await supabase
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("email", email)
    .gte("created_at", rateCutoff);

  if ((recentCount ?? 0) >= 5) {
    return jsonResponse(
      { detail: "Too many messages sent recently. Please try again in a few minutes." },
      429,
      headers
    );
  }

  // 3. Persist message in PostgreSQL first (never lose a message even if email fails)
  const { data: inserted, error: insertError } = await supabase
    .from("contact_messages")
    .insert({
      name,
      email,
      subject,
      message,
      read_status: false,
      email_notification_status: "pending",
    })
    .select("id, name, email, subject, message, created_at")
    .single();

  if (insertError || !inserted) {
    return jsonResponse(
      { detail: "Could not save your message. Please try again." },
      500,
      headers
    );
  }

  // 4. Send admin email notification via Resend
  const resendApiKey = (Deno.env.get("RESEND_API_KEY") ?? "").trim();
  const fromAddress = (Deno.env.get("RESEND_FROM_EMAIL") ?? "Midnight Ember <onboarding@resend.dev>").trim();
  const adminNotifyEmail = (Deno.env.get("ADMIN_NOTIFY_EMAIL") ?? "").trim();
  const siteUrl = (Deno.env.get("SITE_URL") ?? "http://localhost:3000").replace(/\/+$/, "");

  let finalEmailStatus: "sent" | "failed" | "skipped" = "skipped";

  if (!resendApiKey || !adminNotifyEmail) {
    await supabase.from("notification_logs").insert({
      message_id: inserted.id,
      recipient_email: adminNotifyEmail || "unconfigured",
      notification_type: "admin_notification",
      status: "skipped",
      error_message: "RESEND_API_KEY or ADMIN_NOTIFY_EMAIL not configured",
    });
  } else {
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeSubject = escapeHtml(subject || "No subject");
    const safeBody = escapeHtml(message).replaceAll("\n", "<br />");
    const timestamp = new Date(inserted.created_at).toUTCString();
    const adminUrl = `${siteUrl}/admin`;

    const html = `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px">
        <tr><td align="center">
          <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:12px;border:1px solid #e4e4e7">
            <tr><td style="padding:24px 28px;border-bottom:1px solid #e4e4e7">
              <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;letter-spacing:2px;color:#FF7417">MIDNIGHT EMBER — NEW MESSAGE</p>
              <p style="margin:8px 0 0;font-family:Arial,sans-serif;font-size:20px;font-weight:bold;color:#111111">${safeName} sent you a message</p>
            </td></tr>
            <tr><td style="padding:24px 28px;font-family:Arial,sans-serif;font-size:14px;color:#3f3f46;line-height:1.6">
              <p style="margin:0 0 8px"><strong>Name:</strong> ${safeName}</p>
              <p style="margin:0 0 8px"><strong>Email:</strong> ${safeEmail}</p>
              <p style="margin:0 0 8px"><strong>Subject:</strong> ${safeSubject}</p>
              <p style="margin:0 0 16px"><strong>Received:</strong> ${escapeHtml(timestamp)}</p>
              <p style="margin:0 0 8px;font-size:12px;letter-spacing:1px;color:#a1a1aa">MESSAGE</p>
              <p style="margin:0;background:#fafafa;border:1px solid #e4e4e7;border-radius:8px;padding:16px">${safeBody}</p>
              <p style="margin:24px 0 0">
                <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#FF7417;color:#111111;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;padding:12px 28px;border-radius:24px;text-decoration:none">Open Admin Dashboard</a>
              </p>
            </td></tr>
          </table>
        </td></tr>
      </table>
    `;

    const result = await sendResendWithRetry(resendApiKey, {
      from: fromAddress,
      to: [adminNotifyEmail],
      reply_to: email,
      subject: `New Portfolio Message — ${name}`,
      html,
    });

    finalEmailStatus = result.ok ? "sent" : "failed";

    await supabase.from("notification_logs").insert({
      message_id: inserted.id,
      recipient_email: adminNotifyEmail,
      notification_type: "admin_notification",
      provider_message_id: result.id ?? null,
      status: finalEmailStatus,
      error_message: result.error ?? null,
    });

    // Optional visitor acknowledgement (only if explicitly enabled)
    if ((Deno.env.get("SEND_VISITOR_ACK") ?? "false").toLowerCase() === "true") {
      const ackResult = await sendResendWithRetry(resendApiKey, {
        from: fromAddress,
        to: [email],
        subject: "Thanks for reaching out — Emon Kalyan",
        html: `<p>Hi ${safeName},</p><p>Thanks for your message! I've received it and will get back to you soon.</p><p>— Emon Kalyan</p>`,
      }, 2);

      await supabase.from("notification_logs").insert({
        message_id: inserted.id,
        recipient_email: email,
        notification_type: "visitor_ack",
        provider_message_id: ackResult.id ?? null,
        status: ackResult.ok ? "sent" : "failed",
        error_message: ackResult.error ?? null,
      });
    }
  }

  await supabase
    .from("contact_messages")
    .update({ email_notification_status: finalEmailStatus })
    .eq("id", inserted.id);

  return jsonResponse(
    {
      id: inserted.id,
      created_at: inserted.created_at,
      email_notification_status: finalEmailStatus,
    },
    200,
    headers
  );
});
