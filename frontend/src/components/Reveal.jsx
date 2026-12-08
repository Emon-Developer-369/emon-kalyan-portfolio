import { motion, useReducedMotion } from "framer-motion";

export const EASE = [0.22, 1, 0.36, 1];

export function Reveal({ children, delay = 0, y = 28, className = "" }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({ index, label, title, sub, testid }) {
  return (
    <div className="mb-14 sm:mb-20">
      <Reveal>
        <div className="flex items-center gap-4">
          <span className="h-px w-10 bg-ember/60" aria-hidden="true" />
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">
            {index} / {label}
          </p>
        </div>
      </Reveal>
      <Reveal delay={0.08}>
        <h2
          data-testid={testid}
          className="mt-5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl"
        >
          {title}
        </h2>
      </Reveal>
      {sub && (
        <Reveal delay={0.16}>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-400">
            {sub}
          </p>
        </Reveal>
      )}
    </div>
  );
}
