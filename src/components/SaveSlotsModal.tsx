import { useState, type FC } from 'react';
import type { SaveSlot } from '../game/saveSystem';
import type { HudSnapshot } from '../game/types';

interface SaveSlotsModalProps {
  hud: HudSnapshot;
  currentRunId: string;
  slots: SaveSlot[];
  canSaveCurrent: boolean;
  onSaveNew: (name: string) => void;
  onReplaceSlot: (slotId: string) => void;
  onLoadSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onNewGame: () => void;
  onClose: () => void;
}

function formatSavedTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const SaveSlotsModal: FC<SaveSlotsModalProps> = ({
  hud,
  currentRunId,
  slots,
  canSaveCurrent,
  onSaveNew,
  onReplaceSlot,
  onLoadSlot,
  onDeleteSlot,
  onNewGame,
  onClose,
}) => {
  const [saveName, setSaveName] = useState(
    `Day ${hud.dayCount} · ${hud.formattedClock} (${hud.pagesCollected}/${hud.totalPages})`,
  );

  return (
    <div className="fixed inset-0 z-45 flex items-center justify-center bg-[#04060a]/88 p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-[#0b1017] border-2 border-[#38bdf8]/70 shadow-[0_20px_60px_rgba(0,0,0,0.95)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#1e293b] bg-[#070a0f]">
          <div>
            <div className="font-mono-hud text-[10px] tracking-[0.2em] text-[#7dd3fc] uppercase">
              PERSISTENT FOREST ARCHIVES
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-wider text-[#f8fafc] uppercase">
              💾 SAVES & RUNS MANAGER ({slots.length})
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="saves-new-game-btn"
              onClick={onNewGame}
              className="px-3 py-1.5 bg-[#b91c1c] hover:bg-[#dc2626] border border-[#fca5a5]/40 font-mono-hud text-xs font-bold text-[#f8fafc] uppercase cursor-pointer"
            >
              🆕 NEW GAME
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] font-mono-hud text-xs font-bold text-[#f8fafc] cursor-pointer"
            >
              CLOSE · PC: [ESC] | Mobile: [TAP]
            </button>
          </div>
        </div>

        {/* Create New Save Slot Bar (during active run) */}
        {canSaveCurrent && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveNew(saveName);
            }}
            className="px-4 py-3 border-b border-[#1e293b] bg-[#090d14] flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Name this save slot..."
              aria-label="Save Slot Name"
              className="flex-1 min-w-[180px] px-3 py-1.5 bg-[#06080b] border border-[#334155] font-mono-hud text-xs text-[#f8fafc] focus:outline-none focus:border-[#38bdf8]"
            />
            <button
              type="submit"
              data-testid="save-new-slot-btn"
              className="px-4 py-1.5 bg-[#15803d] hover:bg-[#16a34a] border border-[#86efac]/45 font-mono-hud text-xs font-bold text-[#f8fafc] uppercase cursor-pointer"
            >
              💾 SAVE NEW SLOT
            </button>
          </form>
        )}

        {/* Saved Runs List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {slots.length === 0 ? (
            <div className="py-12 px-4 text-center border border-dashed border-[#334155] bg-[#06090f]">
              <div className="text-2xl mb-2">🌲</div>
              <div className="font-mono-hud text-sm font-bold text-[#e2e8f0]">
                NO SAVED RUNS YET
              </div>
              <div className="font-mono-hud text-xs text-[#94a3b8] mt-1">
                {canSaveCurrent
                  ? 'Enter a name above and click SAVE NEW SLOT to keep this run (or overwrite anytime).'
                  : 'Start a run and press the 💾 Save button (PC or Mobile) to create multiple save slots.'}
              </div>
            </div>
          ) : (
            slots.map((slot) => {
              const isCurrentRun = slot.runId === currentRunId;
              const sum = slot.summary;
              return (
                <div
                  key={slot.id}
                  data-testid="save-slot-row"
                  className="bg-[#06090f] border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{ borderColor: isCurrentRun ? '#38bdf8' : '#1e293b' }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="px-1.5 py-0.5 font-mono-hud text-[9px] font-bold uppercase border"
                        style={{
                          backgroundColor: isCurrentRun ? 'rgba(2,132,199,0.22)' : 'rgba(51,65,85,0.35)',
                          borderColor: isCurrentRun ? '#38bdf8' : '#475569',
                          color: isCurrentRun ? '#7dd3fc' : '#cbd5e1',
                        }}
                      >
                        {isCurrentRun ? 'THIS RUN' : 'OTHER RUN'}
                      </span>
                      <span className="font-bold text-sm text-[#f8fafc] truncate">
                        {slot.name}
                      </span>
                      {sum.creativeMode && (
                        <span className="px-1.5 py-0.5 bg-[#7c3aed]/30 border border-[#c4b5fd]/50 font-mono-hud text-[9px] text-[#ddd6fe]">
                          ✨ CREATIVE
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-hud text-[11px] text-[#94a3b8] mt-1.5 tabular-nums">
                      <span>📅 Day {sum.dayCount} · {sum.formattedClock}</span>
                      <span>
                        {sum.weather === 'red_moon' ? '🔴 RED MOON' : sum.weather.toUpperCase()}
                      </span>
                      <span>📄 {sum.pagesCollected}/{sum.totalPages}</span>
                      <span>❤️ {sum.hp}/{sum.maxHp}</span>
                      <span>🩸 {sum.bloodPct}%</span>
                      <span>🧱 {sum.structuresCount} Built</span>
                      <span className="text-[#64748b]">{formatSavedTime(slot.updatedAt)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadSlot(slot.id)}
                      className="px-3 py-1.5 bg-[#0284c7] hover:bg-[#0ea5e9] border border-[#7dd3fc]/40 font-mono-hud text-xs font-bold text-white uppercase cursor-pointer"
                    >
                      ▶ LOAD
                    </button>
                    {canSaveCurrent && (
                      <button
                        type="button"
                        onClick={() => onReplaceSlot(slot.id)}
                        className="px-2.5 py-1.5 bg-[#b45309] hover:bg-[#d97706] border border-[#fcd34d]/40 font-mono-hud text-xs font-bold text-white uppercase cursor-pointer"
                        title="Overwrite this slot with your current progress"
                      >
                        🔄 REPLACE
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteSlot(slot.id)}
                      className="px-2.5 py-1.5 bg-[#7f1d1d] hover:bg-[#991b1b] border border-[#fca5a5]/40 font-mono-hud text-xs font-bold text-[#fecaca] uppercase cursor-pointer"
                    >
                      🗑️ DELETE
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Dual PC + Mobile Control Hint Footer */}
        <div className="px-4 py-2 border-t border-[#1e293b] bg-[#070a0f] font-mono-hud text-[10px] text-[#94a3b8] text-center">
          PC: Click ▶ LOAD / 🔄 REPLACE / 🗑️ DELETE or press [ESC] to close · Mobile: Tap any slot action or CLOSE
        </div>
      </div>
    </div>
  );
};
