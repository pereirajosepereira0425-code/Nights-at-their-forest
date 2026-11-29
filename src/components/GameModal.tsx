import type { FC } from 'react';
import type { HudSnapshot } from '../game/types';

interface GameModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onReturnToTitle: () => void;
  onToggleQuality: () => void;
  onOpenDownload: () => void;
}

export const GameModal: FC<GameModalProps> = ({
  hud,
  onResume,
  onRestart,
  onReturnToTitle,
  onToggleQuality,
  onOpenDownload,
}) => {
  if (hud.phase !== 'paused' && hud.phase !== 'gameover') return null;

  const isVictory = hud.phase === 'gameover' && hud.outcome === 'victory';
  const isDefeat = hud.phase === 'gameover' && hud.outcome === 'defeat';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#04060a]/82 p-4">
      <div className="w-full max-w-md bg-[#0b1017] border-2 border-[#475569] shadow-[0_14px_40px_rgba(0,0,0,0.9)] p-6">
        <div className="flex items-center justify-between border-b border-[#1e293b] pb-3 mb-4">
          <div>
            <div className="font-mono-hud text-[11px] tracking-[0.22em] text-[#94a3b8] uppercase">
              {isVictory
                ? 'SECTOR 4 CLEARED'
                : isDefeat
                  ? 'SIGNAL LOST'
                  : `DAY ${hud.dayCount} · ${hud.formattedClock} · ${hud.weather.toUpperCase()}`}
            </div>
            <h2
              className="text-3xl font-bold tracking-wider uppercase mt-0.5"
              style={{
                color: isVictory ? '#34d399' : isDefeat ? '#ef4444' : '#f1f5f9',
              }}
            >
              {isVictory ? 'ESCAPED THE WOODS' : isDefeat ? 'CONSUMED BY STATIC' : 'PAUSED'}
            </h2>
          </div>
          <img
            src="/assets/avatar/items/14532846222-skeptic-head/preview.png"
            alt="poolBidd"
            className="w-12 h-12 border border-[#475569] bg-[#06080b]"
          />
        </div>

        {/* 4 Tabular Stat Tiles */}
        <div className="grid grid-cols-4 gap-2 mb-6 tabular-nums">
          <div className="bg-[#06090f] border border-[#1e293b] p-2.5 text-center">
            <div className="font-mono-hud text-[10px] tracking-widest text-[#94a3b8]">PAGES</div>
            <div className="font-mono-hud text-xl font-bold text-[#f8fafc] mt-1">
              {hud.pagesCollected}/{hud.totalPages}
            </div>
          </div>
          <div className="bg-[#06090f] border border-[#1e293b] p-2.5 text-center">
            <div className="font-mono-hud text-[10px] tracking-widest text-[#94a3b8]">TIME</div>
            <div className="font-mono-hud text-xl font-bold text-[#f8fafc] mt-1">
              {hud.elapsedSeconds}S
            </div>
          </div>
          <div className="bg-[#06090f] border border-[#1e293b] p-2.5 text-center">
            <div className="font-mono-hud text-[10px] tracking-widest text-[#94a3b8]">HITS</div>
            <div className="font-mono-hud text-xl font-bold text-[#f8fafc] mt-1">
              {hud.damageTaken}
            </div>
          </div>
          <div className="bg-[#06090f] border border-[#1e293b] p-2.5 text-center">
            <div className="font-mono-hud text-[10px] tracking-widest text-[#94a3b8]">MATS</div>
            <div className="font-mono-hud text-xl font-bold text-[#fde047] mt-1">
              {hud.totalMaterialsFound}
            </div>
          </div>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="flex flex-col gap-2.5">
          {hud.phase === 'paused' ? (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onResume();
              }}
              className="w-full py-3 bg-[#15803d] hover:bg-[#16a34a] text-[#f8fafc] font-bold tracking-wider uppercase border border-[#86efac]/30 cursor-pointer"
            >
              RESUME
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-full py-3 bg-[#b91c1c] hover:bg-[#dc2626] text-[#f8fafc] font-bold tracking-wider uppercase border border-[#fca5a5]/40 cursor-pointer"
            >
              {isVictory ? 'PLAY AGAIN' : 'TRY AGAIN'}
            </button>
          )}

          {hud.phase === 'paused' && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-full py-2.5 bg-[#1e293b] hover:bg-[#334155] text-[#e2e8f0] font-bold tracking-wider uppercase border border-[#475569] cursor-pointer"
            >
              RESTART RUN
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleQuality();
            }}
            className="w-full py-2.5 bg-[#0f172a] hover:bg-[#1e293b] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#334155] cursor-pointer"
            style={{ color: hud.quality === 'high' ? '#93c5fd' : '#fde68a' }}
          >
            GRAPHICS: {hud.quality === 'high' ? 'HIGH (3D SCANS)' : 'LOW (RETRO)'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDownload();
            }}
            className="w-full py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#bae6fd] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#38bdf8]/50 cursor-pointer"
          >
            📲 DOWNLOAD APP (APK / EXE)
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnToTitle();
            }}
            className="w-full py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-[#94a3b8] font-bold tracking-wider uppercase border border-[#334155] cursor-pointer"
          >
            RETURN TO TITLE
          </button>
        </div>
      </div>
    </div>
  );
};
