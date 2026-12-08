import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, Github, Linkedin } from "lucide-react";
import { Reveal } from "./Reveal";
import { SITE } from "../data/config";
import { WhatsAppIcon } from "./icons";
import { scrollToTop } from "../lib/scroll";

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.button
      data-testid="footer-back-to-top-button"
      onClick={scrollToTop}
      initial={false}
      animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 12, pointerEvents: visible ? "auto" : "none" }}
      transition={{ duration: 0.3 }}
      aria-label="Back to top"
      className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-charcoal/90 text-zinc-300 shadow-[0_8px_30px_rgba(0,0,0,0.5)] backdrop-blur-md transition-colors duration-300 hover:border-ember/60 hover:text-ember"
    >
      <ArrowUp className="h-5 w-5" />
    </motion.button>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      data-testid="footer-container"
      className="relative border-t border-ember/20 bg-panel/60 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p
            data-testid="footer-motto"
            className="font-display text-3xl font-semibold tracking-tight sm:text-5xl"
          >
            <span className="text-white">Code</span>
            <span className="mx-4 text-ember sm:mx-6">•</span>
            <span className="text-white">Create</span>
            <span className="mx-4 text-ember sm:mx-6">•</span>
            <span className="text-ember">Innovate</span>
          </p>
        </Reveal>

        <div className="mt-12 flex flex-col gap-6 border-t border-white/[0.06] pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p data-testid="footer-copyright" className="font-mono text-xs tracking-wide text-zinc-500">
            © {year} Emon Kalyan. All rights reserved.
          </p>
          <p className="font-mono text-xs tracking-wide text-zinc-600">
            Midnight Ember — built with curiosity
          </p>
          <div className="flex items-center gap-3">
            <a
              href={SITE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Emon Kalyan on LinkedIn"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition-all duration-300 hover:border-ember/50 hover:text-ember"
            >
              <Linkedin className="h-4 w-4" />
            </a>
            <a
              href={SITE.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition-all duration-300 hover:border-ember/50 hover:text-ember"
            >
              <WhatsAppIcon className="h-4 w-4" />
            </a>
            <a
              href={SITE.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Emon Kalyan on GitHub"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition-all duration-300 hover:border-ember/50 hover:text-ember"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
