import { useState, type FC } from 'react';
import type { HudSnapshot, PcOsMode } from '../game/types';

interface GameModalProps {
  hud: HudSnapshot;
  pcOsMode: PcOsMode;
  onTogglePcOsMode: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnToTitle: () => void;
  onToggleQuality: () => void;
  onToggleCreative: () => void;
  onJoinRoom: (roomCode: string, playerName?: string) => void;
  onOpenDownload: () => void;
  onOpenSaves: () => void;
  onOpenCorpseInspector: () => void;
  onOpenComputer: () => void;
  onOpenFullSelfView: () => void;
  saveCount: number;
}

export const GameModal: FC<GameModalProps> = ({
  hud,
  pcOsMode,
  onTogglePcOsMode,
  onResume,
  onRestart,
  onReturnToTitle,
  onToggleQuality,
  onToggleCreative,
  onJoinRoom,
  onOpenDownload,
  onOpenSaves,
  onOpenCorpseInspector,
  onOpenComputer,
  onOpenFullSelfView,
  saveCount,
}) => {
  const [roomInput, setRoomInput] = useState(hud.roomCode);

  if (hud.phase !== 'paused' && hud.phase !== 'gameover') return null;

  const isVictory = hud.phase === 'gameover' && hud.outcome === 'victory';
  const isDefeat = hud.phase === 'gameover' && hud.outcome === 'defeat';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#04060a]/82 p-4">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#0b1017] border-2 border-[#475569] shadow-[0_14px_40px_rgba(0,0,0,0.9)] p-6">
        <div className="flex items-center justify-between border-b border-[#1e293b] pb-3 mb-4">
          <div>
            <div className="font-mono-hud text-[11px] tracking-[0.22em] text-[#94a3b8] uppercase">
              {isVictory
                ? 'SECTOR 4 CLEARED'
                : isDefeat
                  ? hud.deathReason ?? 'SIGNAL LOST'
                  : `DAY ${hud.dayCount} · ${hud.formattedClock} · ${hud.weather.toUpperCase()}`}
            </div>
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-wider uppercase mt-0.5"
              style={{
                color: isVictory ? '#34d399' : isDefeat ? '#ef4444' : '#f1f5f9',
              }}
            >
              {isVictory ? 'ESCAPED THE WOODS' : isDefeat ? 'FLATLINE' : 'PAUSED'}
            </h2>
          </div>
          <img
            src="/assets/avatar/items/14532846222-skeptic-head/preview.png"
            alt="poolBidd"
            className="w-12 h-12 border border-[#475569] bg-[#06080b]"
          />
        </div>

        {/* 4 Tabular Stat Tiles */}
        <div className="grid grid-cols-4 gap-2 mb-5 tabular-nums">
          <div className="bg-[#06090f] border border-[#1e293b] p-2.5 text-center">
            <div className="font-mono-hud text-[10px] tracking-widest text-[#94a3b8]">PAGES</div>
            <div className="font-mono-hud text-xl font-bold text-[#f8fafc] mt-1">
              {hud.pagesCollected}/{hud.totalPages}
            </div>
          </div>
          <div className="bg-[#06090f] border border-[#1e293b] p-2.5 text-center">
            <div className="font-mono-hud text-[10px] tracking-widest text-[#94a3b8]">BPM</div>
            <div className="font-mono-hud text-xl font-bold text-[#f87171] mt-1">
              {hud.heartStopped ? '0' : hud.heartBpm}
            </div>
          </div>
          <div className="bg-[#06090f] border border-[#1e293b] p-2.5 text-center">
            <div className="font-mono-hud text-[10px] tracking-widest text-[#94a3b8]">BLOOD</div>
            <div className="font-mono-hud text-xl font-bold text-[#ef4444] mt-1">
              {hud.bloodPct}%
            </div>
          </div>
          <div className="bg-[#06090f] border border-[#1e293b] p-2.5 text-center">
            <div className="font-mono-hud text-[10px] tracking-widest text-[#94a3b8]">DIST</div>
            <div className="font-mono-hud text-xl font-bold text-[#38bdf8] mt-1">
              {hud.distanceFromCamp}M
            </div>
          </div>
        </div>

        {/* Co-op Room Switcher */}
        <div className="flex items-center gap-2 mb-4 bg-[#06090f] border border-[#1e293b] p-2">
          <span className="font-mono-hud text-[10px] text-[#34d399] font-bold">ROOM:</span>
          <input
            type="text"
            value={roomInput}
            onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
            className="flex-1 px-2 py-1 bg-[#0b1017] border border-[#334155] font-mono-hud text-xs text-[#f8fafc]"
          />
          <button
            type="button"
            onClick={() => onJoinRoom(roomInput)}
            className="px-2.5 py-1 bg-[#0284c7] hover:bg-[#0ea5e9] font-mono-hud text-[10px] font-bold text-white uppercase cursor-pointer"
          >
            JOIN ({hud.remotePlayers.length + 1})
          </button>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="flex flex-col gap-2">
          {hud.phase === 'paused' ? (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onResume();
              }}
              className="w-full py-3 bg-[#15803d] hover:bg-[#16a34a] text-[#f8fafc] font-bold tracking-wider uppercase border border-[#86efac]/30 cursor-pointer"
            >
              RESUME · PC: [ESC / P] | Mobile: [TAP]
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

          <button
            type="button"
            data-testid="open-saves-modal-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSaves();
            }}
            className="w-full py-2.5 bg-[#0284c7] hover:bg-[#0ea5e9] text-[#f8fafc] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#7dd3fc]/40 cursor-pointer"
          >
            💾 SAVE / LOAD SLOTS ({saveCount})
          </button>

          <button
            type="button"
            data-testid="open-computer-menu"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenComputer();
            }}
            className="w-full py-2.5 bg-[#065f46] hover:bg-[#047857] text-[#ecfdf5] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#34d399]/50 cursor-pointer"
          >
            💻 OPEN COMPUTER (CHROME / VM)
          </button>

          <button
            type="button"
            data-testid="open-corpse-inspector-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCorpseInspector();
            }}
            className="w-full py-2.5 bg-[#3b0764] hover:bg-[#581c87] text-[#f3e8ff] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#c084fc]/50 cursor-pointer"
          >
            ⚰️ {isDefeat ? 'INSPECT CORPSE' : 'ANATOMY & CORPSE'} ({hud.anatomyTotalParts.toLocaleString()} PARTS)
          </button>

          <button
            type="button"
            data-testid="full-self-view-menu-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenFullSelfView();
            }}
            className="w-full py-2.5 bg-[#082f49] hover:bg-[#0c4a6e] text-[#e0f2fe] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#38bdf8]/60 cursor-pointer"
          >
            🧬 Full self view
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCreative();
            }}
            className="w-full py-2 font-mono-hud text-xs font-bold tracking-wider uppercase border cursor-pointer"
            style={{
              backgroundColor: hud.creativeMode ? '#7c3aed' : '#0f172a',
              borderColor: hud.creativeMode ? '#ddd6fe' : '#334155',
              color: '#f8fafc',
            }}
          >
            {hud.creativeMode ? '✨ CREATIVE MODE: ON (CLICK FOR SURVIVAL)' : '✨ ENABLE CREATIVE MODE'}
          </button>

          {hud.phase === 'paused' && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-full py-2 bg-[#1e293b] hover:bg-[#334155] text-[#e2e8f0] font-bold tracking-wider uppercase border border-[#475569] cursor-pointer"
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
            className="w-full py-2 bg-[#0f172a] hover:bg-[#1e293b] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#334155] cursor-pointer"
            style={{ color: hud.quality === 'high' ? '#93c5fd' : '#fde68a' }}
          >
            GRAPHICS: {hud.quality === 'high' ? 'HIGH (3D SCANS)' : 'LOW (RETRO)'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePcOsMode();
            }}
            className="w-full py-2 bg-[#0f172a] hover:bg-[#1e293b] text-[#7dd3fc] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#38bdf8]/40 cursor-pointer"
          >
            PC OS: {pcOsMode === 'windows10' ? '📦 VIRTUALBOX VM (x86)' : '🌐 WEBSITE ONLY (CHROME)'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDownload();
            }}
            className="w-full py-2 bg-[#0f172a] hover:bg-[#1e293b] text-[#bae6fd] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#38bdf8]/50 cursor-pointer"
          >
            📲 DOWNLOAD APP (APK / EXE)
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnToTitle();
            }}
            className="w-full py-2 bg-[#0f172a] hover:bg-[#1e293b] text-[#94a3b8] font-bold tracking-wider uppercase border border-[#334155] cursor-pointer"
          >
            RETURN TO TITLE
          </button>
        </div>
      </div>
    </div>
  );
};
