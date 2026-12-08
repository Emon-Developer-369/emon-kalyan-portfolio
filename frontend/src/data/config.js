export const SITE = {
  name: "Emon Kalyan",
  monogram: "EK",
  role: "First-Year Developer",
  institution: "Polaris School of Technology",
  batch: "2026–2030",
  tagline: "Building the Digital Future.",
  intro:
    "First-year developer at Polaris School of Technology (2026–2030), passionate about web development, Python and DSA.",
  bio: "I'm a curious developer and lifelong learner exploring web development, Python and data structures. I enjoy turning ideas into reality — whether that's a clean interface, a cracked algorithm, or a gaming session that quietly turns into a debugging one.",
  emails: [
    "pokemonultra262@gmail.com",
    "emonkalyan369@gmail.com",
    "ninetaile262@gmail.com",
  ],
  linkedin: "https://www.linkedin.com/in/emon-kalyan-5a702b436",
  github: "https://github.com/Emon-Developer-369",
  whatsappDisplay: "+91 85092 60736",
  whatsappUrl: "https://wa.me/918509260736",
};

export const IMAGES = {
  hero: "https://static.prod-images.emergentagent.com/jobs/6037eda1-7f0d-4374-962d-91cd7a57e056/images/101b209acc8bf39a004098ea5e65326247a60d4b081212ba55b07c7b46e8d9d3.jpeg",
  torii: "https://static.prod-images.emergentagent.com/jobs/6037eda1-7f0d-4374-962d-91cd7a57e056/images/a458802b256855f654896fd56cefde4aecdc8977a5a51d1792e56f14f1b94444.jpeg",
};

export const NAV_LINKS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "contact", label: "Contact" },
];

const DEVICON = "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons";

export const SKILLS = [
  { name: "HTML", desc: "Semantic structure", icon: `${DEVICON}/html5/html5-original.svg` },
  { name: "CSS", desc: "Layout & motion", icon: `${DEVICON}/css3/css3-original.svg` },
  { name: "JavaScript", desc: "ES6+ logic", icon: `${DEVICON}/javascript/javascript-original.svg` },
  { name: "React", desc: "Component UIs", icon: `${DEVICON}/react/react-original.svg` },
  { name: "Node.js", desc: "Server-side basics", icon: `${DEVICON}/nodejs/nodejs-original.svg` },
  { name: "Python", desc: "Scripting & logic", icon: `${DEVICON}/python/python-original.svg` },
  { name: "DSA", desc: "Problem solving", icon: null },
  { name: "Git", desc: "Version control", icon: `${DEVICON}/git/git-original.svg` },
];

export const TIMELINE = [
  {
    title: "Frontend Foundations",
    desc: "HTML, CSS and JavaScript — building responsive, accessible pages by hand and understanding why they work.",
  },
  {
    title: "Programming with Python",
    desc: "Core syntax, logic and small projects — learning to think in code before reaching for frameworks.",
  },
  {
    title: "Problem Solving / DSA",
    desc: "Arrays, strings, trees and algorithms — practising patterns, not memorising answers.",
  },
  {
    title: "Version Control",
    desc: "Git fundamentals: branching, committing and keeping a clean history.",
  },
];

/* Real repositories: { name, desc, tags: [], liveUrl?, sourceUrl? }
   Live Demo / Source Code buttons only render when real URLs exist. */
export const PROJECTS = [
  {
    name: "Medi-Vault",
    desc: "Role-based medical records portal with patient access delegation and an append-only audit log. OJT learning project — synthetic data only.",
    tags: ["HTML", "CSS", "JavaScript", "Bootstrap 5"],
    sourceUrl: "https://github.com/Emon-Developer-369/Medi-Vault",
  },
];
export const PROJECT_SLOTS = 3;
