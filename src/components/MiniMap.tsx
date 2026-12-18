import { Check, MapPin, Navigation, X } from 'lucide-react';
import { WORLD_DESTINATIONS, type DestinationId } from '../data/portfolioData';

interface MiniMapProps {
  vehicleX: number;
  vehicleZ: number;
  heading: number;
  visitedIds: ReadonlySet<DestinationId>;
  nearestId: DestinationId;
  expanded: boolean;
  onToggleExpand: () => void;
  onDriveTo: (id: DestinationId) => void;
  onOpenSection: (id: DestinationId) => void;
}

const MAP_SPAN = 160; // -80 .. +80 world units mapped cleanly inside 100x100 SVG

const SHORT_MAP_LABELS: Record<DestinationId, { label: string; dx: number; dy: number }> = {
  identity: { label: '01 Identity', dx: 1.5, dy: 7.4 },
  skills: { label: '02 Skills', dx: -1.5, dy: -5.2 },
  experience: { label: '03 Experience', dx: 0, dy: -5.2 },
  projects: { label: '04 Projects', dx: 4, dy: -4.8 },
  credentials: { label: '05 Observatory', dx: -2.5, dy: 7.2 },
  contact: { label: '06 Contact', dx: 3, dy: 7.0 },
  hobbies: { label: '07 Hobbies', dx: 0, dy: -5.4 },
  'case-studies': { label: '08 Case Studies', dx: -3, dy: 7.2 },
};

function worldToMap(x: number, z: number): { mx: number; my: number } {
  const mx = ((x + MAP_SPAN / 2) / MAP_SPAN) * 100;
  const my = ((z + MAP_SPAN / 2) / MAP_SPAN) * 100;
  return {
    mx: Math.max(9, Math.min(91, mx)),
    my: Math.max(9, Math.min(91, my)),
  };
}

export function CornerMiniMap({
  vehicleX,
  vehicleZ,
  heading,
  visitedIds,
  nearestId,
  onOpenFullMap,
}: {
  vehicleX: number;
  vehicleZ: number;
  heading: number;
  visitedIds: ReadonlySet<DestinationId>;
  nearestId: DestinationId;
  onOpenFullMap: () => void;
}) {
  const veh = worldToMap(vehicleX, vehicleZ);
  const headingDeg = (-heading * 180) / Math.PI;

  return (
    <button
      type="button"
      onClick={onOpenFullMap}
      aria-label="Open World Map and Quick Navigation"
      className="pointer-events-auto hidden md:block group relative w-36 h-36 rounded-xl bg-[#08090A]/88 border border-[#F4F1EA]/15 hover:border-[#2F5BEA]/65 p-2 transition-colors overflow-hidden text-left"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <ellipse
          cx="55"
          cy="47.5"
          rx="11.9"
          ry="8.8"
          fill="#142235"
          stroke="#2F5BEA"
          strokeOpacity="0.28"
          strokeWidth="0.7"
        />
        <circle
          cx="50"
          cy="50"
          r="27"
          fill="none"
          stroke="#8B8F96"
          strokeOpacity="0.25"
          strokeWidth="1.4"
          strokeDasharray="2 2"
        />
        <path
          d="M 30 52 Q 40 46.8 28 41.8"
          fill="none"
          stroke="#8B8F96"
          strokeOpacity="0.22"
          strokeWidth="1.1"
          strokeDasharray="1.5 1.5"
        />

        {WORLD_DESTINATIONS.map((dest) => {
          const p = worldToMap(dest.x, dest.z);
          const visited = visitedIds.has(dest.id);
          const isNearest = dest.id === nearestId;
          return (
            <g key={dest.id}>
              {isNearest && (
                <circle
                  cx={p.mx}
                  cy={p.my}
                  r="4"
                  fill="none"
                  stroke="#F4F1EA"
                  strokeOpacity="0.55"
                  strokeWidth="0.7"
                />
              )}
              <circle
                cx={p.mx}
                cy={p.my}
                r="2.2"
                fill={visited ? '#8B8F96' : '#2F5BEA'}
                stroke="#08090A"
                strokeWidth="0.7"
              />
            </g>
          );
        })}

        <g transform={`translate(${veh.mx}, ${veh.my}) rotate(${headingDeg})`}>
          <polygon points="0,-4 2.8,3 0,1.6 -2.8,3" fill="#F4F1EA" />
        </g>
      </svg>

      <span className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[10px] text-[#8B8F96] group-hover:text-[#F4F1EA]">
        <span>Map [M]</span>
        <span className="font-mono-num tabular-nums">
          {visitedIds.size}/{WORLD_DESTINATIONS.length}
        </span>
      </span>
    </button>
  );
}

export default function MiniMap({
  vehicleX,
  vehicleZ,
  heading,
  visitedIds,
  nearestId,
  expanded,
  onToggleExpand,
  onDriveTo,
  onOpenSection,
}: MiniMapProps) {
  if (!expanded) return null;

  const veh = worldToMap(vehicleX, vehicleZ);
  const headingDeg = (-heading * 180) / Math.PI;
  const nextObjective =
    WORLD_DESTINATIONS.find((d) => !visitedIds.has(d.id)) || WORLD_DESTINATIONS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-map-title"
    >
      <div className="surface-glass w-full max-w-5xl rounded-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold">
              World Navigation · {visitedIds.size} of {WORLD_DESTINATIONS.length} Explored
            </p>
            <h2 id="world-map-title" className="font-display text-2xl sm:text-3xl text-[#F4F1EA] mt-0.5">
              Alpine Circuit & Quick Travel
            </h2>
          </div>
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label="Close World Map"
            className="w-10 h-10 rounded-lg bg-[#141821] hover:bg-[#1E2431] border border-[#F4F1EA]/15 flex items-center justify-center text-[#F4F1EA] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Map Canvas */}
          <div className="lg:col-span-5 rounded-xl bg-[#090C12] border border-[#F4F1EA]/12 p-4 space-y-3">
            <svg viewBox="0 0 100 100" className="w-full aspect-square">
              <circle cx="50" cy="50" r="44" fill="none" stroke="#8B8F96" strokeOpacity="0.1" strokeWidth="0.6" />
              <ellipse cx="55" cy="47.5" rx="11.9" ry="8.8" fill="#142235" stroke="#2F5BEA" strokeOpacity="0.32" strokeWidth="0.7" />
              <text x="55" y="48.5" textAnchor="middle" fill="#8B8F96" fontSize="2.6">
                Frozen Lake
              </text>

              <circle cx="50" cy="50" r="27" fill="none" stroke="#8B8F96" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="2.5 2" />
              <path
                d="M 30 52 Q 40 46.8 28 41.8"
                fill="none"
                stroke="#8B8F96"
                strokeOpacity="0.25"
                strokeWidth="1.2"
                strokeDasharray="1.8 1.6"
              />

              {WORLD_DESTINATIONS.map((dest) => {
                const p = worldToMap(dest.x, dest.z);
                const visited = visitedIds.has(dest.id);
                const isObjective = dest.id === nextObjective.id;
                const cfg = SHORT_MAP_LABELS[dest.id];
                return (
                  <g
                    key={dest.id}
                    className="cursor-pointer"
                    onClick={() => onDriveTo(dest.id)}
                  >
                    {isObjective && (
                      <circle
                        cx={p.mx}
                        cy={p.my}
                        r="4.5"
                        fill="none"
                        stroke="#F4F1EA"
                        strokeOpacity="0.6"
                        strokeWidth="0.7"
                      />
                    )}
                    <circle
                      cx={p.mx}
                      cy={p.my}
                      r="2.8"
                      fill={visited ? '#8B8F96' : '#2F5BEA'}
                      stroke="#08090A"
                      strokeWidth="0.8"
                    />
                    <text
                      x={p.mx + cfg.dx}
                      y={p.my + cfg.dy}
                      textAnchor="middle"
                      fill="#F4F1EA"
                      fontSize="2.9"
                      fontWeight="600"
                    >
                      {cfg.label}
                    </text>
                  </g>
                );
              })}

              <g transform={`translate(${veh.mx}, ${veh.my}) rotate(${headingDeg})`}>
                <polygon points="0,-4.2 3,3.2 0,1.8 -3,3.2" fill="#F4F1EA" />
              </g>
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B8F96] border-t border-[#F4F1EA]/8 pt-3">
              <span>
                Objective: <strong className="text-[#F4F1EA]">{nextObjective.name}</strong>
              </span>
              <span>Click waypoint to drive</span>
            </div>
          </div>

          {/* Quick-Navigation Directory (8 Destinations) */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {WORLD_DESTINATIONS.map((dest) => {
              const visited = visitedIds.has(dest.id);
              const isNearest = dest.id === nearestId;
              return (
                <div
                  key={dest.id}
                  className={`px-3.5 py-2.5 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                    isNearest
                      ? 'bg-[#2F5BEA]/12 border-[#2F5BEA]/55'
                      : 'bg-[#0D1016] border-[#F4F1EA]/10'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#8B8F96]">
                      <span className="font-mono-num text-[#2F5BEA]">{dest.order}</span>
                      <span className="truncate">{dest.subtitle}</span>
                      {visited && (
                        <span className="inline-flex items-center gap-1 text-[#F4F1EA]/75">
                          · <Check className="w-3 h-3 text-[#2F5BEA]" /> Explored
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-base sm:text-lg text-[#F4F1EA] leading-snug">
                      {dest.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDriveTo(dest.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141821] hover:bg-[#1E2431] border border-[#F4F1EA]/15 text-xs font-medium text-[#F4F1EA] transition-colors whitespace-nowrap"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#2F5BEA]" />
                      <span>Drive</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSection(dest.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-medium text-[#F4F1EA] transition-colors whitespace-nowrap"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
