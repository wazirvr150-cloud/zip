import { useState } from 'react';
import { ArrowUpRight, BookMarked, DoorOpen, FolderOpen, Layers } from 'lucide-react';
import { CASE_STUDIES, type CaseStudyEntry } from '../../data/caseStudiesData';

interface CaseStudyPavilionPanelProps {
  onOpenCaseStudy?: (slug: string) => void;
  onOpenCaseStudyIndex?: () => void;
  onWalkInside?: () => void;
}

export default function CaseStudyPavilionPanel({
  onOpenCaseStudy,
  onOpenCaseStudyIndex,
  onWalkInside,
}: CaseStudyPavilionPanelProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(CASE_STUDIES[0]?.slug || '');
  const selected: CaseStudyEntry | undefined = CASE_STUDIES.find((c) => c.slug === selectedSlug) || CASE_STUDIES[0];

  const handleOpenStudy = (slug: string) => {
    if (onOpenCaseStudy) {
      onOpenCaseStudy(slug);
    } else {
      window.history.pushState({}, '', `/case-studies/${slug}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleOpenIndex = () => {
    if (onOpenCaseStudyIndex) {
      onOpenCaseStudyIndex();
    } else {
      window.history.pushState({}, '', '/case-studies');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-[#8B8F96]">
          An architectural exhibition pavilion built to preserve standalone interactive HTML case studies in their original design, layout, and styling.
        </p>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onWalkInside && (
            <button
              type="button"
              onClick={onWalkInside}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-medium text-[#F4F1EA] transition-colors"
            >
              <DoorOpen className="w-3.5 h-3.5" />
              <span>Walk Inside Pavilion</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenIndex}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#141821] hover:bg-[#1E2431] border border-[#F4F1EA]/15 text-xs font-medium text-[#F4F1EA] transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#2F5BEA]" />
            <span>Case Study Index</span>
          </button>
        </div>
      </div>

      {CASE_STUDIES.length === 0 ? (
        <div className="rounded-xl border border-[#F4F1EA]/12 bg-[#0A0C12] p-7 sm:p-8 space-y-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#2F5BEA]/15 border border-[#2F5BEA]/40 flex items-center justify-center text-[#2F5BEA] shrink-0">
              <BookMarked className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-2xl text-[#F4F1EA]">
                Case Study Archive Ready
              </h3>
              <p className="text-sm text-[#8B8F96] leading-relaxed max-w-2xl">
                No standalone case study HTML files have been published to the archive yet. When standalone HTML case studies are supplied, each exhibition pedestal inside this pavilion links straight to its dedicated interactive viewer while preserving every stylesheet, script, and visual asset intact.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {[
              { label: 'Preservation', value: 'Full Original HTML & CSS' },
              { label: 'Routing', value: 'Standalone /case-studies/:slug' },
              { label: 'Navigation', value: 'One-Click Return to 3D World' },
            ].map((spec) => (
              <div
                key={spec.label}
                className="p-3.5 rounded-lg bg-[#0E1118] border border-[#F4F1EA]/10"
              >
                <span className="block text-[11px] uppercase tracking-wider text-[#8B8F96]">
                  {spec.label}
                </span>
                <span className="block text-sm font-medium text-[#F4F1EA] mt-1">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Pedestal Selector List */}
          <div className="md:col-span-5 space-y-2.5">
            {CASE_STUDIES.map((study, idx) => {
              const active = selected?.slug === study.slug;
              return (
                <button
                  key={study.slug}
                  type="button"
                  onClick={() => setSelectedSlug(study.slug)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#2F5BEA]/18 border-[#2F5BEA] text-[#F4F1EA]'
                      : 'bg-[#0D1016] border-[#F4F1EA]/10 text-[#8B8F96] hover:text-[#F4F1EA]'
                  }`}
                >
                  <span className="block font-mono-num text-[11px] text-[#2F5BEA]">
                    Pedestal 0{idx + 1} · {study.category}
                  </span>
                  <span className="block font-display text-lg text-[#F4F1EA] mt-0.5">
                    {study.title}
                  </span>
                  <span className="block text-xs text-[#8B8F96] mt-0.5 truncate">
                    {study.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Case Study Preview & Launch */}
          {selected && (
            <div className="md:col-span-7 rounded-xl border border-[#F4F1EA]/12 bg-[#0A0C12] p-6 space-y-5">
              <div className="space-y-1 border-b border-[#F4F1EA]/10 pb-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#8B8F96]">
                  <span className="text-[#2F5BEA] font-medium">{selected.category}</span>
                  {selected.date && <span>{selected.date}</span>}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl text-[#F4F1EA]">
                  {selected.title}
                </h3>
                <p className="text-sm text-[#8B8F96]">{selected.subtitle}</p>
              </div>

              <p className="text-sm text-[#F4F1EA]/85 leading-relaxed">{selected.summary}</p>

              {selected.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selected.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2.5 py-1 rounded-md bg-[#121620] border border-[#F4F1EA]/10 text-[#8B8F96]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenStudy(selected.slug)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-medium transition-colors"
                >
                  <Layers className="w-4 h-4" />
                  <span>Open Full Case Study</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
