import { Keyboard, Smartphone, Snowflake, X } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

export default function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
    >
      <div className="surface-glass w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 sm:p-7 space-y-6">
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold">
              Expedition Field Manual
            </p>
            <h2 id="how-to-play-title" className="font-display text-2xl sm:text-3xl text-[#F4F1EA] mt-0.5">
              How to Play &amp; Controls
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Controls Guide"
            className="w-10 h-10 rounded-lg bg-[#141821] hover:bg-[#1E2431] border border-[#F4F1EA]/15 flex items-center justify-center text-[#F4F1EA] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Desktop & Mobile Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#2F5BEA] font-semibold">
              <Keyboard className="w-4 h-4" />
              <span>Desktop Controls</span>
            </div>
            <dl className="space-y-2 text-xs sm:text-sm">
              {[
                ['W / S or ↑ / ↓', 'Accelerate & Brake / Reverse'],
                ['A / D or ← / →', 'Steer Left / Right'],
                ['Space', 'Handbrake / Slide'],
                ['Shift', 'Dual-Motor Boost'],
                ['E', 'Open Destination Exhibit'],
                ['F', 'Walk Inside (Lodge & Pavilion)'],
                ['M', 'World Map & Logbook'],
                ['Mouse Drag / Wheel', 'Orbit & Zoom Camera'],
                ['Esc / P', 'Pause Menu'],
              ].map(([keys, desc]) => (
                <div key={keys} className="flex items-center justify-between gap-3">
                  <dt className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-[#141821] border border-[#F4F1EA]/12 text-[#F4F1EA] shrink-0">
                    {keys}
                  </dt>
                  <dd className="text-[#8B8F96] text-right">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#2F5BEA] font-semibold">
                <Smartphone className="w-4 h-4" />
                <span>Mobile &amp; Touch</span>
              </div>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#8B8F96]">
                <li>Left thumb pad steers left and right.</li>
                <li>Right pedals control Accelerate, Reverse, and Boost.</li>
                <li>Tap centered destination banners when parked in a zone to open exhibits or walk inside buildings.</li>
              </ul>
            </div>

            <div className="rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#2F5BEA] font-semibold">
                <Snowflake className="w-4 h-4" />
                <span>3-Surface Driving Physics</span>
              </div>
              <ul className="space-y-1.5 text-xs text-[#8B8F96]">
                <li>
                  <strong className="text-[#F4F1EA]">Asphalt Road:</strong> High traction and crisp steering response.
                </li>
                <li>
                  <strong className="text-[#F4F1EA]">Frozen Lake Ice:</strong> Low friction, wider drift slides, longer braking distance.
                </li>
                <li>
                  <strong className="text-[#F4F1EA]">Deep Snow:</strong> Higher rolling drag and heavier powder spray.
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-sm font-semibold text-[#F4F1EA] transition-colors"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
