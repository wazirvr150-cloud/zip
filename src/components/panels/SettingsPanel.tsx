import { CarFront, X } from 'lucide-react';
import type { GraphicsQuality } from '../../world/SnowParticles';
import type { AtmospherePreset } from '../../world/Environment';
import type { CameraDistancePreset } from '../../world/FollowCamera';
import { VEHICLE_FINISHES, type VehicleFinishId } from '../../world/CyberPickupModel';

interface SettingsPanelProps {
  quality: GraphicsQuality;
  onQualityChange: (q: GraphicsQuality) => void;
  atmosphere: AtmospherePreset;
  onAtmosphereChange: (a: AtmospherePreset) => void;
  cameraDistance: CameraDistancePreset;
  onCameraDistanceChange: (d: CameraDistancePreset) => void;
  vehicleFinish: VehicleFinishId;
  onVehicleFinishChange: (finish: VehicleFinishId) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  headlightsOn: boolean;
  onToggleHeadlights: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  onOpenGarage: () => void;
  onResetVehicle: () => void;
  onSwitchToPortfolio: () => void;
  onClose: () => void;
}

export default function SettingsPanel({
  quality,
  onQualityChange,
  atmosphere,
  onAtmosphereChange,
  cameraDistance,
  onCameraDistanceChange,
  vehicleFinish,
  onVehicleFinishChange,
  soundEnabled,
  onToggleSound,
  headlightsOn,
  onToggleHeadlights,
  snowEnabled,
  onToggleSnow,
  reducedMotion,
  onToggleReducedMotion,
  onOpenGarage,
  onResetVehicle,
  onSwitchToPortfolio,
  onClose,
}: SettingsPanelProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="surface-glass w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.15em] text-[#2F5BEA] font-semibold">
              Environment, Vehicle & Accessibility
            </p>
            <h2 id="settings-title" className="font-display text-2xl text-[#F4F1EA] mt-0.5">
              World Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="w-10 h-10 rounded-lg bg-[#141821] hover:bg-[#1E2431] border border-[#F4F1EA]/15 flex items-center justify-center text-[#F4F1EA] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Atmosphere & Time of Day Preset */}
        <div className="space-y-2">
          <span className="block text-xs uppercase tracking-wider text-[#8B8F96]">
            Winter Atmosphere
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'moonlit', label: 'Moonlit' },
                { id: 'daylight', label: 'Daylight' },
                { id: 'overcast', label: 'Overcast' },
              ] as { id: AtmospherePreset; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onAtmosphereChange(item.id)}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                  atmosphere === item.id
                    ? 'bg-[#2F5BEA] border-[#2F5BEA] text-[#F4F1EA]'
                    : 'bg-[#0D1016] border-[#F4F1EA]/12 text-[#8B8F96] hover:text-[#F4F1EA]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Cyber Pickup Exterior Finish */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="block text-xs uppercase tracking-wider text-[#8B8F96]">
              Cyber Pickup Finish
            </span>
            <button
              type="button"
              onClick={onOpenGarage}
              className="inline-flex items-center gap-1.5 text-xs text-[#2F5BEA] hover:text-[#5B82FF] font-medium transition-colors"
            >
              <CarFront className="w-3.5 h-3.5" />
              <span>Inspect in Garage</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(VEHICLE_FINISHES) as VehicleFinishId[]).map((id) => {
              const cfg = VEHICLE_FINISHES[id];
              const active = vehicleFinish === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onVehicleFinishChange(id)}
                  className={`py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-2 ${
                    active
                      ? 'bg-[#2F5BEA]/22 border-[#2F5BEA] text-[#F4F1EA]'
                      : 'bg-[#0D1016] border-[#F4F1EA]/12 text-[#8B8F96] hover:text-[#F4F1EA]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                    style={{ backgroundColor: cfg.swatchCss }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{cfg.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Follow Camera Distance */}
        <div className="space-y-2">
          <span className="block text-xs uppercase tracking-wider text-[#8B8F96]">
            Chase Camera Distance
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(['close', 'standard', 'far'] as CameraDistancePreset[]).map((dist) => (
              <button
                key={dist}
                type="button"
                onClick={() => onCameraDistanceChange(dist)}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium capitalize border transition-colors ${
                  cameraDistance === dist
                    ? 'bg-[#2F5BEA] border-[#2F5BEA] text-[#F4F1EA]'
                    : 'bg-[#0D1016] border-[#F4F1EA]/12 text-[#8B8F96] hover:text-[#F4F1EA]'
                }`}
              >
                {dist}
              </button>
            ))}
          </div>
        </div>

        {/* Graphics Quality */}
        <div className="space-y-2">
          <span className="block text-xs uppercase tracking-wider text-[#8B8F96]">
            Graphics Quality
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(['low', 'medium', 'high'] as GraphicsQuality[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => onQualityChange(level)}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium capitalize border transition-colors ${
                  quality === level
                    ? 'bg-[#2F5BEA] border-[#2F5BEA] text-[#F4F1EA]'
                    : 'bg-[#0D1016] border-[#F4F1EA]/12 text-[#8B8F96] hover:text-[#F4F1EA]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-2.5">
          {[
            {
              label: 'Ambient Sound & Engine Audio',
              value: soundEnabled,
              onToggle: onToggleSound,
            },
            {
              label: 'Vehicle Headlights',
              value: headlightsOn,
              onToggle: onToggleHeadlights,
            },
            {
              label: 'Snowfall Particles',
              value: snowEnabled,
              onToggle: onToggleSnow,
            },
            {
              label: 'Reduced Motion',
              value: reducedMotion,
              onToggle: onToggleReducedMotion,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-4 px-4 py-2.5 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10"
            >
              <span className="text-sm text-[#F4F1EA]">{item.label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={item.value}
                onClick={item.onToggle}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                  item.value
                    ? 'bg-[#2F5BEA] border-[#2F5BEA] text-[#F4F1EA]'
                    : 'bg-[#161A22] border-[#F4F1EA]/15 text-[#8B8F96]'
                }`}
              >
                {item.value ? 'On' : 'Off'}
              </button>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F1EA]/10 pt-4">
          <button
            type="button"
            onClick={() => {
              onResetVehicle();
              onClose();
            }}
            className="px-4 py-2.5 rounded-lg bg-[#141821] hover:bg-[#1D2330] border border-[#F4F1EA]/15 text-sm text-[#F4F1EA] transition-colors"
          >
            Reset Vehicle to Start
          </button>

          <button
            type="button"
            onClick={onSwitchToPortfolio}
            className="px-4 py-2.5 rounded-lg bg-[#2F5BEA]/20 hover:bg-[#2F5BEA]/30 border border-[#2F5BEA]/50 text-sm text-[#F4F1EA] transition-colors"
          >
            Switch to Portfolio View
          </button>
        </div>
      </div>
    </div>
  );
}
