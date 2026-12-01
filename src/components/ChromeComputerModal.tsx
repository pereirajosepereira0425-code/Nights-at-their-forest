import type { FC } from 'react';
import { getPcSetupProfile } from '../game/pcSetups';
import type { HudSnapshot, PcOsMode } from '../game/types';
import { ChromeBrowserPane } from './ChromeBrowserPane';
import { Windows10Emulator } from './Windows10Emulator';

interface ChromeComputerModalProps {
  hud: HudSnapshot;
  pcOsMode: PcOsMode;
  menuMode?: boolean;
  onTogglePcOsMode: () => void;
  onOpenCrafting: () => void;
  onClose: () => void;
}

export const ChromeComputerModal: FC<ChromeComputerModalProps> = ({
  hud,
  pcOsMode,
  menuMode = false,
  onTogglePcOsMode,
  onOpenCrafting,
  onClose,
}) => {
  const hasKeyboard = menuMode || hud.creativeMode || (hud.craftedCounts['rec_chrome_keyboard'] ?? 0) > 0;
  const hasMouse = menuMode || hud.creativeMode || (hud.craftedCounts['rec_chrome_mouse'] ?? 0) > 0;
  const activeStruct = hud.structures.find((s) => s.id === hud.activeComputerId);
  const setup = getPcSetupProfile(activeStruct?.recipeId);

  const borderColor =
    setup.tier === 'filthy_rich'
      ? '#facc15'
      : setup.tier === 'rich'
        ? '#34d399'
        : setup.tier === 'mid'
          ? '#a855f7'
          : setup.tier === 'poor'
            ? '#d97706'
            : '#5f6368';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#020408]/88 p-2 sm:p-5">
      <div
        className="w-full max-w-5xl h-[89vh] flex flex-col bg-[#202124] border-2 rounded-lg overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.95)]"
        style={{ borderColor }}
      >
        {/* Top Monitor Hardware Header & OS Mode Setting Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2 pb-1.5 bg-[#202124] border-b border-[#3c4043]">
          <div className="flex flex-wrap items-center gap-2">
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#fbbc04" />
              <path d="M12 2a10 10 0 0 1 8.66 5H12a5 5 0 0 0-4.33 2.5L4.3 4.7A9.96 9.96 0 0 1 12 2Z" fill="#ea4335" />
              <path d="M2.2 9.4A10 10 0 0 0 11 22l3.8-6.6A5 5 0 0 1 7.6 9.5L4.3 4.7A9.97 9.97 0 0 0 2.2 9.4Z" fill="#34a853" />
              <circle cx="12" cy="12" r="4.3" fill="#ffffff" />
              <circle cx="12" cy="12" r="3.3" fill="#4285f4" />
            </svg>
            <div className="px-2.5 py-1 bg-[#35363a] rounded-t-md font-sans text-xs text-[#e8eaed] font-medium flex items-center gap-2">
              <span>{setup.title}</span>
              <span
                className="px-1.5 py-0.5 rounded font-mono-hud text-[9px] font-bold"
                style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: setup.accentHex }}
              >
                {setup.badge}
              </span>
            </div>

            <button
              type="button"
              data-testid="toggle-pc-os-mode"
              onClick={onTogglePcOsMode}
              className="px-2.5 py-1 rounded font-mono-hud text-[10px] font-bold border cursor-pointer"
              style={{
                backgroundColor: pcOsMode === 'windows10' ? '#0284c7' : '#1e293b',
                borderColor: pcOsMode === 'windows10' ? '#7dd3fc' : '#64748b',
                color: '#f8fafc',
              }}
            >
              {pcOsMode === 'windows10'
                ? '📦 OS: REAL VIRTUALBOX VM (SWITCH TO WEB)'
                : '🌐 OS: WEBSITE ONLY (SWITCH TO VIRTUALBOX VM)'}
            </button>

            <span
              data-testid="chrome-keyboard-status"
              className="px-2 py-0.5 rounded font-mono-hud text-[10px] font-bold border"
              style={{
                backgroundColor: hasKeyboard ? 'rgba(22,163,74,0.2)' : 'rgba(185,28,28,0.22)',
                borderColor: hasKeyboard ? '#4ade80' : '#f87171',
                color: hasKeyboard ? '#86efac' : '#fecaca',
              }}
            >
              ⌨️ {hasKeyboard ? 'KB OK' : 'NO KB'}
            </span>
            <span
              data-testid="chrome-mouse-status"
              className="px-2 py-0.5 rounded font-mono-hud text-[10px] font-bold border"
              style={{
                backgroundColor: hasMouse ? 'rgba(22,163,74,0.2)' : 'rgba(185,28,28,0.22)',
                borderColor: hasMouse ? '#4ade80' : '#f87171',
                color: hasMouse ? '#86efac' : '#fecaca',
              }}
            >
              🖱️ {hasMouse ? 'MOUSE OK' : 'NO MOUSE'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded bg-[#ea4335] hover:bg-[#f25c50] text-white font-mono-hud text-xs font-bold cursor-pointer"
          >
            ✕ POWER OFF · PC: [ESC] | Mobile: [TAP]
          </button>
        </div>

        {/* Setup Specs Strip */}
        <div className="px-3 py-1 bg-[#18191c] border-b border-[#3c4043] font-mono-hud text-[10px] text-[#9aa0a6] flex flex-wrap items-center justify-between gap-2">
          <span>
            🖥️ {setup.display} · ⚙️ {setup.cpu} · 🧠 {setup.ram} · 🎮 {setup.gpu}
          </span>
          <span>🌐 {setup.network}</span>
        </div>

        {pcOsMode === 'windows10' ? (
          <Windows10Emulator
            setup={setup}
            hasKeyboard={hasKeyboard}
            hasMouse={hasMouse}
            onOpenCrafting={onOpenCrafting}
            onSwitchToWebsiteOnly={onTogglePcOsMode}
            onCloseComputer={onClose}
          />
        ) : (
          <ChromeBrowserPane
            hasKeyboard={hasKeyboard}
            hasMouse={hasMouse}
            onOpenCrafting={onOpenCrafting}
          />
        )}
      </div>
    </div>
  );
};
