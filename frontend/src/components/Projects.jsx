import { ArrowUpRight, Flame, Github } from "lucide-react";
import { Reveal, SectionHeading } from "./Reveal";
import { PROJECTS, PROJECT_SLOTS } from "../data/config";

function RealProjectCard({ project }) {
  return (
    <Reveal className="h-full" delay={0.05}>
      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.06] bg-charcoal transition-all duration-300 hover:-translate-y-1 hover:border-ember/40 hover:shadow-[0_10px_44px_rgba(255,116,23,0.14)]">
        {project.image && (
          <img src={project.image} alt={`${project.name} screenshot`} loading="lazy" className="h-48 w-full object-cover" />
        )}
        <div className="flex flex-1 flex-col p-7">
          <h3 className="font-display text-2xl font-semibold text-white">{project.name}</h3>
          <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-400">{project.desc}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span key={tag} className="rounded-full border border-ember/30 bg-ember/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-ember">
                {tag}
              </span>
            ))}
          </div>
          {(project.liveUrl || project.sourceUrl) && (
            <div className="mt-5 flex gap-3">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  data-testid="project-live-medivault"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-full bg-ember px-4 py-2 text-xs font-semibold text-[#0a0a0a] transition-shadow duration-300 hover:shadow-[0_0_24px_rgba(255,116,23,0.45)]"
                >
                  Live Demo <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {project.sourceUrl && (
                <a
                  href={project.sourceUrl}
                  data-testid="project-source-medivault"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors duration-300 hover:border-ember/50 hover:text-ember"
                >
                  <Github className="h-3.5 w-3.5" /> Source Code
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </Reveal>
  );
}

function ComingSoonCard({ index }) {
  return (
    <Reveal className="h-full" delay={0.05 * index}>
      <div
        data-testid={`project-card-placeholder-${index}`}
        className="group relative flex h-full min-h-[280px] flex-col items-start justify-between overflow-hidden rounded-2xl border border-dashed border-ember/30 bg-charcoal/40 p-7 transition-all duration-300 hover:-translate-y-1 hover:border-ember/60 hover:shadow-[0_10px_44px_rgba(255,116,23,0.10)]"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          aria-hidden="true"
          style={{ background: "radial-gradient(80% 60% at 50% 0%, rgba(255,116,23,0.07) 0%, transparent 70%)" }}
        />
        <div className="relative flex w-full items-center justify-between">
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-500">
            Project 0{index}
          </span>
          <span className="flex items-center gap-2 rounded-full border border-ember/30 bg-ember/10 px-3 py-1">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-ember" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ember">Coming Soon</span>
          </span>
        </div>
        <div className="relative">
          <Flame className="mb-4 h-8 w-8 text-ember/60 transition-colors duration-300 group-hover:text-ember" />
          <h3 className="font-display text-2xl font-semibold text-white/80">In the Forge</h3>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-500">
            This slot is reserved for a real build. Nothing fake lives here — the first finished projects will appear with live links.
          </p>
        </div>
      </div>
    </Reveal>
  );
}

export default function Projects() {
  return (
    <section id="projects" data-testid="projects-section" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="03"
          label="Projects"
          title="My Recent Projects."
          sub="A glimpse of what I'm building — the forge is warm, first releases are on their way."
        />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {PROJECTS.map((project, i) => (
            <RealProjectCard key={project.name} project={project} />
          ))}
          {Array.from({ length: Math.max(PROJECT_SLOTS - PROJECTS.length, 0) }, (_, i) => (
            <ComingSoonCard key={`placeholder-${i}`} index={PROJECTS.length + i + 1} />
          ))}
        </div>
        <Reveal delay={0.2}>
          <p className="mt-10 max-w-xl font-mono text-xs leading-relaxed tracking-wide text-zinc-600">
            // Integrity note: projects land here only with real names, real screenshots and verified
            GitHub / live-demo URLs. Placeholders stay honest until then.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
