import { Code2, Gamepad2, Sparkles } from "lucide-react";
import { Reveal, SectionHeading } from "./Reveal";
import { SITE, IMAGES } from "../data/config";

const CARDS = [
  {
    id: "developer",
    icon: Code2,
    title: "Developer",
    sub: "Frontend + Backend",
    desc: "Building interfaces with HTML, CSS and JavaScript — and learning how the server side thinks with Python and Node.js.",
  },
  {
    id: "gamer",
    icon: Gamepad2,
    title: "Gamer",
    sub: "Always at it!",
    desc: "Games taught me systems thinking — mechanics, feedback loops, and why the smallest details make things feel alive.",
  },
  {
    id: "learner",
    icon: Sparkles,
    title: "Lifelong Learner",
    sub: "Always Improving",
    desc: `Batch ${SITE.batch} at ${SITE.institution}. Every day: a little sharper than yesterday.`,
  },
];

export default function About() {
  return (
    <section id="about" data-testid="about-section" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="01"
          label="About Me"
          title="Turning Ideas Into Reality."
          sub="A curious developer navigating web development, Python and DSA — one honest commit at a time."
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-5">
          {/* atmospheric visual */}
          <Reveal className="md:col-span-2" delay={0.05}>
            <div
              data-testid="about-visual-torii"
              className="group relative h-full min-h-[380px] overflow-hidden rounded-2xl border border-white/[0.08]"
            >
              <img
                src={IMAGES.torii}
                alt="Anime-style moonlit torii gate silhouette under a full moon — atmosphere for the journey ahead"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070707] via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full border border-white/10 bg-[#0a0a0a]/70 px-3.5 py-1.5 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-ember" />
                <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-300">
                  The path ahead
                </span>
              </div>
            </div>
          </Reveal>

          {/* bio + feature cards */}
          <div className="flex flex-col gap-6 md:col-span-3">
            <Reveal delay={0.12}>
              <p
                data-testid="about-bio-text"
                className="text-lg leading-relaxed text-zinc-300 sm:text-xl"
              >
                {SITE.bio}
              </p>
            </Reveal>

            <div className="grid flex-1 grid-cols-1 gap-5 sm:grid-cols-1">
              {CARDS.map((card, i) => (
                <Reveal key={card.id} delay={0.1 + i * 0.08} className="h-full">
                  <div
                    data-testid={`about-card-${card.id}`}
                    className="group flex h-full items-start gap-5 rounded-2xl border border-white/[0.06] bg-charcoal p-6 transition-all duration-300 hover:-translate-y-1 hover:border-ember/40 hover:shadow-[0_8px_40px_rgba(255,116,23,0.12)] sm:p-7"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-ember/30 bg-ember/10 text-ember transition-colors duration-300 group-hover:bg-ember group-hover:text-[#0a0a0a]">
                      <card.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-semibold text-white sm:text-2xl">
                        {card.title}
                        <span className="ml-3 align-middle font-mono text-[10px] font-normal uppercase tracking-[0.2em] text-ember">
                          {card.sub}
                        </span>
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-400 sm:text-base">
                        {card.desc}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
