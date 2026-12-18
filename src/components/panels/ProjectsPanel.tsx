import { useState } from 'react';
import { BookOpen, ExternalLink, Gamepad2, Github, Layers, Sparkles } from 'lucide-react';
import { PROJECT_EXHIBITIONS, type ProjectExhibition } from '../../data/portfolioData';

function ExhibitionVisualPreview({ project }: { project: ProjectExhibition }) {
  if (project.id === 'neon-pulse') {
    return (
      <div className="rounded-xl border border-[#2F5BEA]/35 bg-[#070A12] p-5 space-y-4">
        <div className="flex items-center justify-between text-xs text-[#8B8F96] border-b border-[#F4F1EA]/8 pb-3">
          <span className="font-mono-num text-[#F4F1EA]">NEON PULSE // ARCHITECT</span>
          <span className="font-mono-num">60 FPS CANVAS ENGINE</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { code: '01', name: 'RECON', note: 'Training Protocol' },
            { code: '02', name: 'ASSAULT', note: 'Standard Combat' },
            { code: '03', name: 'BLITZ', note: 'Unlock at 500 pts' },
            { code: '04', name: 'NIGHTMARE', note: 'Unlock at 2000 pts' },
          ].map((tier) => (
            <div
              key={tier.code}
              className="p-3 rounded-lg bg-[#0D1320] border border-[#2F5BEA]/25 space-y-1"
            >
              <span className="font-mono-num text-[11px] text-[#2F5BEA]">{tier.code}</span>
              <p className="text-xs font-semibold text-[#F4F1EA]">{tier.name}</p>
              <p className="text-[11px] text-[#8B8F96]">{tier.note}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8B8F96] pt-1">
          <span>Modules: GameObject.js</span>
          <span aria-hidden="true">·</span>
          <span>InputManager.js</span>
          <span aria-hidden="true">·</span>
          <span>Chaser / Wanderer / Hunter</span>
          <span aria-hidden="true">·</span>
          <span>SoundManager.js</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#F4F1EA]/15 bg-[#080620] p-5 space-y-4">
      <div className="flex items-center justify-between text-xs text-[#8B8F96] border-b border-[#F4F1EA]/10 pb-3">
        <span className="font-serif tracking-wide text-[#F4F1EA] text-sm">
          Inner Root — Ancient Wisdom. Modern Spirit.
        </span>
        <span>5,000 Years of Heritage</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          {
            title: 'Explore',
            desc: 'Cultural chronicles of Bharat from the rituals of Kerala to the echoes of Rajasthan.',
          },
          {
            title: 'Practice',
            desc: 'Digital Japa mala, curated mantra library, and structured access to Vedas & Upanishads.',
          },
          {
            title: 'The Mirror',
            desc: 'Full-screen immersive AI dialogue designed as a quiet mirror for cultural reflection.',
          },
          {
            title: 'Sangha',
            desc: 'Connect with a collective of seekers, share insights, and explore together.',
          },
        ].map((portal) => (
          <div
            key={portal.title}
            className="p-3.5 rounded-lg bg-[#100D30] border border-[#F4F1EA]/10 space-y-1"
          >
            <p className="text-sm font-medium text-[#F4F1EA]">{portal.title}</p>
            <p className="text-xs text-[#8B8F96] leading-relaxed">{portal.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const FEATURED_TECH_PROJECTS = PROJECT_EXHIBITIONS.filter(
  (p) => p.id === 'neon-pulse' || p.id === 'inner-root'
);

export default function ProjectsPanel({ onVisitHobbies }: { onVisitHobbies?: () => void }) {
  const [selectedId, setSelectedId] = useState<ProjectExhibition['id']>('neon-pulse');
  const active =
    FEATURED_TECH_PROJECTS.find((p) => p.id === selectedId) || FEATURED_TECH_PROJECTS[0];

  const renderIcon = (id: ProjectExhibition['id']) => {
    if (id === 'neon-pulse') return <Gamepad2 className="w-4 h-4" />;
    return <Sparkles className="w-4 h-4" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-[#8B8F96]">
          Select a technical exhibition below to inspect system architecture, UX craft, and live deployments.
        </p>
        {onVisitHobbies ? (
          <button
            type="button"
            onClick={onVisitHobbies}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D1016] hover:bg-[#141925] border border-[#F4F1EA]/12 text-xs text-[#8B8F96] hover:text-[#F4F1EA] transition-colors shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#2F5BEA]" />
            <span>Writings of WazirV in Hobbies Lodge</span>
          </button>
        ) : (
          <a
            href="#hobbies"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D1016] hover:bg-[#141925] border border-[#F4F1EA]/12 text-xs text-[#8B8F96] hover:text-[#F4F1EA] transition-colors shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#2F5BEA]" />
            <span>Writings of WazirV in Hobbies</span>
          </a>
        )}
      </div>

      {/* Exhibition Selector Tabs */}
      <div
        role="tablist"
        aria-label="Project Exhibitions"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        {FEATURED_TECH_PROJECTS.map((project) => {
          const isSelected = project.id === active.id;
          return (
            <button
              key={project.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedId(project.id)}
              className={`flex items-center gap-3 px-4 py-3.5 rounded-xl text-left transition-colors border focus-visible:outline-2 focus-visible:outline-[#2F5BEA] ${
                isSelected
                  ? 'bg-[#2F5BEA]/18 border-[#2F5BEA] text-[#F4F1EA]'
                  : 'bg-[#0D1016] border-[#F4F1EA]/10 text-[#8B8F96] hover:text-[#F4F1EA] hover:border-[#F4F1EA]/25'
              }`}
            >
              <span className={isSelected ? 'text-[#2F5BEA]' : 'text-[#8B8F96]'}>
                {renderIcon(project.id)}
              </span>
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wider text-[#8B8F96]">
                  {project.exhibitionLabel}
                </span>
                <span className="block font-display text-base truncate">{project.title}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Exhibition Case Study */}
      <article className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B8F96] mb-1">
              <span className="text-[#2F5BEA] font-medium">{active.exhibitionLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{active.role}</span>
            </div>
            <h4 className="font-display text-2xl sm:text-3xl text-[#F4F1EA]">{active.title}</h4>
            <p className="text-sm text-[#8B8F96] mt-1">{active.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={active.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-medium transition-colors whitespace-nowrap"
            >
              <span>Visit Live Project</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            {active.githubUrl && (
              <a
                href={active.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141821] hover:bg-[#1C222E] border border-[#F4F1EA]/15 text-[#F4F1EA] text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Github className="w-4 h-4" />
                <span>GitHub Source</span>
              </a>
            )}
          </div>
        </div>

        <p className="text-[15px] text-[#F4F1EA]/88 leading-relaxed">{active.summary}</p>

        {/* Highlights Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {active.highlights.map((h) => (
            <div key={h.label} className="p-3.5 rounded-lg bg-[#0D1016] border border-[#F4F1EA]/10">
              <span className="block text-[11px] uppercase tracking-wider text-[#8B8F96]">
                {h.label}
              </span>
              <span className="block text-sm font-semibold text-[#F4F1EA] mt-1">{h.value}</span>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#8B8F96]">
            Interface concept preview
          </p>
          <ExhibitionVisualPreview project={active} />
          <p className="text-xs text-[#8B8F96]">
            Illustrative feature layout, not a live product screenshot. Use the live project and source links above to inspect the actual build.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-5 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 space-y-3">
            <h5 className="text-xs uppercase tracking-[0.14em] text-[#2F5BEA] font-semibold">
              Problem & Goal
            </h5>
            <p className="text-sm text-[#F4F1EA]/85 leading-relaxed">
              <strong className="text-[#F4F1EA]">Problem:</strong> {active.problemStatement}
            </p>
            <p className="text-sm text-[#F4F1EA]/85 leading-relaxed">
              <strong className="text-[#F4F1EA]">Goal:</strong> {active.goal}
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 space-y-3">
            <h5 className="text-xs uppercase tracking-[0.14em] text-[#2F5BEA] font-semibold">
              UX Decisions & Implementation
            </h5>
            <ul className="space-y-2 text-sm text-[#F4F1EA]/85 leading-relaxed">
              {active.uxDecisions.map((u, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[#2F5BEA] mt-1 text-[10px]" aria-hidden="true">
                    ■
                  </span>
                  <span>{u}</span>
                </li>
              ))}
            </ul>
            <p className="text-sm text-[#8B8F96] leading-relaxed pt-1">{active.implementation}</p>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 space-y-3">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#2F5BEA] font-semibold">
            <Layers className="w-3.5 h-3.5" />
            <span>Technical Architecture</span>
          </div>
          <ul className="space-y-2 text-sm text-[#F4F1EA]/85 leading-relaxed">
            {active.architecture.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="text-[#2F5BEA] mt-1 text-[10px]" aria-hidden="true">
                  ■
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2 border-t border-[#F4F1EA]/8 text-xs text-[#8B8F96] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[#F4F1EA]/70 font-medium mr-1">Technologies:</span>
            {active.technologies.map((tech, idx) => (
              <span key={tech} className="inline-flex items-center gap-2">
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>{tech}</span>
              </span>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}
