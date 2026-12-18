export type DestinationId =
  | 'identity'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'credentials'
  | 'contact'
  | 'hobbies'
  | 'case-studies';

export interface WorldDestination {
  id: DestinationId;
  order: string;
  name: string;
  subtitle: string;
  sectionLabel: string;
  x: number;
  z: number;
  triggerRadius: number;
  cameraOffset: [number, number, number];
  lookOffset: [number, number, number];
  shortDescription: string;
}

export const WORLD_DESTINATIONS: WorldDestination[] = [
  {
    id: 'identity',
    order: '01',
    name: 'Identity Cabin',
    subtitle: 'About Me & Philosophy',
    sectionLabel: 'Location 01',
    x: -24,
    z: 16,
    triggerRadius: 9.5,
    cameraOffset: [12, 6.5, 13],
    lookOffset: [0, 2.2, 0],
    shortDescription: 'Mountain observation cabin presenting Varun’s background, philosophy, and KL University identity.',
  },
  {
    id: 'skills',
    order: '02',
    name: 'Skill Workshop',
    subtitle: 'Engineering & Design Stack',
    sectionLabel: 'Location 02',
    x: -38,
    z: -16,
    triggerRadius: 9.5,
    cameraOffset: [13, 6.5, 11],
    lookOffset: [0, 2.4, 0],
    shortDescription: 'Alpine engineering garage detailing Development, UX & Design, Data Systems, and Product Thinking.',
  },
  {
    id: 'experience',
    order: '03',
    name: 'Experience Station',
    subtitle: 'Simulated Industry Practice',
    sectionLabel: 'Location 03',
    x: -12,
    z: -42,
    triggerRadius: 9.5,
    cameraOffset: [11, 6.5, 13],
    lookOffset: [0, 2.5, 0],
    shortDescription: 'Roadside research station chronicling simulated product, UX, and analytics engagements.',
  },
  {
    id: 'projects',
    order: '04',
    name: 'Project Discovery Zone',
    subtitle: 'Neon Pulse & Inner Root',
    sectionLabel: 'Location 04',
    x: 28,
    z: -32,
    triggerRadius: 12.5,
    cameraOffset: [-15, 8.5, 16],
    lookOffset: [0, 2.5, 0],
    shortDescription: 'Snow-covered exhibition plaza showcasing Neon Pulse: Architect and Inner Root.',
  },
  {
    id: 'credentials',
    order: '05',
    name: 'Credentials Observatory',
    subtitle: 'Academics & Certifications',
    sectionLabel: 'Location 05',
    x: 42,
    z: 6,
    triggerRadius: 9.5,
    cameraOffset: [-13, 7, 12],
    lookOffset: [0, 2.8, 0],
    shortDescription: 'Mountain archive observatory featuring KL University B.Tech CSE progress and verified certifications.',
  },
  {
    id: 'contact',
    order: '06',
    name: 'Contact Summit',
    subtitle: 'Opportunities & Direct Reach',
    sectionLabel: 'Location 06',
    x: 18,
    z: 36,
    triggerRadius: 10,
    cameraOffset: [-12, 6.5, 13],
    lookOffset: [0, 2.2, 0],
    shortDescription: 'High mountain overlook for internship inquiries, collaborations, LinkedIn, GitHub, and direct contact.',
  },
  {
    id: 'hobbies',
    order: '07',
    name: 'Hobbies Lodge',
    subtitle: 'Hobbies & Creative World',
    sectionLabel: 'Location 07',
    x: -16,
    z: -5,
    triggerRadius: 10,
    cameraOffset: [12, 6.2, 11],
    lookOffset: [-2.5, 2.1, -0.5],
    shortDescription: 'Lakeside creative retreat overlooking the frozen lake featuring Writings of WazirV, Music Creation, and Story Writing.',
  },
  {
    id: 'case-studies',
    order: '08',
    name: 'Case Study Pavilion',
    subtitle: 'Case Study Archive',
    sectionLabel: 'Location 08',
    x: -26,
    z: 40,
    triggerRadius: 10.5,
    cameraOffset: [14, 7.2, 13],
    lookOffset: [-1.5, 2.6, 0],
    shortDescription: 'Architectural snow-world exhibition gallery dedicated to standalone interactive HTML case studies.',
  },
];

export const PORTFOLIO_PROFILE = {
  fullName: 'Akuri Venkata Surya Varun',
  monogram: 'AVSV',
  headline: 'Frontend Developer, Web Designer, and UI/UX Enthusiast.',
  introSummary:
    'Crafting elegant digital identity experiences, high-performance web products, and human-centric interfaces.',
  portraitSrc: '/src/assets/varun-portrait.png',
  philosophyQuote:
    'A user interface is a conversation. Every click, transition, and animation either aids the dialogue or disrupts it.',
  closingQuote:
    'Simple is visual control. Minimal is emotional silence. I build interfaces that bridge the gap.',
  aboutParagraphs: [
    'I believe software should be as delightful to interact with as it is robust behind the scenes. I am a Frontend Developer and Computer Science undergraduate at KL University, passionate about shipping clean, ATS-optimized, and performance-ready web experiences.',
    'I combine structural engineering practices with a deep sensitivity to visual layouts, layout alignments, and smooth micro-animations.',
    'My development philosophy centers around ownership. Whether it means engineering a canvas survival game loop from raw JavaScript or setting up clean React state management structures, I focus on delivering user-centric answers to complex challenges.',
  ],
  interests: [
    'Frontend Engineering',
    'UI/UX Architecture',
    'Interactive Canvas & WebGL',
    'Editorial Web Storytelling',
    'Design Systems & Accessibility',
    'Data Visualization',
  ],
  academic: {
    institution: 'KL University',
    degree: 'Bachelor of Technology — Computer Science & Engineering',
    locationAndDates: 'Vaddeswaram, Andhra Pradesh | 2024 – 2028',
    cgpa: '7.57 (Present)',
    curriculum: ['Web Design', 'UX Fundamentals', 'Data Structures', 'Software Engineering'],
  },
  highlights: [
    {
      index: '01',
      title: 'Policy & Community Engagement',
      description:
        'Actively engaged with BRAINOVISION SOLUTIONS and the KL Youth Policy Lab, contributing to policy discussion parameters.',
    },
    {
      index: '02',
      title: 'Proactive Self-Learning',
      description:
        'Completed 6+ comprehensive industry job simulations and technical certifications in under 12 months alongside university studies.',
    },
    {
      index: '03',
      title: 'Public-Facing Ship Cycles',
      description:
        'Maintained a high cadence of shipping public platforms from conceptual design mockups to production-ready hosts.',
    },
  ],
  contact: {
    email: 'akurivarun@gmail.com',
    phone: '+91 7893710452',
    linkedin: 'https://www.linkedin.com/in/akuri-venkata-surya-varun-50b244366/',
    github: 'https://github.com/varun-150',
    instagramWritings: 'https://www.instagram.com/writings_of_wazirv/',
    closingStatement:
      'I am currently open to internship opportunities, frontend contracts, and joint open-source collaborations. Get in touch to discuss interface details.',
  },
};

export interface SkillGroup {
  id: string;
  index: string;
  category: string;
  focus: string;
  skills: { name: string; level: number }[];
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'development',
    index: '01',
    category: 'Development',
    focus: 'Core Engineering Stack',
    skills: [
      { name: 'JavaScript (ES6+)', level: 90 },
      { name: 'React.js', level: 85 },
      { name: 'HTML5 / CSS3', level: 95 },
    ],
  },
  {
    id: 'ux-design',
    index: '02',
    category: 'UX & Design',
    focus: 'Interface & Visual Craft',
    skills: [
      { name: 'Figma Wireframing', level: 88 },
      { name: 'UI/UX Research', level: 85 },
      { name: 'Responsive Design', level: 92 },
    ],
  },
  {
    id: 'data-systems',
    index: '03',
    category: 'Data & Systems',
    focus: 'Analytical Foundations',
    skills: [
      { name: 'Data Analytics', level: 80 },
      { name: 'Spreadsheet Analysis', level: 82 },
      { name: 'Data Visualization', level: 85 },
    ],
  },
  {
    id: 'product-thinking',
    index: '04',
    category: 'Product Thinking',
    focus: 'Quality & Architecture',
    skills: [
      { name: 'Web Accessibility (a11y)', level: 95 },
      { name: 'Performance Optimization', level: 90 },
      { name: 'Scalable Architecture', level: 85 },
    ],
  },
];

export interface ExperienceRecord {
  code: string;
  role: string;
  organization: string;
  date: string;
  type: string;
  points: string[];
}

export const EXPERIENCE_RECORDS: ExperienceRecord[] = [
  {
    code: 'LBG',
    role: 'UX Design Advanced Job Simulation',
    organization: 'Lloyds Banking Group (Forage)',
    date: '2025',
    type: 'UX Research & Banking Systems',
    points: [
      'Simulated end-to-end design frameworks for digital banking systems, focusing on user accessibility standards.',
      'Conducted low-fidelity wireframing and interactive prototyping to optimize onboarding flows.',
      'Applied banking-sector design directives, ensuring clean UI alignment and structural cognitive clarity.',
    ],
  },
  {
    code: 'ANC',
    role: 'Product Design Job Simulation',
    organization: 'Accenture North America (Forage)',
    date: '2025',
    type: 'Product Architecture',
    points: [
      'Synthesized client product requirements, mapping user journeys and converting insights into actionable wireframes.',
      'Refined product architectures, establishing visual design guidelines for multiple digital viewports.',
      'Collaborated on user testing simulation parameters, assessing friction points within layout compositions.',
    ],
  },
  {
    code: 'DEL',
    role: 'Data Analytics Job Simulation',
    organization: 'Deloitte Australia (Forage)',
    date: 'Jun 2025',
    type: 'Data Diagnostics',
    points: [
      'Simulated analysis of corporate data metrics, translating raw parameters into strategic executive reports.',
      'Formulated data visualization dashboards, using structured layouts to enhance readability.',
      'Developed spreadsheet analysis workflows, establishing clean datasets for corporate diagnostics.',
    ],
  },
  {
    code: 'TER',
    role: 'Aurora Data Analysis Simulation',
    organization: 'Teradata (Forage)',
    date: '2025',
    type: 'Database Analytics',
    points: [
      'Modeled data relationships, developing logical frameworks for high-capacity database queries.',
      'Integrated analytic workflows, documenting operational insights and performance bottlenecks.',
    ],
  },
];

export interface ProjectExhibition {
  id: 'neon-pulse' | 'inner-root' | 'writings-of-wazirv';
  exhibitionLabel: string;
  title: string;
  subtitle: string;
  role: string;
  liveUrl: string;
  githubUrl?: string;
  secondaryUrl?: { label: string; url: string };
  summary: string;
  problemStatement: string;
  goal: string;
  architecture: string[];
  uxDecisions: string[];
  implementation: string;
  technologies: string[];
  highlights: { label: string; value: string }[];
  featuredStories?: { title: string; subtitle: string; mood: string; note: string }[];
}

export const PROJECT_EXHIBITIONS: ProjectExhibition[] = [
  {
    id: 'neon-pulse',
    exhibitionLabel: 'Exhibition A',
    title: 'NEON PULSE: ARCHITECT',
    subtitle: 'High-Octane Survival Shooter & Custom 60fps Engine',
    role: 'Frontend Engineer & Game Designer',
    liveUrl: 'https://neonpulsev1.vercel.app/',
    githubUrl: 'https://github.com/varun-150/neonpulsev.1',
    summary:
      'A modular HTML5 Canvas survival shooter engineered from raw Vanilla JavaScript with four escalating combat protocols (Recon, Assault, Blitz, and Nightmare), custom Web Audio synthesis, and configurable HUD telemetry.',
    problemStatement:
      'Standard browser canvas games often suffer from memory leaks, dropped frames during dense entity collisions, and tightly coupled monolithic scripts.',
    goal: 'Build a progressive, collision-heavy game loop running smoothly at a consistent 60fps without external engine dependencies.',
    architecture: [
      'Object-oriented module split across GameObject.js, InputManager.js, Player.js, Bullet.js, Chaser.js, Wanderer.js, Hunter.js, Collectible.js, Particle.js, SoundManager.js, and Game.js.',
      'Four protocol tiers: 01 Recon (training), 02 Assault (standard), 03 Blitz (500 pts unlock), and 04 Nightmare (2000 pts unlock).',
      'Live system configuration menu controlling cursor sensitivity, cursor smoothing, particle density, audio mixer channels, screen shake, CRT toggle, and FPS counter.',
    ],
    uxDecisions: [
      'Implemented a minimal glass-panel HUD with unobstructed playfield visibility and clear Vitality, Score, and Threat Level telemetry.',
      'Intuitive WASD navigation paired with smoothed cursor aiming and immediate audio-visual feedback loops.',
    ],
    implementation:
      'Developed a custom Canvas 2D rendering pipeline in Vanilla JavaScript using pre-structured entity arrays for particle bursts, multi-archetype enemy behaviors (Chaser, Wanderer, Hunter), and procedural audio cues.',
    technologies: ['Vanilla JavaScript', 'HTML5 Canvas', 'CSS3', 'Modular OOP', 'Web Audio'],
    highlights: [
      { label: 'Protocols', value: '4 Difficulty Tiers' },
      { label: 'Modules', value: '11 Core JS Files' },
      { label: 'Enemy AI', value: 'Chaser · Wanderer · Hunter' },
    ],
  },
  {
    id: 'inner-root',
    exhibitionLabel: 'Exhibition B',
    title: 'INNER ROOT',
    subtitle: "Exploring India's Cultural Roots & Timeless Heritage",
    role: 'Frontend Engineer & UX Designer',
    liveUrl: 'https://inner-root-frontend.onrender.com/',
    githubUrl: 'https://github.com/varun-150/innerroot.1',
    summary:
      'A spiritual-tech and cultural wellness web sanctuary bridging 5,000 years of Indian heritage, rituals, Vedic philosophy, and daily mindful practice for modern seekers.',
    problemStatement:
      'Cultural and wellness platforms often feel visually cluttered and noisy, overwhelming visitors who are seeking calm reflection and intentional study.',
    goal: 'Design an editorial sanctuary experience that reduces cognitive load and digital fatigue while organizing rich cultural and spiritual modules.',
    architecture: [
      'Four core portals: Explore (cultural chronicles across India from Kerala to Rajasthan), Practice (digital Japa mala, mantra library, Vedas & Upanishads), The Mirror (immersive AI reflection dialogue), and Sangha (community collective).',
      'Dedicated Srimad Bhagavatham study sequence pairing foundational verses with clean, distraction-free reading layouts.',
      'Dedicated route views for interactive Heritage Map, Daily Dashboard, and Account Authentication.',
    ],
    uxDecisions: [
      'Paired Instrument Serif and Marcellus display faces with clean Inter prose over deep twilight surfaces (#080620) to cultivate contemplative stillness.',
      'Generous whitespace, muted typographic contrast, and smooth Framer/CSS motion pacing guide visitors smoothly between portals.',
    ],
    implementation:
      'Built as a responsive React frontend connected to live portal routes, combining fluid layout transitions, serene dark-canvas hierarchy, and structured heritage navigation.',
    technologies: ['React', 'Responsive CSS Grid', 'Instrument Serif & Marcellus', 'Interactive Portals', 'REST / WebSocket API'],
    highlights: [
      { label: 'Portals', value: 'Explore · Practice · Mirror · Sangha' },
      { label: 'Typography', value: 'Instrument Serif + Marcellus' },
      { label: 'Focus', value: 'Heritage & Mindful UX' },
    ],
  },
  {
    id: 'writings-of-wazirv',
    exhibitionLabel: 'Exhibition C',
    title: 'WRITINGS OF WAZIRV',
    subtitle: 'The Story Vault — Independent Editorial Story Archive',
    role: 'Author, Editorial Designer & Frontend Developer',
    liveUrl: 'https://writings-of-wazirv.onrender.com/',
    secondaryUrl: {
      label: 'Instagram (@writings_of_wazirv)',
      url: 'https://www.instagram.com/writings_of_wazirv/',
    },
    summary:
      'A personal literary archive started in 2024 ("Every Story Leaves a Trace") presenting 13 original works of fiction, mythology, romance, and psychological drama in an atmospheric, distraction-free reading sanctuary.',
    problemStatement:
      'Conventional blogging platforms strip fiction of mood and atmosphere, forcing distinct emotional narratives into identical generic templates.',
    goal: 'Craft an editorial reading vault where typography, color temperature, and scroll pacing adapt to the emotional arc of each story.',
    architecture: [
      'Archive library spanning 13 original stories, ~85,200 words, 9 distinct moods, and ~7 hours of curated reading time.',
      'Mood-based discovery filter (Devotion / Spiritual, Romance, Nostalgia, Adventure / Fantasy, Thriller / Mystery, Psychological Drama, Mythological, Action Thriller, Social Drama) plus Ctrl/Cmd + K keyboard story finder.',
      'Individual atmospheric story pages (such as Abhinayam, whose background palette transitions smoothly as the reader scrolls through the ~45-minute narrative).',
    ],
    uxDecisions: [
      'Paired Cinzel editorial serif headings with Inter body text on a deep obsidian canvas (#08090A) with warm ivory ink (#F4F1EA) and restrained cobalt accents (#2F5BEA).',
      'Integrated Lenis smooth scrolling and custom pointer cues to turn reading into a calm, cinematic late-night ritual.',
    ],
    implementation:
      'Hand-crafted editorial HTML/CSS/JS archive with dedicated story manuscripts, cover art curation, keyboard-navigable search modal, and scroll-linked mood transitions.',
    technologies: ['Editorial HTML5 & CSS3', 'Cinzel + Inter Typography', 'Lenis Smooth Scroll', 'Keyboard Search (Ctrl+K)', 'Scroll-Reactive Mood UI'],
    highlights: [
      { label: 'Archive Size', value: '13 Original Stories' },
      { label: 'Volume', value: '~85,200 Words · ~7 Hours' },
      { label: 'Moods', value: '9 Curated Genres' },
    ],
    featuredStories: [
      {
        title: 'Abhinayam',
        subtitle: 'Act I · The Echo Of A Previous Life',
        mood: 'Devotion & sadness · ~45 min',
        note: 'Written over three months; page colors shift dynamically on scroll to match the emotional arc.',
      },
      {
        title: 'Kali — The Five Paths',
        subtitle: 'Mythological · Destiny & Hard Choices',
        mood: 'Heavy & intense',
        note: 'Rewritten across multiple drafts exploring heroes, destiny, and moral turning points.',
      },
      {
        title: 'Kadha Laga Modhalaina Oka Parichayam',
        subtitle: 'Written in Telugu first',
        mood: 'Warm & nostalgic',
        note: 'A quiet love story drafted originally in Telugu to preserve its natural warmth and cadence.',
      },
      {
        title: 'Unsaid — Silence in Love',
        subtitle: 'Personal Favorite',
        mood: 'Quiet & sad',
        note: 'An intimate character study of two people who never spoke what they felt.',
      },
    ],
  },
];

export interface CertificationRecord {
  category: string;
  title: string;
  provider: string;
  date: string;
  verifyUrl?: string;
}

export const CERTIFICATIONS: CertificationRecord[] = [
  {
    category: 'Engineering',
    title: 'Learn React',
    provider: 'Scrimba',
    date: 'Mar 2025',
    verifyUrl: 'https://scrimba.com',
  },
  {
    category: 'Consulting',
    title: 'Data Analytics Simulation',
    provider: 'Deloitte Australia',
    date: 'Jun 2025',
    verifyUrl: 'https://www.theforage.com',
  },
  {
    category: 'UX Research',
    title: 'UX Design Advanced Simulation',
    provider: 'Lloyds Banking Group',
    date: '2025',
    verifyUrl: 'https://www.theforage.com',
  },
  {
    category: 'Product Design',
    title: 'Product Design Simulation',
    provider: 'Accenture North America',
    date: '2025',
    verifyUrl: 'https://www.theforage.com',
  },
  {
    category: 'Database Analytics',
    title: 'Aurora Data Analysis',
    provider: 'Teradata',
    date: '2025',
    verifyUrl: 'https://www.theforage.com',
  },
  {
    category: 'Engineering',
    title: 'JavaScript Programming',
    provider: 'Online Platform',
    date: '2025',
  },
];
