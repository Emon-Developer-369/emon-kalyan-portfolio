import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ArrowUpRight, Lock } from "lucide-react";
import { NAV_LINKS } from "../data/config";
import { scrollToId } from "../lib/scroll";
import { Monogram } from "./icons";

export default function Navbar() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("home");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(Boolean);
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    sections.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const go = (e, id) => {
    e.preventDefault();
    setOpen(false);
    scrollToId(id);
  };

  return (
    <>
      <header
        data-testid="nav-header"
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-white/[0.06] bg-[#070707]/80 backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 sm:h-20">
          <a
            href="#home"
            data-testid="nav-monogram-logo"
            onClick={(e) => go(e, "home")}
            className="flex items-center gap-3"
            aria-label="Emon Kalyan — home"
          >
            <Monogram size={34} />
            <span className="hidden font-mono text-xs uppercase tracking-[0.25em] text-zinc-400 sm:block">
              Emon Kalyan
            </span>
          </a>

          <div className="hidden items-center gap-6 md:flex lg:gap-8">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                data-testid={`nav-link-${link.id}`}
                onClick={(e) => go(e, link.id)}
                className={`group relative text-sm transition-colors ${
                  active === link.id ? "text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                {link.label}
                <span
                  className={`absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-ember transition-all duration-300 ${
                    active === link.id ? "opacity-100" : "opacity-0 group-hover:opacity-50"
                  }`}
                />
              </a>
            ))}
            <button
              data-testid="nav-admin-login"
              onClick={() => navigate("/admin")}
              aria-label="Admin login"
              title="Admin login"
              className="flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-2 text-xs font-semibold text-zinc-400 transition-all duration-300 hover:border-ember/50 hover:text-ember"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin
            </button>
            <a
              href="#contact"
              data-testid="nav-cta-talk"
              onClick={(e) => go(e, "contact")}
              className="group flex items-center gap-1.5 rounded-full bg-ember px-5 py-2.5 text-sm font-semibold text-[#0a0a0a] transition-all duration-300 hover:shadow-[0_0_28px_rgba(255,116,23,0.45)]"
            >
              Let's Talk
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>

          <button
            data-testid="nav-mobile-menu-toggle"
            onClick={() => setOpen(!open)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-zinc-200 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            data-testid="nav-mobile-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 flex flex-col justify-center bg-[#070707]/95 px-8 backdrop-blur-xl md:hidden"
          >
            <ul className="space-y-2">
              {NAV_LINKS.map((link, i) => (
                <motion.li
                  key={link.id}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.06 * i, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <a
                    href={`#${link.id}`}
                    onClick={(e) => go(e, link.id)}
                    className="flex items-baseline gap-4 border-b border-white/[0.06] py-4"
                  >
                    <span className="font-mono text-xs text-ember">0{i}</span>
                    <span className="font-display text-3xl font-semibold text-white">
                      {link.label}
                    </span>
                  </a>
                </motion.li>
              ))}
            </ul>
            <motion.a
              href="#contact"
              onClick={(e) => go(e, "contact")}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.36 }}
              className="mt-10 flex items-center justify-center gap-2 rounded-full bg-ember py-4 text-base font-semibold text-[#0a0a0a]"
            >
              Let's Talk <ArrowUpRight className="h-5 w-5" />
            </motion.a>
            <motion.button
              data-testid="nav-admin-login-mobile"
              onClick={() => {
                setOpen(false);
                navigate("/admin");
              }}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.44 }}
              className="mt-4 flex items-center justify-center gap-2 rounded-full border border-white/10 py-4 text-base font-semibold text-zinc-300"
            >
              <Lock className="h-4 w-4" /> Admin Login
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
