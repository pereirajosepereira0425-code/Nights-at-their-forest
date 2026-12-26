import { useState, type FC } from 'react';
import type { PcOsMode, QualityPreset } from '../game/types';

interface TitleScreenProps {
  onStart: () => void;
  quality: QualityPreset;
  onToggleQuality: () => void;
  pcOsMode: PcOsMode;
  onTogglePcOsMode: () => void;
  creativeMode: boolean;
  onToggleCreative: () => void;
  roomCode: string;
  playerName: string;
  onJoinRoom: (roomCode: string, playerName?: string) => void;
  onOpenDownload: () => void;
  onOpenSaves: () => void;
  onOpenComputer: () => void;
  onOpenFullSelfView: () => void;
  saveCount: number;
  bestPages: number;
  bestTimeSeconds: number | null;
}

export const TitleScreen: FC<TitleScreenProps> = ({
  onStart,
  quality,
  onToggleQuality,
  pcOsMode,
  onTogglePcOsMode,
  creativeMode,
  onToggleCreative,
  roomCode,
  playerName,
  onJoinRoom,
  onOpenDownload,
  onOpenSaves,
  onOpenComputer,
  onOpenFullSelfView,
  saveCount,
  bestPages,
  bestTimeSeconds,
}) => {
  const [roomInput, setRoomInput] = useState(roomCode);
  const [nameInput, setNameInput] = useState(playerName);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5 sm:p-10 overflow-y-auto">
      {/* Upper-left calm negative-space lockup */}
      <div className="max-w-xl pointer-events-auto">
        <div className="flex items-center gap-3 mb-3">
          <img
            src="/assets/avatar/items/14532846222-skeptic-head/preview.png"
            alt="poolBidd Avatar"
            className="w-11 h-11 rounded border-2 border-[#64748b] bg-[#0d131c] object-cover"
          />
          <div className="leading-tight">
            <div className="font-mono-hud text-xs tracking-[0.2em] text-[#94a3b8] uppercase">
              SURVIVOR · {playerName.toUpperCase()}
            </div>
            <div className="font-mono-hud text-[11px] text-[#f59e0b]">
              🌲 INFINITE PINEWOOD WILDERNESS · CLEAR START · 1/150 RARE NIGHT WEATHER
            </div>
          </div>
        </div>

        {/* Bespoke inline SVG Title Lockup */}
        <svg
          viewBox="0 0 420 132"
          className="w-full max-w-[390px] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
          role="img"
          aria-label="DEAD TIMBER"
        >
          <path
            d="M6 94 L24 72 L36 86 L56 58 L74 88 L98 68 L114 94 L414 94"
            fill="none"
            stroke="#334155"
            strokeWidth="2.5"
          />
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
          ♾️ Infinite Chunks · 🩻 Bone Viewer + 💓 BPM + 🩸 Blood · 💻 Craftable Chrome PC · 🧑‍🤝‍🧑 Co-op MP
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onJoinRoom(roomInput, nameInput);
              onStart();
            }}
            className="px-7 py-3.5 bg-[#b91c1c] hover:bg-[#dc2626] active:translate-y-0.5 text-[#f8fafc] font-bold text-lg tracking-wider uppercase border-2 border-[#fca5a5]/40 shadow-[0_6px_0_#450a0a] transition-transform cursor-pointer"
          >
            ENTER THE WOODS
          </button>

          <button
            type="button"
            data-testid="toggle-creative-title"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCreative();
            }}
            className="px-4 py-3 border-2 font-mono-hud text-xs font-bold tracking-wider uppercase cursor-pointer"
            style={{
              backgroundColor: creativeMode ? '#7c3aed' : 'rgba(11,16,24,0.92)',
              borderColor: creativeMode ? '#ddd6fe' : '#475569',
              color: creativeMode ? '#ffffff' : '#cbd5e1',
            }}
          >
            {creativeMode ? '✨ CREATIVE MODE: ON' : '✨ CREATIVE: OFF (SURVIVAL)'}
          </button>

          <button
            type="button"
            data-testid="open-saves-title"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSaves();
            }}
            className="px-4 py-3 bg-[#0f172a]/95 hover:bg-[#1e293b] border-2 border-[#38bdf8]/75 text-[#e0f2fe] font-mono-hud text-xs font-bold tracking-wider uppercase cursor-pointer"
          >
            💾 SAVES / LOAD ({saveCount})
          </button>

          <button
            type="button"
            data-testid="open-computer-title"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenComputer();
            }}
            className="px-4 py-3 bg-[#065f46]/95 hover:bg-[#047857] border-2 border-[#34d399]/80 text-[#ecfdf5] font-mono-hud text-xs font-bold tracking-wider uppercase cursor-pointer"
          >
            💻 OPEN COMPUTER (CHROME / VM)
          </button>

          <button
            type="button"
            data-testid="full-self-view-title-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenFullSelfView();
            }}
            className="px-4 py-3 bg-[#082f49]/95 hover:bg-[#0c4a6e] border-2 border-[#38bdf8]/80 text-[#e0f2fe] font-mono-hud text-xs font-bold tracking-wider uppercase cursor-pointer"
          >
            🧬 Full self view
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

          <button
            type="button"
            data-testid="title-toggle-pc-os"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePcOsMode();
            }}
            className="px-3.5 py-2.5 bg-[#0b1018]/92 hover:bg-[#1e293b] border border-[#38bdf8]/50 font-mono-hud text-xs tracking-wider uppercase cursor-pointer"
            style={{ color: pcOsMode === 'windows10' ? '#7dd3fc' : '#e2e8f0' }}
          >
            PC OS: {pcOsMode === 'windows10' ? '📦 VIRTUALBOX VM (x86)' : '🌐 WEBSITE ONLY (CHROME)'}
          </button>

          {bestPages > 0 && (
            <div className="px-3.5 py-2 bg-[#0b1018]/90 border border-[#334155] font-mono-hud text-xs text-[#cbd5e1]">
              BEST {bestPages}/6
              {bestTimeSeconds !== null ? ` · ${Math.round(bestTimeSeconds)}S` : ''}
            </div>
          )}
        </div>

        {/* Multiplayer Co-op Room Strip */}
        <div className="mt-3 flex flex-wrap items-center gap-2 bg-[#090d14]/90 border border-[#334155] p-2 max-w-md">
          <span className="font-mono-hud text-[10px] text-[#34d399] font-bold">🌐 CO-OP ROOM:</span>
          <input
            type="text"
            value={roomInput}
            onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
            placeholder="FOREST-1"
            aria-label="Co-op Room Code"
            className="w-24 px-2 py-1 bg-[#06080b] border border-[#475569] font-mono-hud text-xs text-[#f8fafc]"
          />
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Name"
            aria-label="Survivor Name"
            className="w-24 px-2 py-1 bg-[#06080b] border border-[#475569] font-mono-hud text-xs text-[#f8fafc]"
          />
          <button
            type="button"
            onClick={() => onJoinRoom(roomInput, nameInput)}
            className="px-2.5 py-1 bg-[#0284c7] hover:bg-[#0ea5e9] font-mono-hud text-[10px] font-bold text-white uppercase cursor-pointer"
          >
            SET ROOM
          </button>
        </div>
      </div>

      {/* Dual PC + Mobile single-line control hint */}
      <div className="w-full text-center font-mono-hud text-[10px] sm:text-xs tracking-wider text-[#cbd5e1]/90 hud-text-stroke">
        PC: WASD Move · Shift Run · F Torch · E Use/Chrome · C Craft · K Bones · H Hunt | Mobile: Joystick + [USE] [CRAFT] [MEDS] [HUNT]
      </div>
    </div>
  );
};
