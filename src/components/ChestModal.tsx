import type { FC } from 'react';
import { MATERIALS_BY_ID } from '../game/catalogMaterials';
import { RECIPES_BY_ID } from '../game/catalogRecipes';
import type { HudSnapshot } from '../game/types';

interface ChestModalProps {
  hud: HudSnapshot;
  onTransfer: (chestId: string, itemKey: string, dir: 'deposit' | 'withdraw', amount: number) => void;
  onClose: () => void;
}

function formatItemLabel(key: string): string {
  if (key.startsWith('rec_')) {
    const r = RECIPES_BY_ID.get(key);
    return r ? `${r.emoji} ${r.name}` : key;
  }
  const m = MATERIALS_BY_ID.get(key);
  return m ? `${m.emoji} ${m.name}` : key;
}

export const ChestModal: FC<ChestModalProps> = ({ hud, onTransfer, onClose }) => {
  const chest = hud.structures.find((s) => s.id === hud.activeChestId && s.kind === 'chest');
  if (!chest) return null;

  const backpackEntries: Array<[string, number]> = [
    ...Object.entries(hud.inventory).filter(([, c]) => c > 0),
    ...Object.entries(hud.craftedCounts).filter(([, c]) => c > 0),
  ];
  const chestEntries = Object.entries(chest.chestItems).filter(([, c]) => c > 0);

  return (
    <div className="fixed inset-0 z-35 flex items-center justify-center bg-[#04060a]/85 p-4">
      <div className="w-full max-w-3xl max-h-[80vh] flex flex-col bg-[#0b1017] border-2 border-[#f59e0b]/70 shadow-[0_18px_48px_rgba(0,0,0,0.95)]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e293b] bg-[#070a0f]">
          <div>
            <div className="font-mono-hud text-[10px] tracking-[0.2em] text-[#fbbf24] uppercase">
              STORAGE CONTAINER
            </div>
            <h2 className="text-lg font-bold text-[#f8fafc] uppercase">🧰 {chest.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] font-mono-hud text-xs font-bold text-[#f8fafc] cursor-pointer"
          >
            CLOSE · PC: [ESC] | Mobile: [TAP]
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#1e293b] flex-1 overflow-hidden">
          <div className="p-3 overflow-y-auto">
            <div className="font-mono-hud text-xs font-bold text-[#93c5fd] mb-2 uppercase">
              🎒 BACKPACK ({backpackEntries.length})
            </div>
            <div className="space-y-1.5">
              {backpackEntries.map(([key, count]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 bg-[#06090f] border border-[#1e293b] px-2.5 py-1.5"
                >
                  <span className="text-xs text-[#e2e8f0] truncate">
                    {formatItemLabel(key)} <strong className="text-[#fde047]">x{count}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onTransfer(chest.id, key, 'deposit', 1)}
                    className="px-2 py-0.5 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] font-mono-hud text-[10px] text-[#f8fafc] cursor-pointer shrink-0"
                  >
                    STASH +1
                  </button>
                </div>
              ))}
              {backpackEntries.length === 0 && (
                <div className="text-xs text-[#64748b] py-4 text-center">Backpack empty</div>
              )}
            </div>
          </div>

          <div className="p-3 overflow-y-auto">
            <div className="font-mono-hud text-xs font-bold text-[#fde68a] mb-2 uppercase">
              🧰 CHEST CONTENTS ({chestEntries.length})
            </div>
            <div className="space-y-1.5">
              {chestEntries.map(([key, count]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 bg-[#06090f] border border-[#1e293b] px-2.5 py-1.5"
                >
                  <span className="text-xs text-[#e2e8f0] truncate">
                    {formatItemLabel(key)} <strong className="text-[#86efac]">x{count}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onTransfer(chest.id, key, 'withdraw', 1)}
                    className="px-2 py-0.5 bg-[#15803d] hover:bg-[#16a34a] border border-[#86efac]/40 font-mono-hud text-[10px] text-[#f8fafc] cursor-pointer shrink-0"
                  >
                    TAKE +1
                  </button>
                </div>
              ))}
              {chestEntries.length === 0 && (
                <div className="text-xs text-[#64748b] py-4 text-center">Chest is empty — stash materials or crafted items!</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
