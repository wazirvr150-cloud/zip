import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Map,
  Pause,
  Settings,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { PORTFOLIO_PROFILE, type DestinationId, type WorldDestination } from '../data/portfolioData';
import type { HudTelemetry } from './SnowWorld';
import { CornerMiniMap } from './MiniMap';
import type { VehicleInputState } from '../world/VehiclePhysics';

interface PortfolioHUDProps {
  telemetry: HudTelemetry;
  visitedIds: ReadonlySet<DestinationId>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onOpenMap: () => void;
  onPause: () => void;
  onInteract: (dest: WorldDestination) => void;
  onTouchInput: (key: keyof VehicleInputState, pressed: boolean) => void;
}

export default function PortfolioHUD({
  telemetry,
  visitedIds,
  soundEnabled,
  onToggleSound,
  onOpenSettings,
  onOpenMap,
  onPause,
  onInteract,
  onTouchInput,
}: PortfolioHUDProps) {
  const { nearest, distance, activeTrigger, speedKmh, boostEnergy, x, z, heading } = telemetry;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3.5 sm:p-6">
      {/* Top Row: Identity (Left) + Utility Controls (Right) */}
      <div className="flex items-start justify-between gap-2.5 sm:gap-4">
        <div className="pointer-events-auto rounded-xl bg-[#08090A]/86 border border-[#F4F1EA]/12 px-3.5 py-2.5 sm:px-4 sm:py-3 max-w-[54vw] sm:max-w-sm">
          <p className="font-display text-sm sm:text-lg leading-tight text-[#F4F1EA] truncate">
            {PORTFOLIO_PROFILE.fullName}
          </p>
          <p className="text-[11px] sm:text-xs text-[#8B8F96] mt-0.5 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#2F5BEA] shrink-0" />
            <span className="truncate">
              {activeTrigger
                ? `Arrived: ${activeTrigger.name}`
                : `Nearest: ${nearest.name}`}
            </span>
          </p>
        </div>

        {/* Single-row utility buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSound();
            }}
            aria-label={soundEnabled ? 'Mute Audio' : 'Enable Audio'}
            className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-[#08090A]/86 hover:bg-[#141821] border border-[#F4F1EA]/14 text-xs font-medium text-[#F4F1EA] inline-flex items-center gap-1.5 transition-colors"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#2F5BEA]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#8B8F96]" />
            )}
            <span className="hidden md:inline">{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            aria-label="Open Settings"
            className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-[#08090A]/86 hover:bg-[#141821] border border-[#F4F1EA]/14 text-xs font-medium text-[#F4F1EA] inline-flex items-center gap-1.5 transition-colors"
          >
            <Settings className="w-4 h-4 text-[#8B8F96]" />
            <span className="hidden md:inline">Settings</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            aria-label="Open Map"
            className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-[#08090A]/86 hover:bg-[#141821] border border-[#F4F1EA]/14 text-xs font-medium text-[#F4F1EA] inline-flex items-center gap-1.5 transition-colors"
          >
            <Map className="w-4 h-4 text-[#2F5BEA]" />
            <span className="hidden md:inline">Map</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause"
            className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-[#08090A]/86 hover:bg-[#141821] border border-[#F4F1EA]/14 text-xs font-medium text-[#F4F1EA] inline-flex items-center gap-1.5 transition-colors"
          >
            <Pause className="w-4 h-4 text-[#8B8F96]" />
            <span className="hidden md:inline">Pause</span>
          </button>
        </div>
      </div>

      {/* Mobile-only centered proximity prompt above pedals (zero clipping) */}
      <div className="flex flex-col gap-2.5">
        <div className="flex md:hidden justify-center">
          {activeTrigger ? (
            <button
              type="button"
              onClick={() => onInteract(activeTrigger)}
              className="pointer-events-auto px-4 py-2 rounded-xl bg-[#2F5BEA] active:bg-[#3A68F7] text-[#F4F1EA] text-xs font-semibold shadow-lg transition-colors"
            >
              Tap to Explore {activeTrigger.name}
            </button>
          ) : (
            <div className="rounded-lg bg-[#08090A]/82 border border-[#F4F1EA]/10 px-3 py-1.5 text-[11px] text-[#8B8F96]">
              <span>
                {nearest.order} · {nearest.name}
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono-num text-[#F4F1EA] tabular-nums">{distance} m</span>
            </div>
          )}
        </div>

        {/* Bottom Row: Controls / Touch Pads (Left) + Destination Prompt & MiniMap / Pedals (Right) */}
        <div className="flex items-end justify-between gap-3">
          {/* Bottom-left: Touch Steering + Speedometer */}
          <div className="space-y-2">
            <div className="pointer-events-auto flex md:hidden items-center gap-2">
              <button
                type="button"
                aria-label="Steer Left"
                onPointerDown={() => onTouchInput('left', true)}
                onPointerUp={() => onTouchInput('left', false)}
                onPointerLeave={() => onTouchInput('left', false)}
                onPointerCancel={() => onTouchInput('left', false)}
                className="w-12 h-12 rounded-xl bg-[#08090A]/90 active:bg-[#2F5BEA] border border-[#F4F1EA]/20 flex items-center justify-center text-[#F4F1EA] select-none touch-none"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Steer Right"
                onPointerDown={() => onTouchInput('right', true)}
                onPointerUp={() => onTouchInput('right', false)}
                onPointerLeave={() => onTouchInput('right', false)}
                onPointerCancel={() => onTouchInput('right', false)}
                className="w-12 h-12 rounded-xl bg-[#08090A]/90 active:bg-[#2F5BEA] border border-[#F4F1EA]/20 flex items-center justify-center text-[#F4F1EA] select-none touch-none"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-[#08090A]/86 border border-[#F4F1EA]/12 px-3.5 py-2 sm:px-4 sm:py-2.5 flex items-center gap-3 sm:gap-4">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-num text-lg sm:text-xl font-semibold text-[#F4F1EA] tabular-nums">
                  {speedKmh}
                </span>
                <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-[#8B8F96]">
                  km/h
                </span>
              </div>
              <div className="h-4 sm:h-5 w-px bg-[#F4F1EA]/12" aria-hidden="true" />
              <div className="hidden md:block text-xs text-[#8B8F96] whitespace-nowrap">
                WASD Drive · Space Brake · Shift Boost · E Enter
              </div>
              <div className="w-12 sm:w-14 h-1.5 rounded-full bg-[#191E28] overflow-hidden" title="Boost Reserve">
                <div
                  className="h-full bg-[#2F5BEA] transition-all duration-150"
                  style={{ width: `${Math.round(boostEnergy * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Bottom-right: Mobile Pedals OR Desktop Destination + MiniMap */}
          <div className="flex items-end gap-3 shrink-0">
            <div className="pointer-events-auto flex md:hidden flex-col items-end gap-2">
              <button
                type="button"
                aria-label="Boost"
                onPointerDown={() => {
                  onTouchInput('forward', true);
                  onTouchInput('boost', true);
                }}
                onPointerUp={() => {
                  onTouchInput('forward', false);
                  onTouchInput('boost', false);
                }}
                onPointerLeave={() => {
                  onTouchInput('forward', false);
                  onTouchInput('boost', false);
                }}
                onPointerCancel={() => {
                  onTouchInput('forward', false);
                  onTouchInput('boost', false);
                }}
                className="w-12 h-11 rounded-xl bg-[#2F5BEA]/85 active:bg-[#2F5BEA] border border-[#F4F1EA]/20 flex items-center justify-center text-[#F4F1EA] select-none touch-none"
              >
                <Zap className="w-4 h-4" />
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Brake or Reverse"
                  onPointerDown={() => onTouchInput('backward', true)}
                  onPointerUp={() => onTouchInput('backward', false)}
                  onPointerLeave={() => onTouchInput('backward', false)}
                  onPointerCancel={() => onTouchInput('backward', false)}
                  className="w-12 h-12 rounded-xl bg-[#08090A]/90 active:bg-red-700 border border-[#F4F1EA]/20 flex items-center justify-center text-[#F4F1EA] select-none touch-none"
                >
                  <ArrowDown className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Accelerate"
                  onPointerDown={() => onTouchInput('forward', true)}
                  onPointerUp={() => onTouchInput('forward', false)}
                  onPointerLeave={() => onTouchInput('forward', false)}
                  onPointerCancel={() => onTouchInput('forward', false)}
                  className="w-12 h-12 rounded-xl bg-[#2F5BEA] active:bg-[#3A68F7] border border-[#F4F1EA]/20 flex items-center justify-center text-[#F4F1EA] select-none touch-none"
                >
                  <ArrowUp className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="hidden md:flex flex-col items-end gap-2.5">
              {activeTrigger ? (
                <button
                  type="button"
                  data-testid="interact-prompt"
                  onClick={() => onInteract(activeTrigger)}
                  className="pointer-events-auto px-4 py-2.5 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-medium shadow-lg transition-colors flex items-center gap-2.5"
                >
                  <span className="px-1.5 py-0.5 rounded bg-[#08090A]/35 font-mono-num text-xs">
                    E
                  </span>
                  <span>Explore {activeTrigger.name}</span>
                </button>
              ) : (
                <div className="rounded-xl bg-[#08090A]/86 border border-[#F4F1EA]/12 px-3.5 py-2 text-right">
                  <span className="block text-[11px] text-[#8B8F96]">
                    {nearest.order} · {nearest.name}
                  </span>
                  <span className="font-mono-num text-xs text-[#F4F1EA] tabular-nums">
                    {distance} m away
                  </span>
                </div>
              )}

              <CornerMiniMap
                vehicleX={x}
                vehicleZ={z}
                heading={heading}
                visitedIds={visitedIds}
                nearestId={nearest.id}
                onOpenFullMap={onOpenMap}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
