import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUpRight, Github, Linkedin } from "lucide-react";
import EmberCanvas from "./EmberCanvas";
import { SITE, IMAGES } from "../data/config";
import { scrollToId } from "../lib/scroll";
import { WhatsAppIcon } from "./icons";
import { EASE } from "./Reveal";

function MaskedLine({ children, delay, className = "" }) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <motion.span
        className="block"
        initial={{ y: "112%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.9, delay, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export default function Hero() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 90]);
  const glowY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 50]);

  const go = (e, id) => {
    e.preventDefault();
    scrollToId(id);
  };

  return (
    <section
      id="home"
      ref={ref}
      data-testid="hero-section"
      className="relative flex min-h-screen items-center overflow-hidden pb-20 pt-28 sm:pt-32"
    >
      {/* radial lighting + embers */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(60% 50% at 75% 30%, rgba(255,116,23,0.10) 0%, transparent 65%), radial-gradient(45% 40% at 12% 80%, rgba(255,116,23,0.06) 0%, transparent 70%)",
        }}
      />
      <EmberCanvas className="pointer-events-none absolute inset-0 z-0" />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-14 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        {/* left — type */}
        <div className="lg:col-span-7">
          <MaskedLine delay={0.1}>
            <p
              data-testid="hero-eyebrow"
              className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.3em] text-ember"
            >
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-ember" />
              Hi, I'm
            </p>
          </MaskedLine>

          <h1
            data-testid="hero-title"
            className="mt-6 font-display text-[clamp(3.4rem,9vw,7.5rem)] font-semibold leading-[0.95] tracking-tight text-white"
          >
            <MaskedLine delay={0.22}>Emon</MaskedLine>
            <MaskedLine delay={0.34} className="text-ember">
              Kalyan.
            </MaskedLine>
          </h1>

          <MaskedLine delay={0.48}>
            <p
              data-testid="hero-tagline"
              className="mt-7 font-display text-2xl font-medium text-zinc-100 sm:text-3xl"
            >
              {SITE.tagline}
            </p>
          </MaskedLine>

          <motion.p
            data-testid="hero-subline"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.62, ease: EASE }}
            className="mt-4 max-w-lg text-base leading-relaxed text-zinc-400 sm:text-lg"
          >
            {SITE.intro}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.74, ease: EASE }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <a
              href="#projects"
              data-testid="hero-cta-work"
              onClick={(e) => go(e, "projects")}
              className="group flex items-center gap-2 rounded-full bg-ember px-7 py-3.5 text-sm font-semibold text-[#0a0a0a] transition-all duration-300 hover:shadow-[0_0_36px_rgba(255,116,23,0.5)]"
            >
              Explore My Work
              <ArrowDown className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" />
            </a>
            <a
              href="#contact"
              data-testid="hero-cta-connect"
              onClick={(e) => go(e, "contact")}
              className="rounded-full border border-white/15 px-7 py-3.5 text-sm font-semibold text-zinc-100 transition-all duration-300 hover:border-ember/50 hover:text-ember"
            >
              Let's Connect
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.88 }}
            className="mt-10 flex items-center gap-3"
          >
            <a
              href={SITE.linkedin}
              data-testid="hero-social-linkedin"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Emon Kalyan on LinkedIn"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition-all duration-300 hover:border-ember/50 hover:text-ember"
            >
              <Linkedin className="h-4.5 w-4.5" />
            </a>
            <a
              href={SITE.whatsappUrl}
              data-testid="hero-social-whatsapp"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Emon Kalyan on WhatsApp"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition-all duration-300 hover:border-ember/50 hover:text-ember"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
            </a>
            <a
              href={SITE.github}
              data-testid="hero-social-github"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Emon Kalyan on GitHub"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition-all duration-300 hover:border-ember/50 hover:text-ember"
            >
              <Github className="h-[18px] w-[18px]" />
            </a>
            <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-600">
              Open to collaborate
            </span>
          </motion.div>
        </div>

        {/* right — anime artwork with parallax */}
        <motion.div style={{ y: imgY }} className="lg:col-span-5">
          <motion.div
            data-testid="hero-visual-card"
            initial={{ opacity: 0, scale: 0.96, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4, ease: EASE }}
            className="relative mx-auto max-w-md lg:max-w-none"
          >
            <motion.div
              style={{ y: glowY }}
              className="absolute -inset-8 -z-10 rounded-full bg-ember/15 blur-3xl"
              aria-hidden="true"
            />
            {/* corner ticks */}
            <span className="absolute -left-2 -top-2 z-10 h-5 w-5 border-l-2 border-t-2 border-ember" aria-hidden="true" />
            <span className="absolute -right-2 -top-2 z-10 h-5 w-5 border-r-2 border-t-2 border-ember" aria-hidden="true" />
            <span className="absolute -bottom-2 -left-2 z-10 h-5 w-5 border-b-2 border-l-2 border-ember" aria-hidden="true" />
            <span className="absolute -bottom-2 -right-2 z-10 h-5 w-5 border-b-2 border-r-2 border-ember" aria-hidden="true" />

            <div className="overflow-hidden rounded-2xl border border-ember/25 shadow-[0_0_60px_rgba(255,116,23,0.15)]">
              <img
                src={IMAGES.hero}
                alt="Original anime-style illustration of a young developer coding at midnight, lit by a warm ember-orange screen glow"
                className="h-[440px] w-full object-cover sm:h-[520px] lg:h-[560px]"
                loading="eager"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070707]/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-[#0a0a0a]/70 px-3.5 py-1.5 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-ember" />
                <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-300">
                  Midnight Ember — Original Artwork
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* scroll indicator */}
      <motion.a
        href="#about"
        data-testid="hero-scroll-indicator"
        onClick={(e) => go(e, "about")}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="absolute bottom-7 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 sm:flex"
        aria-label="Scroll to about section"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.35em] text-zinc-500">Scroll</span>
        <motion.span
          className="block h-10 w-px bg-gradient-to-b from-ember to-transparent"
          animate={reduce ? {} : { scaleY: [0.4, 1, 0.4], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        />
      </motion.a>
    </section>
  );
}
