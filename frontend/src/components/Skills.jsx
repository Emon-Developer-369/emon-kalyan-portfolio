import { Network } from "lucide-react";
import { Reveal, SectionHeading } from "./Reveal";
import { SKILLS, TIMELINE } from "../data/config";

export default function Skills() {
  return (
    <section id="skills" data-testid="skills-section" className="relative bg-panel/40 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="02"
          label="Tech Stack"
          title="Technologies I Work With."
          sub="Constantly learning and exploring new technologies — honestly, at the start of the journey."
        />

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
          {SKILLS.map((skill, i) => (
            <Reveal key={skill.name} delay={0.05 * i} className="h-full">
              <div
                data-testid={`skill-card-${skill.name.toLowerCase().replace(/[^a-z]/g, "") || "dsa"}`}
                className="group flex h-full flex-col items-start gap-4 rounded-2xl border border-white/[0.06] bg-charcoal p-6 transition-all duration-300 hover:-translate-y-1 hover:border-ember/40 hover:shadow-[0_8px_36px_rgba(255,116,23,0.14)]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.08] bg-elevated">
                  {skill.icon ? (
                    <img
                      src={skill.icon}
                      alt={`${skill.name} icon`}
                      loading="lazy"
                      className="h-7 w-7 opacity-80 transition-all duration-300 group-hover:opacity-100"
                    />
                  ) : (
                    <Network className="h-6 w-6 text-ember" />
                  )}
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">{skill.name}</h3>
                  <p className="mt-1 text-xs text-zinc-500 sm:text-sm">{skill.desc}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* learning timeline — honest, no dates or percentages */}
        <div className="mt-20 sm:mt-28">
          <Reveal>
            <p className="flex items-center gap-4 font-mono text-xs uppercase tracking-[0.3em] text-zinc-500">
              <span className="h-px w-10 bg-ember/40" />
              The learning path — in progress, no shortcuts
            </p>
          </Reveal>
          <div
            data-testid="learning-timeline-container"
            className="mt-10 space-y-0 border-l border-ember/20 pl-8 sm:pl-12"
          >
            {TIMELINE.map((step, i) => (
              <Reveal key={step.title} delay={0.06 * i}>
                <div
                  data-testid={`timeline-item-${step.title.toLowerCase().includes("front") ? "frontend" : step.title.toLowerCase().includes("python") ? "python" : step.title.toLowerCase().includes("dsa") ? "dsa" : "git"}`}
                  className="group relative pb-10 last:pb-0"
                >
                  <span className="absolute -left-[41px] flex h-6 w-6 items-center justify-center rounded-full border border-ember/40 bg-panel font-mono text-[9px] text-ember sm:-left-[57px]">
                    0{i + 1}
                  </span>
                  <h3 className="font-display text-xl font-semibold text-white sm:text-2xl">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                    {step.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
