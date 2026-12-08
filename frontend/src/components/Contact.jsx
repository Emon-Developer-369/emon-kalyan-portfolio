import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ArrowUpRight, Copy, Github, Linkedin, Loader2, Mail, Send } from "lucide-react";
import { Reveal, SectionHeading } from "./Reveal";
import { SITE } from "../data/config";
import { WhatsAppIcon } from "./icons";
import { isSupabaseConfigured } from "../lib/supabase";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const SUPABASE_URL = (process.env.REACT_APP_SUPABASE_URL || "").trim().replace(/\/+$/, "");
const SUPABASE_ANON_KEY = (process.env.REACT_APP_SUPABASE_ANON_KEY || "").trim();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const copyEmail = (email) => {
    navigator.clipboard?.writeText(email);
    toast.success("Email copied", { description: email });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    if (form.name.trim().length < 2) {
      toast.error("Please add your name (at least 2 characters).");
      return;
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (form.message.trim().length < 10) {
      toast.error("Your message is a little short — tell me a bit more (10+ characters).");
      return;
    }
    setSending(true);
    try {
      if (isSupabaseConfigured) {
        await axios.post(`${SUPABASE_URL}/functions/v1/submit-contact`, form, {
          timeout: 15000,
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            "Content-Type": "application/json",
          },
        });
      } else {
        await axios.post(`${API}/contact`, form, { timeout: 15000 });
      }
      toast.success("Message received — saved for Emon.", {
        description: "He'll get back to you at the email you provided.",
      });
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(detail || "Something went wrong sending your message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="contact" data-testid="contact-section" className="relative bg-panel/40 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="04"
          label="Contact"
          title="Let's Build Something Together."
          sub="Have a project in mind, a question about code, or just want to say hi? Pick any channel — or use the form."
        />

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-5">
          {/* direct channels */}
          <div className="flex flex-col gap-4 lg:col-span-2">
            {SITE.emails.map((email, i) => (
              <Reveal key={email} delay={0.05 * i}>
                <div
                  data-testid={`contact-email-card-${i + 1}`}
                  className="group flex items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-charcoal p-5 transition-all duration-300 hover:border-ember/40"
                >
                  <a href={`mailto:${email}`} className="flex min-w-0 items-center gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ember/30 bg-ember/10 text-ember">
                      <Mail className="h-4.5 w-4.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
                        Email 0{i + 1}
                      </span>
                      <span className="block truncate text-sm text-zinc-200 transition-colors group-hover:text-ember">
                        {email}
                      </span>
                    </span>
                  </a>
                  <button
                    data-testid={`contact-copy-email-${i + 1}`}
                    onClick={() => copyEmail(email)}
                    aria-label={`Copy ${email}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-zinc-500 transition-all hover:border-ember/50 hover:text-ember"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Reveal>
            ))}

            <Reveal delay={0.2}>
              <a
                href={SITE.linkedin}
                data-testid="contact-linkedin-link"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl border border-white/[0.06] bg-charcoal p-5 transition-all duration-300 hover:border-ember/40"
              >
                <span className="flex items-center gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-ember/30 bg-ember/10 text-ember">
                    <Linkedin className="h-4.5 w-4.5" />
                  </span>
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">LinkedIn</span>
                    <span className="block text-sm text-zinc-200 transition-colors group-hover:text-ember">
                      Connect with me
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-zinc-600 transition-all group-hover:text-ember" />
              </a>
            </Reveal>

            <Reveal delay={0.26}>
              <a
                href={SITE.whatsappUrl}
                data-testid="contact-whatsapp-link"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl border border-white/[0.06] bg-charcoal p-5 transition-all duration-300 hover:border-ember/40"
              >
                <span className="flex items-center gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-ember/30 bg-ember/10 text-ember">
                    <WhatsAppIcon className="h-[18px] w-[18px]" />
                  </span>
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">WhatsApp</span>
                    <span className="block text-sm text-zinc-200 transition-colors group-hover:text-ember">
                      {SITE.whatsappDisplay}
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-zinc-600 transition-all group-hover:text-ember" />
              </a>
            </Reveal>

            <Reveal delay={0.32}>
              <a
                href={SITE.github}
                data-testid="contact-github-link"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-2xl border border-white/[0.06] bg-charcoal p-5 transition-all duration-300 hover:border-ember/40"
              >
                <span className="flex items-center gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-ember/30 bg-ember/10 text-ember">
                    <Github className="h-[18px] w-[18px]" />
                  </span>
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">GitHub</span>
                    <span className="block text-sm text-zinc-200 transition-colors group-hover:text-ember">
                      Emon-Developer-369
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-zinc-600 transition-all group-hover:text-ember" />
              </a>
            </Reveal>
          </div>

          {/* form */}
          <Reveal delay={0.1} className="lg:col-span-3">
            <form
              data-testid="contact-form"
              onSubmit={submit}
              noValidate
              className="rounded-2xl border border-white/[0.06] bg-charcoal p-6 sm:p-9"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="cf-name" className="mb-2 block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
                    Name *
                  </label>
                  <input
                    id="cf-name"
                    data-testid="contact-input-name"
                    type="text"
                    value={form.name}
                    onChange={set("name")}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-colors focus:border-ember/60"
                  />
                </div>
                <div>
                  <label htmlFor="cf-email" className="mb-2 block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
                    Email *
                  </label>
                  <input
                    id="cf-email"
                    data-testid="contact-input-email"
                    type="email"
                    value={form.email}
                    onChange={set("email")}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-colors focus:border-ember/60"
                  />
                </div>
              </div>
              <div className="mt-5">
                <label htmlFor="cf-subject" className="mb-2 block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
                  Subject <span className="text-zinc-600">(optional)</span>
                </label>
                <input
                  id="cf-subject"
                  data-testid="contact-input-subject"
                  type="text"
                  value={form.subject}
                  onChange={set("subject")}
                  placeholder="Collab, question, hello…"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-colors focus:border-ember/60"
                />
              </div>
              <div className="mt-5">
                <label htmlFor="cf-message" className="mb-2 block font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
                  Message *
                </label>
                <textarea
                  id="cf-message"
                  data-testid="contact-input-message"
                  rows={5}
                  value={form.message}
                  onChange={set("message")}
                  placeholder="Tell me about your idea…"
                  className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-colors focus:border-ember/60"
                />
              </div>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  data-testid="contact-submit-button"
                  disabled={sending}
                  className="group flex items-center justify-center gap-2 rounded-full bg-ember px-8 py-3.5 text-sm font-semibold text-[#0a0a0a] transition-all duration-300 hover:shadow-[0_0_36px_rgba(255,116,23,0.5)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {sending ? (
                    <>
                      Sending <Loader2 className="h-4 w-4 animate-spin" />
                    </>
                  ) : (
                    <>
                      Get In Touch <Send className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
                <p className="font-mono text-[10px] leading-relaxed tracking-wide text-zinc-600 sm:max-w-[220px] sm:text-right">
                  // lands in a real backend inbox — no fake success screens here
                </p>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
