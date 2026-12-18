import {
  CarFront,
  Compass,
  HelpCircle,
  LayoutGrid,
  Map,
  Play,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { WORLD_DESTINATIONS } from '../data/portfolioData';

interface PauseModalProps {
  visitedCount: number;
  onResume: () => void;
  onRestart: () => void;
  onOpenGarage: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onOpenHowToPlay: () => void;
  onViewPortfolio: () => void;
  onReturnToTitle: () => void;
}

export default function PauseModal({
  visitedCount,
  onResume,
  onRestart,
  onOpenGarage,
  onOpenMap,
  onOpenSettings,
  onOpenHowToPlay,
  onViewPortfolio,
  onReturnToTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/74"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="surface-glass w-full max-w-md rounded-2xl p-6 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="space-y-1 border-b border-[#F4F1EA]/10 pb-4">
          <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold">
            Expedition Paused
          </p>
          <h2 id="pause-title" className="font-display text-3xl text-[#F4F1EA]">
            Pause Menu
          </h2>
          <p className="text-xs text-[#8B8F96] pt-1 font-mono-num">
            {visitedCount} of {WORLD_DESTINATIONS.length} destinations discovered
          </p>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 px-4 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>Resume</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenGarage}
              className="py-2.5 px-3 rounded-xl bg-[#11151E] hover:bg-[#191F2C] border border-[#F4F1EA]/12 text-[#F4F1EA] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <CarFront className="w-4 h-4 text-[#2F5BEA]" />
              <span>Vehicle Garage</span>
            </button>

            <button
              type="button"
              onClick={onOpenMap}
              className="py-2.5 px-3 rounded-xl bg-[#11151E] hover:bg-[#191F2C] border border-[#F4F1EA]/12 text-[#F4F1EA] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Map className="w-4 h-4 text-[#2F5BEA]" />
              <span>World Map</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="py-2.5 px-3 rounded-xl bg-[#11151E] hover:bg-[#191F2C] border border-[#F4F1EA]/12 text-[#F4F1EA] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Settings className="w-4 h-4 text-[#8B8F96]" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="py-2.5 px-3 rounded-xl bg-[#11151E] hover:bg-[#191F2C] border border-[#F4F1EA]/12 text-[#F4F1EA] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-[#8B8F96]" />
              <span>Controls</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 rounded-xl bg-[#11151E] hover:bg-[#191F2C] border border-[#F4F1EA]/12 text-[#F4F1EA] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4 text-[#8B8F96]" />
            <span>Restart Expedition</span>
          </button>

          <button
            type="button"
            onClick={onViewPortfolio}
            className="w-full py-2.5 px-4 rounded-xl bg-[#11151E] hover:bg-[#191F2C] border border-[#F4F1EA]/12 text-[#F4F1EA] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            <LayoutGrid className="w-4 h-4 text-[#8B8F96]" />
            <span>Return to Portfolio</span>
          </button>

          <button
            type="button"
            onClick={onReturnToTitle}
            className="w-full py-2 px-4 rounded-xl text-xs text-[#8B8F96] hover:text-[#F4F1EA] inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Return to Title Screen</span>
          </button>
        </div>
      </div>
    </div>
  );
}
