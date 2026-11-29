import type { FC } from 'react';
import type { QualityPreset } from '../game/types';

interface TitleScreenProps {
  onStart: () => void;
  quality: QualityPreset;
  onToggleQuality: () => void;
  onOpenDownload: () => void;
  bestPages: number;
  bestTimeSeconds: number | null;
}

export const TitleScreen: FC<TitleScreenProps> = ({
  onStart,
  quality,
  onToggleQuality,
  onOpenDownload,
  bestPages,
  bestTimeSeconds,
}) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5 sm:p-10">
      {/* Upper-left calm negative-space lockup */}
      <div className="max-w-lg pointer-events-auto">
        <div className="flex items-center gap-3 mb-3">
          <img
            src="/assets/avatar/items/14532846222-skeptic-head/preview.png"
            alt="poolBidd Avatar"
            className="w-11 h-11 rounded border-2 border-[#64748b] bg-[#0d131c] object-cover"
          />
          <div className="leading-tight">
            <div className="font-mono-hud text-xs tracking-[0.2em] text-[#94a3b8] uppercase">
              SURVIVOR · POOLBIDD
            </div>
            <div className="font-mono-hud text-[11px] text-[#f59e0b]">
              🌲 PINEWOOD SECTOR 4 · NIGHTFALL & WEATHER
            </div>
          </div>
        </div>

        {/* Bespoke inline SVG Title Lockup */}
        <svg
          viewBox="0 0 420 132"
          className="w-full max-w-[400px] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
          role="img"
          aria-label="DEAD TIMBER"
        >
          {/* Jagged pine horizon bar */}
          <path
            d="M6 94 L24 72 L36 86 L56 58 L74 88 L98 68 L114 94 L414 94"
            fill="none"
            stroke="#334155"
            strokeWidth="2.5"
          />
          {/* Claw slash marks */}
          <path
            d="M320 14 L290 116 M340 18 L312 118 M360 24 L334 120"
            stroke="#b91c1c"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.88"
          />
          <text
            x="6"
            y="60"
            fill="#f1f5f9"
            stroke="#05070a"
            strokeWidth="5"
            paintOrder="stroke fill"
            fontFamily="Chakra Petch, sans-serif"
            fontWeight="700"
            fontSize="52"
            letterSpacing="4"
          >
            DEAD
          </text>
          <text
            x="8"
            y="112"
            fill="#ef4444"
            stroke="#05070a"
            strokeWidth="5"
            paintOrder="stroke fill"
            fontFamily="Chakra Petch, sans-serif"
            fontWeight="700"
            fontSize="54"
            letterSpacing="5"
          >
            TIMBER
          </text>
        </svg>

        <div className="mt-2 font-mono-hud text-[11px] tracking-wider text-[#cbd5e1]/90 hud-text-stroke">
          🔨 500 Craftables · 🪵 300 Materials · 🐇 Wildlife · ⛈️ Dynamic Weather · 👁️ Night Horrors
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="px-7 py-3.5 bg-[#b91c1c] hover:bg-[#dc2626] active:translate-y-0.5 text-[#f8fafc] font-bold text-lg tracking-wider uppercase border-2 border-[#fca5a5]/40 shadow-[0_6px_0_#450a0a] transition-transform cursor-pointer"
          >
            ENTER THE WOODS
          </button>

          <button
            type="button"
            data-testid="open-download-modal"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDownload();
            }}
            className="px-4 py-3 bg-[#0f172a]/95 hover:bg-[#1e293b] border-2 border-[#38bdf8]/60 text-[#bae6fd] font-mono-hud text-xs font-bold tracking-wider uppercase cursor-pointer"
          >
            📲 DOWNLOAD APP (APK / EXE)
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleQuality();
            }}
            className="px-3.5 py-2.5 bg-[#0b1018]/92 hover:bg-[#1e293b] border border-[#475569] font-mono-hud text-xs tracking-wider uppercase cursor-pointer"
            style={{ color: quality === 'high' ? '#93c5fd' : '#fde68a' }}
          >
            QUALITY: {quality === 'high' ? 'HIGH (3D SCANS)' : 'LOW (RETRO)'}
          </button>

          {bestPages > 0 && (
            <div className="px-3.5 py-2 bg-[#0b1018]/90 border border-[#334155] font-mono-hud text-xs text-[#cbd5e1]">
              BEST {bestPages}/6
              {bestTimeSeconds !== null ? ` · ${Math.round(bestTimeSeconds)}S` : ''}
            </div>
          )}
        </div>
      </div>

      {/* Flat borderless single-line control hint */}
      <div className="w-full text-center font-mono-hud text-[11px] sm:text-xs tracking-wider text-[#cbd5e1]/85 hud-text-stroke">
        WASD Move · Shift Sprint · F Torch · E Gather/Take · C Craft (500) · B Build · H/Click Hunt · Esc Pause
      </div>
    </div>
  );
};
