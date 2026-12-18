import { Award, ExternalLink, GraduationCap } from 'lucide-react';
import { CERTIFICATIONS, PORTFOLIO_PROFILE } from '../../data/portfolioData';

export default function CredentialsPanel() {
  const { academic, highlights } = PORTFOLIO_PROFILE;

  return (
    <div className="space-y-8">
      {/* Academic Background */}
      <section className="p-6 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-[#2F5BEA] font-semibold">
              <GraduationCap className="w-4 h-4" />
              <span>Academic Background</span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl text-[#F4F1EA]">
              {academic.institution}
            </h3>
            <p className="text-base text-[#F4F1EA]/90 font-medium">{academic.degree}</p>
            <p className="text-sm text-[#8B8F96]">{academic.locationAndDates}</p>
          </div>

          <div className="px-4 py-3 rounded-lg bg-[#131720] border border-[#2F5BEA]/35 shrink-0">
            <span className="block text-[11px] uppercase tracking-wider text-[#8B8F96]">CGPA</span>
            <span className="font-mono-num text-lg font-semibold text-[#F4F1EA] tabular-nums">
              {academic.cgpa}
            </span>
          </div>
        </div>

        <div className="border-t border-[#F4F1EA]/8 pt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#F4F1EA]/80">
          <span className="text-xs uppercase tracking-wider text-[#8B8F96] mr-1">
            Core Curriculum:
          </span>
          {academic.curriculum.map((course, idx) => (
            <span key={course} className="inline-flex items-center gap-3">
              {idx > 0 && <span aria-hidden="true" className="text-[#8B8F96]">·</span>}
              <span>{course}</span>
            </span>
          ))}
        </div>
      </section>

      {/* Certifications */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-[#2F5BEA] font-semibold">
          <Award className="w-4 h-4" />
          <span>Verified Milestones & Certifications</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CERTIFICATIONS.map((cert) => (
            <div
              key={`${cert.title}-${cert.provider}`}
              className="p-5 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-[#8B8F96]">
                  <span>{cert.category}</span>
                  <span className="font-mono-num tabular-nums">{cert.date}</span>
                </div>
                <h4 className="font-display text-xl text-[#F4F1EA]">{cert.title}</h4>
                <p className="text-sm text-[#F4F1EA]/75">{cert.provider}</p>
              </div>

              {cert.verifyUrl ? (
                <a
                  href={cert.verifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F5BEA] hover:text-[#668BFF] transition-colors w-fit"
                >
                  <span>Verify Provider</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs text-[#8B8F96]">Completed {cert.date}</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Community & Highlights */}
      <section className="space-y-4">
        <p className="text-xs uppercase tracking-[0.15em] text-[#8B8F96] font-semibold">
          Community & Highlights
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {highlights.map((item) => (
            <div
              key={item.index}
              className="p-5 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 space-y-2"
            >
              <span className="font-mono-num text-xs text-[#2F5BEA]">{item.index}</span>
              <h4 className="font-display text-lg text-[#F4F1EA]">{item.title}</h4>
              <p className="text-xs text-[#8B8F96] leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
