import { ArrowLeft, ArrowUpRight, BookMarked, Compass, FolderOpen } from 'lucide-react';
import { CASE_STUDIES, findCaseStudyBySlug } from '../data/caseStudiesData';

interface CaseStudyViewerProps {
  slug: string | null;
  onBackToWorld: () => void;
  onNavigateIndex: () => void;
  onSelectStudy: (slug: string) => void;
}

export default function CaseStudyViewer({
  slug,
  onBackToWorld,
  onNavigateIndex,
  onSelectStudy,
}: CaseStudyViewerProps) {
  const activeStudy = slug ? findCaseStudyBySlug(slug) : undefined;

  // Standalone HTML Case Study View (preserves original HTML/CSS/JS/assets via isolated frame)
  if (slug && activeStudy) {
    return (
      <div className="min-h-screen h-screen flex flex-col bg-[#08090A] text-[#F4F1EA]">
        <header className="h-14 px-4 sm:px-6 border-b border-[#F4F1EA]/12 bg-[#08090A] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToWorld}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-medium text-[#F4F1EA] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to 3D World</span>
            </button>
            <button
              type="button"
              onClick={onNavigateIndex}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141821] hover:bg-[#1E2431] border border-[#F4F1EA]/12 text-xs text-[#F4F1EA] transition-colors shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#2F5BEA]" />
              <span className="hidden sm:inline">Case Study Index</span>
            </button>
            <span className="text-xs text-[#8B8F96] truncate hidden md:inline">
              {activeStudy.title}
            </span>
          </div>

          <a
            href={activeStudy.htmlPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-[#8B8F96] hover:text-[#F4F1EA] transition-colors shrink-0"
          >
            <span>Open Raw Page</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </header>

        <iframe
          src={activeStudy.htmlPath}
          title={activeStudy.title}
          className="w-full flex-1 border-0 bg-white"
        />
      </div>
    );
  }

  // Case Study Index View (/case-studies or unresolved slug)
  return (
    <div className="min-h-screen bg-[#08090A] text-[#F4F1EA]">
      <header className="sticky top-0 z-20 bg-[#08090A]/95 border-b border-[#F4F1EA]/10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BookMarked className="w-5 h-5 text-[#2F5BEA]" />
            <span className="font-display text-xl text-[#F4F1EA]">Case Study Archive</span>
          </div>
          <button
            type="button"
            onClick={onBackToWorld}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-semibold text-[#F4F1EA] transition-colors"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Back to 3D World</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12 space-y-8">
        <div className="space-y-2 border-b border-[#F4F1EA]/10 pb-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#2F5BEA] font-semibold">
            Location 08 · Architectural Exhibition Index
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#F4F1EA]">
            {slug ? `Case Study “${slug}” Not Found` : 'Standalone Case Studies'}
          </h1>
          <p className="text-sm text-[#8B8F96] max-w-2xl">
            Each case study in this archive renders from its own preserved HTML, CSS, JavaScript, and local visual assets without flattening its original layout.
          </p>
        </div>

        {CASE_STUDIES.length === 0 ? (
          <div className="rounded-2xl border border-[#F4F1EA]/12 bg-[#0D1016] p-8 space-y-4">
            <h2 className="font-display text-2xl text-[#F4F1EA]">Archive Empty</h2>
            <p className="text-sm text-[#8B8F96] leading-relaxed max-w-xl">
              No standalone case studies have been uploaded yet. Once HTML case study folders are added to the archive registry, they will appear here automatically.
            </p>
            <button
              type="button"
              onClick={onBackToWorld}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-semibold text-[#F4F1EA] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to 3D Snow World</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CASE_STUDIES.map((study) => (
              <article
                key={study.slug}
                className="rounded-2xl border border-[#F4F1EA]/12 bg-[#0D1016] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#8B8F96]">
                    <span className="text-[#2F5BEA] font-medium">{study.category}</span>
                    {study.date && <span>{study.date}</span>}
                  </div>
                  <h2 className="font-display text-2xl text-[#F4F1EA]">{study.title}</h2>
                  <p className="text-xs text-[#F4F1EA]/70">{study.subtitle}</p>
                  <p className="text-sm text-[#8B8F96] leading-relaxed pt-1">{study.summary}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectStudy(study.slug)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-semibold text-[#F4F1EA] transition-colors"
                >
                  <span>Open Case Study</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
