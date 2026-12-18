import { EXPERIENCE_RECORDS } from '../../data/portfolioData';

export default function ExperiencePanel() {
  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#F4F1EA]/10 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold mb-1.5">
            Simulated Industry Practice
          </p>
          <h3 className="font-display text-2xl sm:text-3xl text-[#F4F1EA]">
            Experience Timeline
          </h3>
        </div>
        <p className="text-sm text-[#8B8F96] max-w-md">
          Practical UX, product design, and data analytics job simulations completed via Forage.
        </p>
      </div>

      <div className="space-y-5">
        {EXPERIENCE_RECORDS.map((exp, idx) => (
          <article
            key={exp.code}
            className="p-6 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B8F96]">
                  <span className="font-mono-num text-[#2F5BEA] font-medium">
                    0{idx + 1} · {exp.code}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>{exp.type}</span>
                </div>
                <h4 className="font-display text-xl text-[#F4F1EA]">{exp.role}</h4>
                <p className="text-sm text-[#F4F1EA]/80">{exp.organization}</p>
              </div>
              <span className="font-mono-num text-xs text-[#F4F1EA]/75 shrink-0">{exp.date}</span>
            </div>

            <ul className="space-y-2 text-sm text-[#F4F1EA]/80 leading-relaxed border-t border-[#F4F1EA]/8 pt-4">
              {exp.points.map((pt, pIdx) => (
                <li key={pIdx} className="flex items-start gap-2.5">
                  <span className="text-[#2F5BEA] mt-1.5 text-[10px]" aria-hidden="true">
                    ■
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
