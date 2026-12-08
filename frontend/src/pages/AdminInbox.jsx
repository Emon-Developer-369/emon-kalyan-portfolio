import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCheck,
  Inbox,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MailOpen,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Monogram } from "../components/icons";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function formatDetail(err) {
  const d = err?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x?.msg || "").filter(Boolean).join(", ");
  return err?.message || "Something went wrong. Please try again.";
}

function fmt(ts) {
  try {
    return new Date(ts).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return ts;
  }
}

function EmailBadge({ status }) {
  if (!status) return null;
  const styles = {
    sent: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
    failed: "border-red-500/30 bg-red-500/10 text-red-400",
    skipped: "border-zinc-700 bg-zinc-800/60 text-zinc-400",
    pending: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  };
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
        styles[status] || styles.pending
      }`}
    >
      Email: {status}
    </span>
  );
}

export default function AdminInbox() {
  const [user, setUser] = useState(null); // null = checking session, false = signed out
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creds, setCreds] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [confirmIdx, setConfirmIdx] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // all | unread | read
  const [realtimeStatus, setRealtimeStatus] = useState("connecting");

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from("contact_messages")
          .select("*")
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(200);
        if (error) throw error;
        setMessages(data || []);
      } else {
        const { data } = await axios.get(`${API}/messages`, { withCredentials: true });
        setMessages(data.messages || []);
      }
      setConfirmIdx(null);
    } catch (err) {
      if (err?.response?.status === 401) setUser(false);
      else toast.error(formatDetail(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const verifySupabaseAdmin = useCallback(async (sessionUser) => {
    if (!sessionUser || !supabase) return null;
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("email, display_name, role")
      .eq("id", sessionUser.id)
      .single();

    if (error || !profile || profile.role !== "admin") {
      await supabase.auth.signOut();
      return null;
    }
    return {
      id: sessionUser.id,
      email: profile.email || sessionUser.email,
      name: profile.display_name || "Admin",
      role: profile.role,
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (isSupabaseConfigured && supabase) {
      (async () => {
        try {
          const { data } = await supabase.auth.getSession();
          const adminUser = await verifySupabaseAdmin(data?.session?.user);
          if (!active) return;
          if (adminUser) {
            setUser(adminUser);
            await loadMessages();
          } else {
            setUser(false);
          }
        } catch {
          if (active) setUser(false);
        }
      })();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!active) return;
        if (event === "SIGNED_OUT" || !session?.user) {
          setUser(false);
          setMessages([]);
          return;
        }
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          const adminUser = await verifySupabaseAdmin(session.user);
          if (active) {
            if (adminUser) {
              setUser(adminUser);
              loadMessages();
            } else {
              setUser(false);
            }
          }
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    // Fallback: FastAPI backend session
    (async () => {
      try {
        const { data } = await axios.get(`${API}/auth/me`, { withCredentials: true });
        if (!active) return;
        setUser(data);
        await loadMessages();
      } catch {
        if (active) setUser(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [loadMessages, verifySupabaseAdmin]);

  // Real-time PostgreSQL subscription for cross-browser synchronization
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user) return;

    const channel = supabase
      .channel("admin-contact-messages")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "contact_messages" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new;
            if (row && !row.deleted_at) {
              setMessages((prev) => {
                if (prev.some((m) => m.id === row.id)) return prev;
                return [row, ...prev];
              });
              toast.info(`New message from ${row.name}`, {
                description: row.subject || row.email,
              });
            }
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new;
            if (!row) return;
            setMessages((prev) => {
              if (row.deleted_at) {
                return prev.filter((m) => m.id !== row.id);
              }
              const exists = prev.some((m) => m.id === row.id);
              if (!exists) return [row, ...prev];
              return prev.map((m) => (m.id === row.id ? row : m));
            });
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old;
            if (oldRow?.id) {
              setMessages((prev) => prev.filter((m) => m.id !== oldRow.id));
            }
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setRealtimeStatus("live");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setRealtimeStatus("reconnecting");
        else setRealtimeStatus("connecting");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const login = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: creds.email.trim(),
          password: creds.password,
        });
        if (error) throw error;
        const adminUser = await verifySupabaseAdmin(data.user);
        if (!adminUser) {
          throw new Error("Admin access only.");
        }
        setUser(adminUser);
        await loadMessages();
        toast.success(`Welcome back, ${adminUser.name}`);
      } else {
        const { data } = await axios.post(`${API}/auth/login`, creds, { withCredentials: true });
        setUser(data.user);
        await loadMessages();
        toast.success(`Welcome back, ${data.user.name}`);
      }
    } catch (err) {
      toast.error(formatDetail(err));
    } finally {
      setBusy(false);
    }
  };

  const requestPasswordReset = async () => {
    if (!isSupabaseConfigured || !supabase) {
      toast.error("Password reset requires Supabase Auth.");
      return;
    }
    const email = creds.email.trim();
    if (!email) {
      toast.error("Enter your admin email first.");
      return;
    }
    setResetBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin`,
      });
      if (error) throw error;
      toast.success("Password reset link sent", { description: `Check ${email}` });
    } catch (err) {
      toast.error(formatDetail(err));
    } finally {
      setResetBusy(false);
    }
  };

  const logout = async () => {
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut();
      } else {
        await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
      }
    } finally {
      setUser(false);
      setMessages([]);
    }
  };

  const toggleReadStatus = async (msg) => {
    const nextRead = !msg.read_status;
    if (isSupabaseConfigured && supabase) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, read_status: nextRead } : m)));
      const { error } = await supabase
        .from("contact_messages")
        .update({ read_status: nextRead })
        .eq("id", msg.id);
      if (error) {
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, read_status: msg.read_status } : m)));
        toast.error(formatDetail(error));
      }
    } else {
      toast.info("Read status sync requires Supabase.");
    }
  };

  const deleteMessage = async (id, idx) => {
    if (confirmIdx !== idx) {
      setConfirmIdx(idx);
      return;
    }
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from("contact_messages")
          .update({ deleted_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
      } else {
        await axios.delete(`${API}/messages/${id}`, { withCredentials: true });
      }
      setMessages((prev) => prev.filter((m) => m.id !== id));
      setConfirmIdx(null);
      toast.success("Message deleted");
    } catch (err) {
      toast.error(formatDetail(err));
    }
  };

  const stats = useMemo(() => {
    const total = messages.length;
    const unread = messages.filter((m) => !m.read_status).length;
    const read = total - unread;
    return { total, unread, read };
  }, [messages]);

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter === "unread" && m.read_status) return false;
      if (filter === "read" && !m.read_status) return false;
      if (!q) return true;
      return (
        (m.name || "").toLowerCase().includes(q) ||
        (m.email || "").toLowerCase().includes(q) ||
        (m.subject || "").toLowerCase().includes(q) ||
        (m.message || "").toLowerCase().includes(q)
      );
    });
  }, [messages, search, filter]);

  if (user === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-zinc-500">
        <Loader2 className="h-6 w-6 animate-spin text-ember" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <form
          data-testid="admin-login-form"
          onSubmit={login}
          className="w-full max-w-sm rounded-2xl border border-white/[0.08] bg-charcoal p-8"
        >
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <Monogram size={44} />
            <h1 className="font-display text-2xl font-semibold text-white">Admin Inbox</h1>
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
              Midnight Ember — private area
            </p>
          </div>
          <label htmlFor="admin-email" className="mb-2 block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
            Email
          </label>
          <input
            id="admin-email"
            data-testid="admin-input-email"
            type="email"
            value={creds.email}
            onChange={(e) => setCreds({ ...creds, email: e.target.value })}
            className="mb-4 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-100 outline-none transition-colors focus:border-ember/60"
            placeholder="admin email"
          />
          <label htmlFor="admin-password" className="mb-2 block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
            Password
          </label>
          <input
            id="admin-password"
            data-testid="admin-input-password"
            type="password"
            value={creds.password}
            onChange={(e) => setCreds({ ...creds, password: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-100 outline-none transition-colors focus:border-ember/60"
            placeholder="admin password"
          />
          <button
            type="submit"
            data-testid="admin-login-submit"
            disabled={busy}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-ember py-3.5 text-sm font-semibold text-[#0a0a0a] transition-all duration-300 hover:shadow-[0_0_30px_rgba(255,116,23,0.45)] disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            Sign In
          </button>
          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={requestPasswordReset}
              disabled={resetBusy}
              className="mt-4 w-full text-center font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 transition-colors hover:text-ember"
            >
              {resetBusy ? "Sending reset link..." : "Forgot password?"}
            </button>
          )}
          <a
            href="/"
            data-testid="admin-back-to-site"
            className="mt-6 flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 transition-colors hover:text-ember"
          >
            <ArrowLeft className="h-3 w-3" /> Back to portfolio
          </a>
        </form>
      </div>
    );
  }

  return (
    <div data-testid="admin-inbox" className="min-h-screen bg-canvas px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] pb-6">
          <div className="flex items-center gap-3">
            <Monogram size={40} />
            <div>
              <h1 className="flex items-center gap-2 font-display text-2xl font-semibold text-white">
                Inbox
                <Inbox className="h-5 w-5 text-ember" />
                {stats.unread > 0 && (
                  <span
                    data-testid="admin-unread-badge"
                    className="inline-flex items-center gap-1.5 rounded-full border border-ember/40 bg-ember/15 px-2.5 py-0.5 font-mono text-[11px] text-ember"
                  >
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ember" />
                    {stats.unread} unread
                  </span>
                )}
              </h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
                {stats.total} total · {stats.read} read
                {isSupabaseConfigured ? ` · Realtime: ${realtimeStatus}` : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              data-testid="admin-refresh-button"
              onClick={loadMessages}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition-colors hover:border-ember/50 hover:text-ember"
              aria-label="Refresh messages"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              data-testid="admin-logout-button"
              onClick={logout}
              className="flex items-center gap-2 rounded-full border border-white/10 px-5 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:border-ember/50 hover:text-ember"
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </div>
        </header>

        {/* Search & Filter bar */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              data-testid="admin-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, subject, or message..."
              className="w-full rounded-xl border border-white/10 bg-charcoal py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-colors focus:border-ember/50"
            />
          </div>
          <div className="flex items-center gap-2">
            {["all", "unread", "read"].map((f) => (
              <button
                key={f}
                data-testid={`admin-filter-${f}`}
                onClick={() => setFilter(f)}
                className={`rounded-full border px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                  filter === f
                    ? "border-ember bg-ember/15 text-ember"
                    : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {loading && messages.length === 0 ? (
          <div className="flex justify-center py-24 text-zinc-500">
            <Loader2 className="h-6 w-6 animate-spin text-ember" />
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="py-24 text-center">
            <Mail className="mx-auto mb-4 h-10 w-10 text-zinc-700" />
            <p className="font-display text-xl text-zinc-400">
              {messages.length === 0 ? "No messages yet" : "No matching messages"}
            </p>
            <p className="mt-2 text-sm text-zinc-600">
              {messages.length === 0
                ? "When someone writes through the contact form, their message lands here — and a notification arrives in your email."
                : "Try clearing your search or switching filters."}
            </p>
          </div>
        ) : (
          <ul className="mt-6 space-y-4">
            {filteredMessages.map((msg, i) => (
              <li key={msg.id || i}>
                <div
                  data-testid={`admin-message-card-${i + 1}`}
                  className={`rounded-2xl border bg-charcoal p-6 transition-colors duration-300 hover:border-ember/30 ${
                    msg.read_status ? "border-white/[0.06]" : "border-ember/40"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        {!msg.read_status && (
                          <span className="h-2 w-2 rounded-full bg-ember" aria-label="Unread" />
                        )}
                        <p className="font-display text-lg font-semibold text-white">{msg.name}</p>
                        <EmailBadge status={msg.email_notification_status} />
                      </div>
                      <a href={`mailto:${msg.email}`} className="text-sm text-ember hover:underline">
                        {msg.email}
                      </a>
                    </div>
                    <span className="font-mono text-[10px] tracking-wide text-zinc-500">{fmt(msg.created_at)}</span>
                  </div>
                  {msg.subject && (
                    <p className="mt-3 font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
                      {msg.subject}
                    </p>
                  )}
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">{msg.message}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <a
                      href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(msg.email)}${msg.subject ? `&su=Re: ${encodeURIComponent(msg.subject)}` : ""}`}
                      data-testid={`admin-reply-button-${i + 1}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-ember px-4 py-1.5 text-xs font-semibold text-[#0a0a0a] transition-shadow duration-300 hover:shadow-[0_0_20px_rgba(255,116,23,0.4)]"
                    >
                      <Mail className="h-3.5 w-3.5" /> Reply by Email
                    </a>
                    <a
                      href={`mailto:${msg.email}${msg.subject ? `?subject=Re: ${encodeURIComponent(msg.subject)}` : ""}`}
                      data-testid={`admin-reply-mailto-${i + 1}`}
                      title="Open in your default mail app"
                      className="inline-flex items-center rounded-full border border-white/10 px-4 py-1.5 text-xs font-semibold text-zinc-400 transition-colors hover:border-ember/50 hover:text-ember"
                    >
                      Mail app
                    </a>
                    {isSupabaseConfigured && (
                      <button
                        data-testid={`admin-toggle-read-${i + 1}`}
                        onClick={() => toggleReadStatus(msg)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-ember/50 hover:text-ember"
                      >
                        {msg.read_status ? (
                          <>
                            <MailOpen className="h-3.5 w-3.5" /> Mark unread
                          </>
                        ) : (
                          <>
                            <CheckCheck className="h-3.5 w-3.5" /> Mark read
                          </>
                        )}
                      </button>
                    )}
                    <button
                      data-testid={`admin-delete-button-${i + 1}`}
                      onClick={() => deleteMessage(msg.id, i)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                        confirmIdx === i
                          ? "border-red-500/60 bg-red-500/10 text-red-400"
                          : "border-white/10 text-zinc-500 hover:border-red-500/50 hover:text-red-400"
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {confirmIdx === i ? "Click again to delete" : "Delete"}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-10 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-600">
          {isSupabaseConfigured
            ? "Synced in real time with Supabase PostgreSQL"
            : "Messages auto-archive 30 days after arrival"}
        </p>
      </div>
    </div>
  );
}
