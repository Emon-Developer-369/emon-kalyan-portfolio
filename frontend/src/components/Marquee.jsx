const ITEMS = [
  "Web Development",
  "Python",
  "Data Structures & Algorithms",
  "Git",
  "Lifelong Learner",
  "Gamer",
  "Code • Create • Innovate",
];

export default function Marquee() {
  return (
    <div
      data-testid="editorial-marquee-strip"
      className="marquee-hover relative overflow-hidden border-y border-white/[0.06] bg-panel/70 py-5"
      aria-label="Interests ticker"
    >
      <div className="animate-marquee flex w-max">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
            {ITEMS.map((item) => (
              <li
                key={item}
                className="flex items-center whitespace-nowrap font-display text-lg font-medium uppercase tracking-wide text-white/25 sm:text-2xl"
              >
                <span className="px-7">{item}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-ember/70" aria-hidden="true" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
