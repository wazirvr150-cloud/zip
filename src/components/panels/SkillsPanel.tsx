import { SKILL_GROUPS } from '../../data/portfolioData';

export default function SkillsPanel() {
  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#F4F1EA]/10 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold mb-1.5">
            Engineering & Design Stack
          </p>
          <h3 className="font-display text-2xl sm:text-3xl text-[#F4F1EA]">
            Architectural Capabilities
          </h3>
        </div>
        <p className="text-sm text-[#8B8F96] max-w-md">
          Core competencies spanning frontend systems, interface research, data diagnostics, and accessible web architecture.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {SKILL_GROUPS.map((group) => (
          <section
            key={group.id}
            className="p-6 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 space-y-5"
          >
            <div className="flex items-baseline justify-between gap-3 border-b border-[#F4F1EA]/8 pb-3">
              <div>
                <span className="font-mono-num text-xs text-[#2F5BEA] mr-2">{group.index}.</span>
                <h4 className="inline font-display text-xl text-[#F4F1EA]">{group.category}</h4>
              </div>
              <span className="text-xs text-[#8B8F96]">{group.focus}</span>
            </div>

            <div className="space-y-4">
              {group.skills.map((skill) => (
                <div key={skill.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#F4F1EA]/90 font-medium">{skill.name}</span>
                    <span className="font-mono-num text-xs text-[#8B8F96] tabular-nums">
                      {skill.level}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#1A1F29] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2F5BEA] transition-all duration-500"
                      style={{ width: `${skill.level}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
