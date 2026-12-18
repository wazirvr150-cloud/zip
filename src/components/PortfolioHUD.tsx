import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  DoorOpen,
  Map,
  Pause,
  Settings,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  PORTFOLIO_PROFILE,
  WORLD_DESTINATIONS,
  type DestinationId,
  type WorldDestination,
} from '../data/portfolioData';
import type { HudTelemetry } from './SnowWorld';
import { CornerMiniMap } from './MiniMap';
import type { VehicleInputState } from '../world/VehiclePhysics';

interface PortfolioHUDProps {
  telemetry: HudTelemetry;
  visitedIds: ReadonlySet<DestinationId>;
  soundEnabled: boolean;
  discoveryToast: WorldDestination | null;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onOpenMap: () => void;
  onPause: () => void;
  onInteract: (dest: WorldDestination) => void;
  onEnterInterior: (dest: WorldDestination) => void;
  onTouchInput: (key: keyof VehicleInputState, pressed: boolean) => void;
}

const SURFACE_LABEL: Record<HudTelemetry['surface'], string> = {
  asphalt: 'ASPHALT',
  ice: 'ICE',
  snow: 'SNOW',
};

export default function PortfolioHUD({
  telemetry,
  visitedIds,
  soundEnabled,
  discoveryToast,
  onToggleSound,
  onOpenSettings,
  onOpenMap,
  onPause,
  onInteract,
  onEnterInterior,
  onTouchInput,
}: PortfolioHUDProps) {
  const {
    nearest,
    distance,
    activeTrigger,
    canEnterInterior,
    speedKmh,
    boostEnergy,
    gear,
    surface,
    isBoosting,
    isBraking,
    x,
    z,
    heading,
  } = telemetry;

  const nextObjective =
    WORLD_DESTINATIONS.find((d) => !visitedIds.has(d.id)) || WORLD_DESTINATIONS[0];

  const vehicleStatus = isBoosting
    ? 'BOOST'
    : isBraking
      ? 'BRAKE'
      : surface === 'ice' && speedKmh > 12
        ? 'ICE GLIDE'
        : gear === 'P'
          ? 'PARKED'
          : 'CRUISE';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3.5 sm:p-5">
      {/* Top Row: Location & Mission (Left) + Utility Controls (Right) */}
      <div className="flex items-start justify-between gap-2.5 sm:gap-4">
        <div className="pointer-events-auto rounded-xl bg-[#08090A]/86 border border-[#F4F1EA]/14 px-3.5 py-2.5 sm:px-4 sm:py-3 max-w-[58vw] sm:max-w-sm">
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-sm sm:text-base leading-tight text-[#F4F1EA] truncate">
              {PORTFOLIO_PROFILE.fullName}
            </p>
            <span className="hidden sm:inline font-mono-num text-[11px] text-[#2F5BEA] font-semibold shrink-0">
              {visitedIds.size}/{WORLD_DESTINATIONS.length}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-[#F4F1EA]/85 mt-0.5 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#2F5BEA] shrink-0" />
            <span className="truncate">
              {activeTrigger ? `Zone: ${activeTrigger.name}` : `Near ${nearest.name}`}
            </span>
          </p>
          <p className="hidden sm:block text-[11px] text-[#8B8F96] mt-0.5 truncate">
            Objective: {nextObjective.order} {nextObjective.name}
          </p>
        </div>

        {/* Discovery Toast Banner (Top Center) */}
        {discoveryToast && (
          <div
            role="status"
            className="hidden lg:flex items-center gap-2.5 rounded-xl bg-[#0D1016]/94 border border-[#2F5BEA]/60 px-4 py-2 shadow-lg"
          >
            <span className="w-2 h-2 rounded-full bg-[#2F5BEA]" />
            <span className="text-xs font-medium text-[#F4F1EA]">
              Discovered {discoveryToast.order} · {discoveryToast.name}
            </span>
          </div>
        )}

        {/* Top-Right Compact Utility Bar */}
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
            <span className="hidden md:inline">{soundEnabled ? 'Sound' : 'Muted'}</span>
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

      {/* Bottom HUD Cluster */}
      <div className="flex flex-col gap-2">
        {/* Mobile-only centered interaction bar above pedals */}
        <div className="flex md:hidden flex-wrap justify-center gap-2">
          {activeTrigger ? (
            <>
              <button
                type="button"
                onClick={() => onInteract(activeTrigger)}
                className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#2F5BEA] active:bg-[#3A68F7] text-[#F4F1EA] text-xs font-semibold shadow-lg transition-colors"
              >
                Explore {activeTrigger.name}
              </button>
              {canEnterInterior && (
                <button
                  type="button"
                  onClick={() => onEnterInterior(activeTrigger)}
                  className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#141821] border border-[#F4F1EA]/25 text-[#F4F1EA] text-xs font-semibold shadow-lg inline-flex items-center gap-1.5"
                >
                  <DoorOpen className="w-3.5 h-3.5 text-[#2F5BEA]" />
                  <span>Walk Inside</span>
                </button>
              )}
            </>
          ) : (
            <div className="rounded-lg bg-[#08090A]/84 border border-[#F4F1EA]/10 px-3 py-1.5 text-[11px] text-[#8B8F96]">
              <span>
                {nearest.order} · {nearest.name}
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono-num text-[#F4F1EA] tabular-nums">{distance} m</span>
            </div>
          )}
        </div>

        {/* Bottom 3-Zone Row: Controls/Touch (Left) | Digital Gauge Cluster (Center) | MiniMap/Pedals (Right) */}
        <div className="flex items-end justify-between gap-3">
          {/* Bottom-Left: Touch Steering (Mobile) + Desktop Control Hint / Active Interaction Prompt */}
          <div className="space-y-2 min-w-0">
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

            {/* Mobile compact telemetry bar */}
            <div className="flex md:hidden items-center gap-2.5 rounded-xl bg-[#08090A]/88 border border-[#F4F1EA]/12 px-3 py-2">
              <span className="font-mono-num text-sm font-bold text-[#2F5BEA] w-4 text-center">
                {gear}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-mono-num text-base font-semibold text-[#F4F1EA] tabular-nums">
                  {speedKmh}
                </span>
                <span className="text-[10px] uppercase text-[#8B8F96]">km/h</span>
              </div>
              <span className="text-[10px] font-mono-num text-[#8B8F96] border-l border-[#F4F1EA]/12 pl-2">
                {SURFACE_LABEL[surface]}
              </span>
            </div>

            {/* Desktop bottom-left interaction & controls bar */}
            <div className="hidden md:flex flex-col items-start gap-2">
              {activeTrigger && (
                <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="interact-prompt"
                    onClick={() => onInteract(activeTrigger)}
                    className="px-3.5 py-2 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-xs font-semibold shadow-lg transition-colors flex items-center gap-2"
                  >
                    <span className="px-1.5 py-0.5 rounded bg-[#08090A]/35 font-mono-num text-[11px]">
                      E
                    </span>
                    <span>Explore {activeTrigger.name}</span>
                  </button>

                  {canEnterInterior && (
                    <button
                      type="button"
                      data-testid="enter-interior-prompt"
                      onClick={() => onEnterInterior(activeTrigger)}
                      className="px-3.5 py-2 rounded-xl bg-[#0D1016]/94 hover:bg-[#191F2C] border border-[#F4F1EA]/24 text-[#F4F1EA] text-xs font-semibold shadow-lg transition-colors flex items-center gap-2"
                    >
                      <span className="px-1.5 py-0.5 rounded bg-[#2F5BEA]/30 font-mono-num text-[11px] text-[#F4F1EA]">
                        F
                      </span>
                      <DoorOpen className="w-3.5 h-3.5 text-[#2F5BEA]" />
                      <span>Walk Inside</span>
                    </button>
                  )}
                </div>
              )}

              <div className="rounded-xl bg-[#08090A]/84 border border-[#F4F1EA]/12 px-3.5 py-2 text-[11px] text-[#8B8F96] whitespace-nowrap">
                WASD Drive · Space Brake · Shift Boost · Drag Orbit · Esc Pause
              </div>
            </div>
          </div>

          {/* Bottom-Center: Digital Speedometer, Gear (P/R/N/D), Boost Meter, Surface & Status */}
          <div
            data-testid="vehicle-gauge-cluster"
            className="hidden md:flex items-center gap-4 rounded-2xl bg-[#08090A]/88 border border-[#F4F1EA]/15 px-5 py-2.5 shadow-lg"
          >
            {/* Gear Badge */}
            <div className="flex flex-col items-center justify-center w-8">
              <span className="text-[9px] uppercase tracking-wider text-[#8B8F96]">Gear</span>
              <span
                data-testid="hud-gear"
                className={`font-mono-num text-lg font-bold leading-none mt-0.5 ${
                  gear === 'R'
                    ? 'text-amber-400'
                    : gear === 'P'
                      ? 'text-[#8B8F96]'
                      : 'text-[#2F5BEA]'
                }`}
              >
                {gear}
              </span>
            </div>

            <div className="h-7 w-px bg-[#F4F1EA]/12" aria-hidden="true" />

            {/* Speedometer */}
            <div className="flex items-baseline gap-1.5 min-w-[74px] justify-center">
              <span
                data-testid="hud-speed"
                className="font-mono-num text-2xl font-semibold text-[#F4F1EA] tabular-nums leading-none"
              >
                {speedKmh}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#8B8F96]">km/h</span>
            </div>

            <div className="h-7 w-px bg-[#F4F1EA]/12" aria-hidden="true" />

            {/* Boost Reserve + Surface & Status */}
            <div className="flex flex-col gap-1 min-w-[126px]">
              <div className="flex items-center justify-between text-[10px] font-mono-num">
                <span data-testid="hud-surface" className="text-[#F4F1EA] font-medium">
                  {SURFACE_LABEL[surface]}
                </span>
                <span className="text-[#8B8F96]">{vehicleStatus}</span>
              </div>
              <div
                className="w-full h-1.5 rounded-full bg-[#191E28] overflow-hidden"
                title="Dual-Motor Boost Reserve"
              >
                <div
                  className="h-full bg-[#2F5BEA] transition-all duration-150"
                  style={{ width: `${Math.round(boostEnergy * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Bottom-Right: Mobile Pedals OR Desktop Next Destination + MiniMap */}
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

            <div className="hidden md:flex flex-col items-end gap-2">
              <div className="rounded-xl bg-[#08090A]/86 border border-[#F4F1EA]/12 px-3.5 py-2 text-right">
                <span className="block text-[11px] text-[#8B8F96]">
                  {nearest.order} · {nearest.name}
                </span>
                <span className="font-mono-num text-xs text-[#F4F1EA] tabular-nums">
                  {distance} m away
                </span>
              </div>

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
