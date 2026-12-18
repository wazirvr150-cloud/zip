import { useEffect } from 'react';
import { ArrowRight, Compass, LayoutGrid } from 'lucide-react';
import { PORTFOLIO_PROFILE } from '../data/portfolioData';

interface IntroSceneProps {
  onEnterWorld: () => void;
  onViewPortfolio: () => void;
}

export default function IntroScene({ onEnterWorld, onViewPortfolio }: IntroSceneProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onEnterWorld();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEnterWorld]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Soft left gradient scrim over live 3D winter world (zero backdrop-blur for WebGL perf) */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#08090A]/90 via-[#08090A]/52 to-transparent pointer-events-none"
        aria-hidden="true"
      />

      {/* Top identity bar */}
      <div className="relative z-10 px-6 sm:px-10 pt-7 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Bespoke inline SVG crest emblem */}
          <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="1"
              y="1"
              width="34"
              height="34"
              rx="8"
              fill="#0D1016"
              stroke="#F4F1EA"
              strokeOpacity="0.2"
            />
            <path
              d="M7 25L15.5 11L21 19.5L24.5 14.5L29 25H7Z"
              stroke="#F4F1EA"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="25.5" cy="10" r="2" fill="#2F5BEA" />
          </svg>
          <span className="font-mono-num text-xs tracking-[0.22em] text-[#8B8F96] uppercase">
            {PORTFOLIO_PROFILE.monogram}
          </span>
        </div>

        <button
          type="button"
          onClick={onViewPortfolio}
          className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0D1016]/90 hover:bg-[#161B24] border border-[#F4F1EA]/15 text-xs font-medium text-[#F4F1EA] transition-colors"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-[#2F5BEA]" />
          <span>Skip to Portfolio</span>
        </button>
      </div>

      {/* Main Focal Lockup (left third, calm negative space) */}
      <main className="relative z-10 px-6 sm:px-10 lg:px-14 max-w-2xl my-auto py-8">
        <div className="space-y-5 pointer-events-auto">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-[#2F5BEA] font-semibold">
              Interactive 3D Portfolio Expedition
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] leading-[1.08] text-[#F4F1EA] text-balance">
              {PORTFOLIO_PROFILE.fullName}
            </h1>
          </div>

          <p className="text-base sm:text-lg text-[#F4F1EA]/90 font-medium max-w-xl leading-relaxed">
            {PORTFOLIO_PROFILE.headline}
          </p>

          <p className="text-sm sm:text-[15px] text-[#8B8F96] max-w-lg leading-relaxed">
            {PORTFOLIO_PROFILE.introSummary} Drive the winter mountain circuit to discover eight destinations across identity, skills, experience, live projects, hobbies, case studies, and credentials.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <button
              type="button"
              data-start="true"
              onClick={onEnterWorld}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-semibold tracking-wide transition-colors shadow-lg focus-visible:outline-2 focus-visible:outline-[#F4F1EA]"
            >
              <Compass className="w-4 h-4" />
              <span>ENTER THE WORLD</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onViewPortfolio}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#0D1016]/90 hover:bg-[#171C26] border border-[#F4F1EA]/18 text-[#F4F1EA] text-sm font-medium tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-[#2F5BEA]"
            >
              <span>VIEW PORTFOLIO</span>
            </button>
          </div>
        </div>
      </main>

      {/* Bottom single-line control hint */}
      <div className="relative z-10 px-6 sm:px-10 pt-8 pb-6 bg-gradient-to-t from-[#08090A]/85 via-[#08090A]/45 to-transparent flex flex-wrap items-center justify-between gap-4 text-xs text-[#F4F1EA]/80">
        <p className="tracking-wide">
          WASD / Arrows Drive · Space Handbrake · Shift Boost · E Interact · Esc Pause
        </p>
        <p className="hidden sm:block text-[#F4F1EA]">
          Press Enter to start driving
        </p>
      </div>
    </div>
  );
}
