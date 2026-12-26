import { useMemo, useState, type FC } from 'react';
import { MATERIALS_BY_ID, MATERIALS_CATALOG } from '../game/catalogMaterials';
import { RECIPE_SEARCH_INDEX, RECIPES_CATALOG } from '../game/catalogRecipes';
import type { HudSnapshot, MaterialCategory, RecipeCategory } from '../game/types';

export type CraftFilterCategory = RecipeCategory | 'all' | 'computer' | 'floors';

interface CraftingDrawerProps {
  hud: HudSnapshot;
  initialCategory?: CraftFilterCategory;
  onCraft: (recipeId: string) => void;
  onUseOrEquip: (recipeId: string) => void;
  onClose: () => void;
}

const RECIPES_PER_PAGE = 48;

const RECIPE_CATS: Array<{ id: CraftFilterCategory; label: string }> = [
  { id: 'all', label: 'ALL' },
  { id: 'medical', label: '🩺 MEDICAL' },
  { id: 'food', label: '🍖 FOOD' },
  { id: 'water', label: '💧 WATER' },
  { id: 'power', label: '⚡ POWER & LIGHTS' },
  { id: 'floors', label: '🏢 FLOORS & STAIRS' },
  { id: 'computer', label: '💻 PC SETUPS' },
  { id: 'weapon', label: '⚔️ WEAPONS' },
  { id: 'wall', label: '🧱 WALLS & FLOORS' },
  { id: 'chest', label: '📦 CHESTS' },
  { id: 'trap', label: '🪤 TRAPS' },
  { id: 'torch', label: '🔥 TORCHES' },
  { id: 'gear', label: '🎒 GEAR' },
  { id: 'tool', label: '🛠️ TOOLS' },
];

const MAT_CATS: Array<{ id: MaterialCategory | 'all'; label: string }> = [
  { id: 'all', label: 'ALL' },
  { id: 'wood', label: 'WOOD' },
  { id: 'stone', label: 'STONE' },
  { id: 'metal', label: 'METAL' },
  { id: 'botanical', label: 'HERBS' },
  { id: 'fungi', label: 'FUNGI' },
  { id: 'animal', label: 'ANIMAL' },
  { id: 'water', label: 'WATER' },
  { id: 'fabric', label: 'FABRIC' },
  { id: 'occult', label: 'OCCULT' },
  { id: 'tech', label: 'TECH' },
];

export const CraftingDrawer: FC<CraftingDrawerProps> = ({
  hud,
  initialCategory = 'all',
  onCraft,
  onUseOrEquip,
  onClose,
}) => {
  const [tab, setTab] = useState<'craft' | 'materials'>('craft');
  const [recipeCat, setRecipeCat] = useState<CraftFilterCategory>(initialCategory);
  const [matCat, setMatCat] = useState<MaterialCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [onlyCraftable, setOnlyCraftable] = useState(false);
  const [tierFilter, setTierFilter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [page, setPage] = useState(0);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: RECIPES_CATALOG.length,
      computer: 0,
      floors: 0,
    };
    for (const rec of RECIPES_CATALOG) {
      counts[rec.category] = (counts[rec.category] ?? 0) + 1;
      if (rec.placeableKind === 'computer') counts.computer++;
      if (rec.placeableKind === 'floor' || rec.placeableKind === 'stairs' || rec.placeableKind === 'pillar') {
        counts.floors++;
      }
    }
    return counts;
  }, []);

  // Fast base filter over 50,000 recipes — decoupled from inventory ticks when onlyCraftable is off.
  const baseFilteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out = [];
    for (let i = 0; i < RECIPES_CATALOG.length; i++) {
      const rec = RECIPES_CATALOG[i];
      if (recipeCat === 'computer') {
        if (rec.placeableKind !== 'computer') continue;
      } else if (recipeCat === 'floors') {
        if (rec.placeableKind !== 'floor' && rec.placeableKind !== 'stairs' && rec.placeableKind !== 'pillar') {
          continue;
        }
      } else if (recipeCat !== 'all' && rec.category !== recipeCat) {
        continue;
      }
      if (tierFilter !== 0 && rec.tier !== tierFilter) continue;
      if (q && !RECIPE_SEARCH_INDEX[i].includes(q)) continue;
      out.push(rec);
    }
    return out;
  }, [recipeCat, tierFilter, search]);

  const allFilteredRecipes = useMemo(() => {
    if (!onlyCraftable || hud.creativeMode) return baseFilteredRecipes;
    return baseFilteredRecipes.filter((rec) => {
      if ((hud.craftedCounts[rec.id] ?? 0) > 0) return true;
      return rec.ingredients.every((ing) => (hud.inventory[ing.materialId] ?? 0) >= ing.count);
    });
  }, [baseFilteredRecipes, onlyCraftable, hud.inventory, hud.craftedCounts, hud.creativeMode]);

  const totalRecipePages = Math.max(1, Math.ceil(allFilteredRecipes.length / RECIPES_PER_PAGE));
  const safePage = Math.min(page, totalRecipePages - 1);
  const filteredRecipes = allFilteredRecipes.slice(
    safePage * RECIPES_PER_PAGE,
    (safePage + 1) * RECIPES_PER_PAGE,
  );

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MATERIALS_CATALOG.filter((mat) => {
      if (matCat !== 'all' && mat.category !== matCat) return false;
      if (q && !mat.name.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => (hud.inventory[b.id] ?? 0) - (hud.inventory[a.id] ?? 0));
  }, [matCat, search, hud.inventory]);

  return (
    <div className="fixed inset-0 z-35 flex items-center justify-center bg-[#04060a]/85 p-3 sm:p-6">
      <div className="w-full max-w-4xl h-[86vh] flex flex-col bg-[#0b1017] border-2 border-[#475569] shadow-[0_18px_50px_rgba(0,0,0,0.95)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#1e293b] bg-[#070a0f]">
          <div className="flex items-center gap-3">
            <h2 className="text-lg sm:text-xl font-bold tracking-wider text-[#f8fafc] uppercase">
              🔨 FIELD WORKBENCH {hud.creativeMode ? '✨ CREATIVE' : ''}
            </h2>
            <div className="flex border border-[#334155]">
              <button
                type="button"
                onClick={() => setTab('craft')}
                className="px-3 py-1 font-mono-hud text-xs font-bold uppercase cursor-pointer"
                style={{
                  backgroundColor: tab === 'craft' ? '#b91c1c' : '#0f172a',
                  color: '#f8fafc',
                }}
              >
                CRAFTABLES ({hud.totalCraftablesCatalog.toLocaleString()})
              </button>
              <button
                type="button"
                onClick={() => setTab('materials')}
                className="px-3 py-1 font-mono-hud text-xs font-bold uppercase cursor-pointer"
                style={{
                  backgroundColor: tab === 'materials' ? '#0284c7' : '#0f172a',
                  color: '#f8fafc',
                }}
              >
                MATERIALS ({hud.totalMaterialsFound}/{hud.totalMaterialsCatalog})
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] font-mono-hud text-xs font-bold text-[#f8fafc] cursor-pointer"
          >
            CLOSE · PC: [C / ESC] | Mobile: [TAP]
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="px-4 py-2.5 border-b border-[#1e293b] flex flex-col gap-2 bg-[#090d14]">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              data-testid="crafting-search-input"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder={
                tab === 'craft'
                  ? `Search ${hud.totalCraftablesCatalog.toLocaleString()} craftables (ramen, stew, pie, bandage, tourniquet, antibiotic, splint, wire)...`
                  : `Search ${hud.totalMaterialsCatalog.toLocaleString()} materials...`
              }
              className="flex-1 min-w-[200px] px-3 py-1.5 bg-[#06080b] border border-[#334155] font-mono-hud text-xs text-[#f1f5f9] focus:outline-none focus:border-[#38bdf8]"
            />
            {tab === 'craft' && (
              <>
                <div className="flex border border-[#334155]">
                  {([0, 1, 2, 3, 4] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      data-testid={`craft-tier-${t}`}
                      onClick={() => {
                        setTierFilter(t);
                        setPage(0);
                      }}
                      className="px-2 py-1.5 font-mono-hud text-[10px] font-bold uppercase cursor-pointer"
                      style={{
                        backgroundColor: tierFilter === t ? '#0f766e' : '#0f172a',
                        color: tierFilter === t ? '#f0fdfa' : '#94a3b8',
                      }}
                    >
                      {t === 0 ? 'ALL T' : `T${t}`}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOnlyCraftable((v) => !v);
                    setPage(0);
                  }}
                  className="px-3 py-1.5 border font-mono-hud text-xs font-bold uppercase cursor-pointer"
                  style={{
                    backgroundColor: onlyCraftable ? '#15803d' : '#0f172a',
                    borderColor: onlyCraftable ? '#86efac' : '#334155',
                    color: '#f8fafc',
                  }}
                >
                  {onlyCraftable ? '✓ CRAFTABLE / OWNED ONLY' : `SHOW ALL ${hud.totalCraftablesCatalog.toLocaleString()}`}
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(tab === 'craft' ? RECIPE_CATS : MAT_CATS).map((c) => {
              const active = tab === 'craft' ? recipeCat === c.id : matCat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  data-testid={tab === 'craft' ? `craft-cat-${c.id}` : `mat-cat-${c.id}`}
                  onClick={() => {
                    if (tab === 'craft') {
                      setRecipeCat(c.id as CraftFilterCategory);
                      setPage(0);
                    } else {
                      setMatCat(c.id as MaterialCategory | 'all');
                    }
                  }}
                  className="px-2 py-1 border font-mono-hud text-[10px] font-bold uppercase cursor-pointer"
                  style={{
                    backgroundColor: active ? '#1e293b' : '#06080b',
                    borderColor: active ? '#f59e0b' : '#1e293b',
                    color: active ? '#fde68a' : '#94a3b8',
                  }}
                >
                  {c.label}
                  {tab === 'craft' ? ` (${(categoryCounts[c.id] ?? 0).toLocaleString()})` : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {tab === 'craft' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 font-mono-hud text-[10px] text-[#94a3b8]">
                <span data-testid="craft-pagination-info">
                  Showing{' '}
                  {(allFilteredRecipes.length === 0 ? 0 : safePage * RECIPES_PER_PAGE + 1).toLocaleString()}–
                  {Math.min(allFilteredRecipes.length, (safePage + 1) * RECIPES_PER_PAGE).toLocaleString()} of{' '}
                  {allFilteredRecipes.length.toLocaleString()} recipes
                </span>
                {totalRecipePages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage === 0}
                      onClick={() => setPage(0)}
                      className="px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#f8fafc] disabled:opacity-35 cursor-pointer"
                    >
                      « FIRST
                    </button>
                    <button
                      type="button"
                      disabled={safePage === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="px-2 py-0.5 bg-[#0f172a] border border-[#334155] text-[#f8fafc] disabled:opacity-35 cursor-pointer"
                    >
                      ◀ PREV
                    </button>
                    <span className="px-1">
                      {(safePage + 1).toLocaleString()}/{totalRecipePages.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalRecipePages - 1}
                      onClick={() => setPage((p) => Math.min(totalRecipePages - 1, p + 1))}
                      className="px-2 py-0.5 bg-[#0f172a] border border-[#334155] text-[#f8fafc] disabled:opacity-35 cursor-pointer"
                    >
                      NEXT ▶
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalRecipePages - 1}
                      onClick={() => setPage(totalRecipePages - 1)}
                      className="px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#f8fafc] disabled:opacity-35 cursor-pointer"
                    >
                      LAST »
                    </button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredRecipes.map((rec) => {
                const canCraft = hud.creativeMode || rec.ingredients.every(
                  (ing) => (hud.inventory[ing.materialId] ?? 0) >= ing.count,
                );
                const ownedCount = hud.creativeMode ? Math.max(99, hud.craftedCounts[rec.id] ?? 0) : (hud.craftedCounts[rec.id] ?? 0);
                const isEquipped = hud.equippedWeaponId === rec.id;

                return (
                  <div
                    key={rec.id}
                    className="bg-[#06090f] border p-3 flex flex-col justify-between gap-2"
                    style={{
                      borderColor: canCraft ? '#22c55e' : ownedCount > 0 ? '#38bdf8' : '#1e293b',
                    }}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-sm text-[#f8fafc]">
                          {rec.emoji} {rec.name}
                        </div>
                        <div className="font-mono-hud text-[10px] px-1.5 py-0.5 bg-[#111827] border border-[#334155] text-[#cbd5e1] shrink-0">
                          T{rec.tier} {ownedCount > 0 ? `· x${ownedCount}` : ''}
                        </div>
                      </div>
                      {rec.medicalTool && (
                        <div
                          className="font-mono-hud text-[9px] font-bold mt-0.5"
                          style={{ color: rec.selfUsable ? '#86efac' : '#fdba74' }}
                        >
                          {rec.selfUsable ? '✓ USABLE ON SELF & TEAMMATES IRL' : '🤝 TEAMMATE-ONLY IRL (AVAILABLE IN SOLO)'}
                        </div>
                      )}
                      {rec.setupTier && (
                        <div
                          className="font-mono-hud text-[9px] font-bold mt-0.5"
                          style={{
                            color:
                              rec.setupTier === 'poor'
                                ? '#fdba74'
                                : rec.setupTier === 'budget'
                                  ? '#93c5fd'
                                  : rec.setupTier === 'mid'
                                    ? '#c084fc'
                                    : rec.setupTier === 'rich'
                                      ? '#4ade80'
                                      : '#facc15',
                          }}
                        >
                          {rec.setupTier === 'poor'
                            ? '💸 POOR SETUP TIER · SUPPORTS CHROME & WIN 10'
                            : rec.setupTier === 'budget'
                              ? '🗄️ BUDGET SETUP TIER · SUPPORTS CHROME & WIN 10'
                              : rec.setupTier === 'mid'
                                ? '🎮 MID/GAMER SETUP · SUPPORTS CHROME & WIN 10'
                                : rec.setupTier === 'rich'
                                  ? '💼 RICH MOGUL SETUP · SUPPORTS CHROME & WIN 10'
                                  : '👑 FILTHY RICH BILLIONAIRE RIG · CHROME & WIN 10'}
                        </div>
                      )}
                      <div className="text-[11px] text-[#94a3b8] mt-1">{rec.description}</div>

                      {(rec.healHp || rec.restoreHunger || rec.restoreThirst || rec.restoreEnergy || rec.restoreSanity || rec.batteryBoost || rec.speedBoostSec) && (
                        <div className="flex flex-wrap gap-1 mt-1.5 font-mono-hud text-[9px]">
                          {rec.healHp ? <span className="px-1.5 py-0.5 bg-[#052e16] border border-[#22c55e]/50 text-[#86efac]">❤️ +{rec.healHp} HP</span> : null}
                          {rec.restoreHunger ? <span className="px-1.5 py-0.5 bg-[#431407] border border-[#f97316]/50 text-[#fdba74]">🍖 +{rec.restoreHunger} HGR</span> : null}
                          {rec.restoreThirst ? <span className="px-1.5 py-0.5 bg-[#082f49] border border-[#38bdf8]/50 text-[#7dd3fc]">💧 +{rec.restoreThirst} THR</span> : null}
                          {rec.restoreEnergy ? <span className="px-1.5 py-0.5 bg-[#422006] border border-[#eab308]/50 text-[#fde047]">⚡ +{rec.restoreEnergy} ENR</span> : null}
                          {rec.restoreSanity ? <span className="px-1.5 py-0.5 bg-[#2e1065] border border-[#a855f7]/50 text-[#d8b4fe]">🧠 +{rec.restoreSanity} SAN</span> : null}
                          {rec.batteryBoost ? <span className="px-1.5 py-0.5 bg-[#1e293b] border border-[#94a3b8]/50 text-[#e2e8f0]">🔋 +{rec.batteryBoost}% BAT</span> : null}
                          {rec.speedBoostSec ? <span className="px-1.5 py-0.5 bg-[#164e63] border border-[#22d3ee]/50 text-[#67e8f9]">💨 {rec.speedBoostSec}s SPD</span> : null}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {rec.ingredients.map((ing) => {
                          const mat = MATERIALS_BY_ID.get(ing.materialId);
                          const have = hud.inventory[ing.materialId] ?? 0;
                          const enough = hud.creativeMode || have >= ing.count;
                          return (
                            <span
                              key={ing.materialId}
                              className="px-1.5 py-0.5 border font-mono-hud text-[10px]"
                              style={{
                                backgroundColor: enough ? 'rgba(21,128,61,0.18)' : 'rgba(127,29,29,0.2)',
                                borderColor: enough ? '#15803d' : '#7f1d1d',
                                color: enough ? '#86efac' : '#fca5a5',
                              }}
                            >
                              {mat?.emoji} {mat?.name ?? ing.materialId} {hud.creativeMode ? '∞' : `${have}/${ing.count}`}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!canCraft}
                        onClick={() => onCraft(rec.id)}
                        className="px-3 py-1 font-mono-hud text-xs font-bold uppercase border cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        style={{
                          backgroundColor: canCraft ? '#15803d' : '#111827',
                          borderColor: canCraft ? '#86efac' : '#334155',
                          color: '#f8fafc',
                        }}
                      >
                        {hud.creativeMode ? 'GET (CREATIVE)' : 'CRAFT'}
                      </button>

                      {ownedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onUseOrEquip(rec.id);
                            if (rec.placeableKind || rec.isWireTool) onClose();
                          }}
                          className="px-3 py-1 bg-[#0284c7] hover:bg-[#0ea5e9] border border-[#7dd3fc]/50 font-mono-hud text-xs font-bold text-[#f8fafc] uppercase cursor-pointer"
                        >
                          {rec.isWireTool
                            ? '🔌 EQUIP WIRE'
                            : rec.placeableKind
                              ? 'PLACE IN WORLD'
                              : rec.category === 'weapon'
                                ? isEquipped
                                  ? '✓ EQUIPPED'
                                  : 'EQUIP'
                                : 'USE'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
              {allFilteredRecipes.length === 0 && (
                <div className="p-8 text-center font-mono-hud text-xs text-[#64748b]">
                  No recipes match your current search or filter.
                </div>
              )}
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {filteredMaterials.map((mat) => {
                const count = hud.inventory[mat.id] ?? 0;
                return (
                  <div
                    key={mat.id}
                    className="bg-[#06090f] border px-2.5 py-2 flex items-center justify-between gap-2"
                    style={{ borderColor: count > 0 ? '#475569' : '#111827', opacity: count > 0 ? 1 : 0.6 }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#f1f5f9] truncate">
                        {mat.emoji} {mat.name}
                      </div>
                      <div className="font-mono-hud text-[10px] text-[#94a3b8] uppercase">
                        T{mat.tier} · {mat.category}
                      </div>
                    </div>
                    <div
                      className="font-mono-hud text-sm font-bold tabular-nums shrink-0"
                      style={{ color: count > 0 ? '#fde047' : '#475569' }}
                    >
                      x{count}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
