import { useEffect } from 'react';
import {
  ArrowRight,
  CarFront,
  Compass,
  HelpCircle,
  LayoutGrid,
  Play,
  Settings,
} from 'lucide-react';
import { PORTFOLIO_PROFILE, WORLD_DESTINATIONS } from '../data/portfolioData';
import type { SavedExpeditionState } from '../utils/saveProgress';

interface IntroSceneProps {
  savedProgress: SavedExpeditionState | null;
  modalOpen: boolean;
  onNewExpedition: () => void;
  onContinue: () => void;
  onOpenGarage: () => void;
  onViewPortfolio: () => void;
  onOpenSettings: () => void;
  onOpenHowToPlay: () => void;
}

export default function IntroScene({
  savedProgress,
  modalOpen,
  onNewExpedition,
  onContinue,
  onOpenGarage,
  onViewPortfolio,
  onOpenSettings,
  onOpenHowToPlay,
}: IntroSceneProps) {
  useEffect(() => {
    if (modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (savedProgress) onContinue();
        else onNewExpedition();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, onContinue, onNewExpedition, savedProgress]);

  const savedCount = savedProgress?.visitedIds.length ?? 0;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Left gradient scrim preserving live 3D Cybertruck & alpine backdrop on the right */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#08090A]/92 via-[#08090A]/54 to-transparent pointer-events-none"
        aria-hidden="true"
      />

      {/* Top identity bar */}
      <div className="relative z-10 px-6 sm:px-10 pt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* Bespoke inline SVG alpine crest emblem */}
          <svg
            width="38"
            height="38"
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
              strokeOpacity="0.22"
            />
            <path
              d="M7 25L15.5 11L21 19.5L24.5 14.5L29 25H7Z"
              stroke="#F4F1EA"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="25.5" cy="10" r="2" fill="#2F5BEA" />
          </svg>
          <div>
            <span className="block font-mono-num text-xs tracking-[0.22em] text-[#F4F1EA] uppercase">
              {PORTFOLIO_PROFILE.monogram}
            </span>
            <span className="block text-[11px] text-[#8B8F96] truncate">
              {PORTFOLIO_PROFILE.fullName}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onViewPortfolio}
          className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0D1016]/90 hover:bg-[#161B24] border border-[#F4F1EA]/15 text-xs font-medium text-[#F4F1EA] transition-colors"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-[#2F5BEA]" />
          <span>PORTFOLIO</span>
        </button>
      </div>

      {/* Main Game Title Lockup (left third, calm negative space) */}
      <main className="relative z-10 px-6 sm:px-10 lg:px-14 max-w-xl my-auto py-6">
        <div className="space-y-5 pointer-events-auto">
          <div className="space-y-1.5">
            <p className="font-mono-num text-xs uppercase tracking-[0.24em] text-[#2F5BEA] font-semibold">
              VARUN&apos;S EXPEDITION
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] leading-[1.04] tracking-tight text-[#F4F1EA]">
              WINTER WORLD
            </h1>
            <p className="text-sm sm:text-base text-[#F4F1EA]/88 font-medium pt-1">
              {PORTFOLIO_PROFILE.headline}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-[#8B8F96] max-w-md leading-relaxed">
            Explore eight alpine destinations across code, UI/UX craft, live builds, creative writing, and music studio interiors in an electric pickup.
          </p>

          {/* Primary Menu Actions */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              {savedProgress ? (
                <>
                  <button
                    type="button"
                    data-start="true"
                    onClick={onContinue}
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-semibold tracking-wide transition-colors shadow-lg focus-visible:outline-2 focus-visible:outline-[#F4F1EA]"
                  >
                    <Play className="w-4 h-4" />
                    <span>
                      CONTINUE ({savedCount}/{WORLD_DESTINATIONS.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onNewExpedition}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#0D1016]/90 hover:bg-[#171C26] border border-[#F4F1EA]/18 text-[#F4F1EA] text-sm font-medium tracking-wide transition-colors"
                  >
                    <Compass className="w-4 h-4 text-[#2F5BEA]" />
                    <span>NEW EXPEDITION</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    data-start="true"
                    onClick={onNewExpedition}
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-semibold tracking-wide transition-colors shadow-lg focus-visible:outline-2 focus-visible:outline-[#F4F1EA]"
                  >
                    <Compass className="w-4 h-4" />
                    <span>NEW EXPEDITION</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled
                    aria-label="Continue (no saved expedition yet)"
                    className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl bg-[#0D1016]/65 border border-[#F4F1EA]/10 text-[#8B8F96]/60 text-sm font-medium cursor-not-allowed"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>CONTINUE</span>
                  </button>
                </>
              )}
            </div>

            {/* Secondary Game Options */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenGarage}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D1016]/88 hover:bg-[#171C26] border border-[#F4F1EA]/15 text-xs font-medium text-[#F4F1EA] transition-colors"
              >
                <CarFront className="w-3.5 h-3.5 text-[#2F5BEA]" />
                <span>VEHICLE GARAGE</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D1016]/88 hover:bg-[#171C26] border border-[#F4F1EA]/15 text-xs font-medium text-[#F4F1EA] transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-[#8B8F96]" />
                <span>SETTINGS</span>
              </button>

              <button
                type="button"
                onClick={onOpenHowToPlay}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D1016]/88 hover:bg-[#171C26] border border-[#F4F1EA]/15 text-xs font-medium text-[#F4F1EA] transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#8B8F96]" />
                <span>HOW TO PLAY</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Single flat bottom control line */}
      <div className="relative z-10 px-6 sm:px-10 pt-8 pb-5 bg-gradient-to-t from-[#08090A]/85 via-[#08090A]/40 to-transparent flex flex-wrap items-center justify-between gap-4 text-xs text-[#F4F1EA]/80">
        <p className="tracking-wide">
          WASD / Arrows Drive · Space Brake · Shift Boost · E Exhibit · F Walk Inside · Esc Pause
        </p>
        <p className="hidden sm:block text-[#F4F1EA]">
          {savedProgress ? 'Press Enter to continue expedition' : 'Press Enter to start driving'}
        </p>
      </div>
    </div>
  );
}
