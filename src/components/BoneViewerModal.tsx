import { useMemo, useState, type FC } from 'react';
import {
  ANATOMY_SYSTEMS,
  CORPSE_STAGES,
  ORIGINAL_ANATOMY_COUNT,
  SUPPLEMENTAL_ANATOMY_COUNT,
  formatCorpseElapsed,
  getAllAnatomyParts,
  getAnatomyPartMeta,
  getPartRuntimeState,
  isPostMortemStatus,
  type AnatomyPartStatus,
  type AnatomySystemId,
} from '../game/humanAnatomy';
import type { BodyPartId, BodyPartState, HudSnapshot, MedicalToolId } from '../game/types';

export type BoneViewerTab = 'skeleton' | 'parts' | 'corpse';

interface BoneViewerModalProps {
  hud: HudSnapshot;
  initialTab?: BoneViewerTab;
  onUseMedicalTool: (
    toolId: MedicalToolId,
    partId?: BodyPartId,
    targetRemoteId?: string,
  ) => { ok: boolean; message: string };
  onDamageAnatomyPart?: (partIndex: number, amount?: number) => void;
  onRepairAnatomyPart?: (partIndex: number, amount?: number) => void;
  onScrubCorpse?: (targetSeconds: number) => void;
  onResetCorpse?: () => void;
  onOpenCrafting: (category?: 'medical') => void;
  onClose: () => void;
}

interface MedicalToolMeta {
  id: MedicalToolId;
  recipeId: string;
  emoji: string;
  name: string;
  selfUsable: boolean;
  ruleTag: string;
  description: string;
}

const MEDICAL_TOOLS: MedicalToolMeta[] = [
  {
    id: 'bandage',
    recipeId: 'rec_med_bandage',
    emoji: '🩹',
    name: 'Bandage',
    selfUsable: true,
    ruleTag: 'SELF + CO-OP',
    description: 'Stops active bleeding on any injured body part & vascular sub-parts.',
  },
  {
    id: 'splint',
    recipeId: 'rec_med_splint',
    emoji: '🦴',
    name: 'Splint',
    selfUsable: true,
    ruleTag: 'SELF + CO-OP',
    description: 'Stabilizes broken bones, joints, and ligaments in arms or legs.',
  },
  {
    id: 'blood_bag',
    recipeId: 'rec_med_blood_bag',
    emoji: '🩸',
    name: 'Blood Bag',
    selfUsable: true,
    ruleTag: 'SELF + CO-OP',
    description: 'Restores +38% blood, RBCs, plasma & oxygenation.',
  },
  {
    id: 'medkit',
    recipeId: 'rec_med_medkit',
    emoji: '🧰',
    name: 'Medkit',
    selfUsable: true,
    ruleTag: 'SELF + CO-OP',
    description: 'Restores HP & blood, seals bleeds, repairs internal tissues & organs.',
  },
  {
    id: 'prosthetic_leg',
    recipeId: 'rec_med_prosthetic_leg',
    emoji: '🦿',
    name: 'Prosthetic Leg',
    selfUsable: true,
    ruleTag: 'SELF + CO-OP (≥50% BLOOD)',
    description: 'Replaces a torn/missing leg once blood is ≥ 50%.',
  },
  {
    id: 'defibrillator',
    recipeId: 'rec_med_defibrillator',
    emoji: '⚡',
    name: 'Defibrillator',
    selfUsable: false,
    ruleTag: 'CO-OP TEAMMATE ONLY IRL',
    description: 'Restarts myocardium, SA/AV nodes, and revives stopped hearts.',
  },
  {
    id: 'heal_dart',
    recipeId: 'rec_med_heal_dart',
    emoji: '🎯',
    name: 'Heal Dart',
    selfUsable: false,
    ruleTag: 'RANGED DART',
    description: 'Fires a ranged healing dart at distant teammates in 3D.',
  },
  {
    id: 'adrenaline',
    recipeId: 'rec_med_adrenaline',
    emoji: '💉',
    name: 'Adrenaline',
    selfUsable: false,
    ruleTag: 'CO-OP ONLY (≥45% BLOOD)',
    description: 'Wakes knocked-out players & kickstarts CNS/hormonal pathways.',
  },
  {
    id: 'stitch_kit',
    recipeId: 'rec_med_stitch_kit',
    emoji: '🧵',
    name: 'Stitch Kit',
    selfUsable: false,
    ruleTag: 'CO-OP CLOSE RANGE (≤3.5M)',
    description: 'Reattaches torn muscles, nerves, vessels & limbs when close.',
  },
];

const REGION_OPTIONS: readonly { id: BodyPartId | 'all'; label: string }[] = [
  { id: 'all', label: 'All Regions' },
  { id: 'head', label: 'Head / Brain / Mouth' },
  { id: 'torso', label: 'Torso / Organs' },
  { id: 'leftArm', label: 'Left Arm' },
  { id: 'rightArm', label: 'Right Arm' },
  { id: 'leftLeg', label: 'Left Leg' },
  { id: 'rightLeg', label: 'Right Leg' },
];

const STATUS_BADGE_COLORS: Record<AnatomyPartStatus, string> = {
  intact: '#22c55e',
  stressed: '#eab308',
  bruised: '#f97316',
  fractured: '#f59e0b',
  bleeding: '#ef4444',
  torn: '#dc2626',
  failing: '#f43f5e',
  necrotic: '#991b1b',
  rigor: '#a78bfa',
  livor: '#7e22ce',
  autolyzed: '#84cc16',
  skeletonized: '#cbd5e1',
  departed: '#c084fc',
};

const PARTS_PER_PAGE = 90;

function partFillColor(part: BodyPartState): string {
  if (part.prosthetic) return '#38bdf8';
  if (part.torn) return '#7f1d1d';
  if (part.bleeding) return '#ef4444';
  if (part.broken) return '#f59e0b';
  if (part.hp < 70) return '#fb923c';
  return '#22c55e';
}

function partStatusText(part: BodyPartState): string {
  if (part.prosthetic) return 'PROSTHETIC';
  if (part.torn) return 'TORN / MISSING';
  const tags: string[] = [];
  if (part.bleeding) tags.push('BLEEDING');
  if (part.broken) tags.push('BROKEN BONE');
  if (tags.length === 0) return part.hp >= 95 ? 'INTACT' : `BRUISED (${part.hp}%)`;
  return tags.join(' + ');
}

export const BoneViewerModal: FC<BoneViewerModalProps> = ({
  hud,
  initialTab = 'skeleton',
  onUseMedicalTool,
  onDamageAnatomyPart,
  onRepairAnatomyPart,
  onScrubCorpse,
  onResetCorpse,
  onOpenCrafting,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<BoneViewerTab>(initialTab);
  const [targetId, setTargetId] = useState<string>('self');
  const [selectedPart, setSelectedPart] = useState<BodyPartId>('leftLeg');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Full anatomy explorer state
  const [searchQuery, setSearchQuery] = useState('');
  const [systemFilter, setSystemFilter] = useState<AnatomySystemId | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<BodyPartId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'damaged' | 'vital' | 'postmortem'>('all');
  const [page, setPage] = useState(0);
  const [selectedAnatomyIdx, setSelectedAnatomyIdx] = useState<number>(
    hud.anatomyLastDamagedPartIndex ?? 0,
  );

  const allParts = useMemo(() => getAllAnatomyParts(), []);

  const selectedPeer =
    targetId !== 'self'
      ? hud.remotePlayers.find((rp) => rp.id === targetId) ?? null
      : null;

  const activeParts = selectedPeer ? selectedPeer.bodyParts : hud.bodyParts;
  const activeBpm = selectedPeer ? Math.round(selectedPeer.heartBpm) : hud.heartBpm;
  const activeBlood = selectedPeer ? Math.round(selectedPeer.bloodPct) : hud.bloodPct;
  const activeHeartStopped = selectedPeer ? selectedPeer.heartStopped : hud.heartStopped;

  const internalByRegion = useMemo(() => {
    const counts: Record<BodyPartId, number> = {
      head: 0,
      torso: 0,
      leftArm: 0,
      rightArm: 0,
      leftLeg: 0,
      rightLeg: 0,
    };
    for (const k of Object.keys(hud.anatomyDamagedMap)) {
      const meta = allParts[Number(k)];
      if (meta) counts[meta.region]++;
    }
    return counts;
  }, [allParts, hud.anatomyDamagedMap]);

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allParts.filter((part) => {
      if (systemFilter !== 'all' && part.system !== systemFilter) return false;
      if (regionFilter !== 'all' && part.region !== regionFilter) return false;
      const runtime = hud.anatomyDamagedMap[part.index];
      if (statusFilter === 'damaged' && !runtime) return false;
      if (statusFilter === 'vital' && !part.vital) return false;
      if (statusFilter === 'postmortem' && (!runtime || !isPostMortemStatus(runtime.status))) {
        return false;
      }
      if (q) {
        return (
          part.name.toLowerCase().includes(q) ||
          part.systemLabel.toLowerCase().includes(q) ||
          part.region.toLowerCase().includes(q) ||
          part.functionText.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allParts, hud.anatomyDamagedMap, regionFilter, searchQuery, statusFilter, systemFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredParts.length / PARTS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const pageSlice = filteredParts.slice(
    safePage * PARTS_PER_PAGE,
    (safePage + 1) * PARTS_PER_PAGE,
  );

  const inspectedMeta = getAnatomyPartMeta(selectedAnatomyIdx);
  const inspectedRuntime = getPartRuntimeState(
    {
      totalParts: hud.anatomyTotalParts,
      parts: hud.anatomyDamagedMap,
      lastDamagedPartIndex: hud.anatomyLastDamagedPartIndex,
      corpse: hud.anatomyCorpseState,
    },
    inspectedMeta.index,
  );

  const corpse = hud.anatomyCorpseState;
  const postMortemCount = useMemo(() => {
    let n = 0;
    for (const v of Object.values(hud.anatomyDamagedMap)) {
      if (isPostMortemStatus(v.status)) n++;
    }
    return n;
  }, [hud.anatomyDamagedMap]);

  return (
    <div className="fixed inset-0 z-35 flex items-center justify-center bg-[#04060a]/88 p-2 sm:p-4">
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#0b1017] border-2 border-[#475569] shadow-[0_20px_60px_rgba(0,0,0,0.95)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#1e293b] bg-[#070a0f]">
          <div className="flex items-center gap-3">
            <span className="text-xl" aria-hidden="true">🩻</span>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-wider text-[#f8fafc] uppercase">
                ANATOMY, VITALS & CORPSE SCANNER
              </h2>
              <div className="font-mono-hud text-[10px] text-[#94a3b8]">
                {allParts.length.toLocaleString()} internal parts ({ORIGINAL_ANATOMY_COUNT.toLocaleString()} uploaded + {SUPPLEMENTAL_ANATOMY_COUNT.toLocaleString()} added mouth/brain/organs/soul) · Not rendered on 3D avatar
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hud.phase !== 'gameover' && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCrafting('medical');
                }}
                className="px-3 py-1.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#f59e0b]/60 font-mono-hud text-xs font-bold text-[#fde68a] cursor-pointer"
              >
                🔨 CRAFT MEDS
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] font-mono-hud text-xs font-bold text-[#f8fafc] cursor-pointer"
            >
              CLOSE · PC: [K / ESC] | Mobile: [TAP]
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="px-4 py-2 border-b border-[#1e293b] bg-[#090d14] flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="anatomy-tab-skeleton"
            onClick={() => setActiveTab('skeleton')}
            className="px-3 py-1.5 border font-mono-hud text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: activeTab === 'skeleton' ? '#0284c7' : '#0f172a',
              borderColor: activeTab === 'skeleton' ? '#7dd3fc' : '#334155',
              color: '#f8fafc',
            }}
          >
            🩻 SKELETON & MEDS
          </button>
          <button
            type="button"
            data-testid="anatomy-tab-parts"
            onClick={() => setActiveTab('parts')}
            className="px-3 py-1.5 border font-mono-hud text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: activeTab === 'parts' ? '#0d9488' : '#0f172a',
              borderColor: activeTab === 'parts' ? '#5eead4' : '#334155',
              color: '#f8fafc',
            }}
          >
            🧬 ALL {allParts.length.toLocaleString()} PARTS
            {hud.anatomyDamagedCount > 0 ? ` (${hud.anatomyDamagedCount}⚠)` : ''}
          </button>
          <button
            type="button"
            data-testid="anatomy-tab-corpse"
            onClick={() => setActiveTab('corpse')}
            className="px-3 py-1.5 border font-mono-hud text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: activeTab === 'corpse' ? '#6b21a8' : '#0f172a',
              borderColor: activeTab === 'corpse' ? '#d8b4fe' : '#334155',
              color: '#f8fafc',
            }}
          >
            ⚰️ CORPSE {corpse.isCorpse ? `(${corpse.stage.toUpperCase()})` : '(PREVIEW)'}
          </button>

          <div className="ml-auto flex flex-wrap items-center gap-2 font-mono-hud text-[10px]">
            <span className="text-[#94a3b8]">
              DAMAGED: <strong className="text-[#f87171]">{hud.anatomyDamagedCount}</strong>
            </span>
            <span className="text-[#94a3b8]">
              VITAL: <strong className="text-[#fbbf24]">{hud.anatomyVitalDamagedCount}</strong>
            </span>
            <span className="text-[#94a3b8]">
              POST-MORTEM: <strong className="text-[#c084fc]">{postMortemCount}</strong>
            </span>
          </div>
        </div>

        {/* === TAB 1: SKELETON & MEDS === */}
        {activeTab === 'skeleton' && (
          <>
            <div className="px-4 py-1.5 border-b border-[#1e293b] bg-[#06090f] flex flex-wrap items-center gap-2">
              <span className="font-mono-hud text-[10px] text-[#94a3b8] uppercase">PATIENT:</span>
              <button
                type="button"
                onClick={() => setTargetId('self')}
                className="px-2.5 py-1 border font-mono-hud text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: targetId === 'self' ? '#0284c7' : '#0f172a',
                  borderColor: targetId === 'self' ? '#7dd3fc' : '#334155',
                  color: '#f8fafc',
                }}
              >
                🧍 SELF ({hud.localPlayerName})
              </button>
              {hud.remotePlayers.map((rp) => (
                <button
                  key={rp.id}
                  type="button"
                  onClick={() => setTargetId(rp.id)}
                  className="px-2.5 py-1 border font-mono-hud text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: targetId === rp.id ? '#b91c1c' : '#0f172a',
                    borderColor: rp.downed || rp.heartStopped ? '#ef4444' : '#334155',
                    color: '#f8fafc',
                  }}
                >
                  🧑‍🤝‍🧑 {rp.name} {rp.heartStopped ? '💔 ARREST' : rp.downed ? '🆘 DOWNED' : `(${Math.round(rp.bloodPct)}% 🩸)`}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Left: Skeleton + Vitals */}
              <div className="md:col-span-5 flex flex-col gap-3 bg-[#06090f] border border-[#1e293b] p-3">
                <div className="grid grid-cols-2 gap-2 tabular-nums">
                  <div className="p-2 bg-[#0b111b] border border-[#334155]">
                    <div className="font-mono-hud text-[10px] text-[#94a3b8]">💓 HEART RATE</div>
                    <div
                      className="font-mono-hud text-xl font-bold mt-0.5"
                      style={{
                        color:
                          activeHeartStopped || activeBpm >= 180
                            ? '#ef4444'
                            : activeBpm >= 130
                              ? '#f59e0b'
                              : '#34d399',
                      }}
                    >
                      {activeHeartStopped ? '0 BPM (STOP)' : `${activeBpm} BPM`}
                    </div>
                  </div>
                  <div className="p-2 bg-[#0b111b] border border-[#334155]">
                    <div className="font-mono-hud text-[10px] text-[#94a3b8]">🩸 BLOOD VOLUME</div>
                    <div className="font-mono-hud text-xl font-bold mt-0.5 text-[#f87171]">
                      {activeBlood}%
                    </div>
                    <div className="w-full h-1.5 bg-[#111827] mt-1 overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.max(0, Math.min(100, activeBlood))}%`,
                          backgroundColor: activeBlood <= 25 ? '#dc2626' : '#ef4444',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center bg-[#04070c] border border-[#1e293b] p-2.5 relative">
                  <svg viewBox="0 0 220 300" className="w-32 sm:w-36 h-auto select-none" role="img" aria-label="Body Bone Trauma Diagram">
                    <path d="M110 10 V290 M20 80 H200 M20 155 H200 M20 225 H200" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 4" />
                    <g onClick={() => setSelectedPart('head')} className="cursor-pointer">
                      <rect x="88" y="16" width="44" height="46" rx="14" fill={partFillColor(activeParts.head)} fillOpacity="0.25" stroke={selectedPart === 'head' ? '#ffffff' : partFillColor(activeParts.head)} strokeWidth={selectedPart === 'head' ? '3' : '2'} />
                      <circle cx="101" cy="36" r="4" fill="#06090f" />
                      <circle cx="119" cy="36" r="4" fill="#06090f" />
                      <path d="M102 52 H118" stroke={partFillColor(activeParts.head)} strokeWidth="2" />
                    </g>
                    <g onClick={() => setSelectedPart('torso')} className="cursor-pointer">
                      <rect x="74" y="70" width="72" height="82" rx="8" fill={partFillColor(activeParts.torso)} fillOpacity="0.22" stroke={selectedPart === 'torso' ? '#ffffff' : partFillColor(activeParts.torso)} strokeWidth={selectedPart === 'torso' ? '3' : '2'} />
                      <line x1="110" y1="68" x2="110" y2="152" stroke={partFillColor(activeParts.torso)} strokeWidth="4" />
                      <path d="M84 86 H136 M82 102 H138 M86 118 H134 M90 134 H130" stroke={partFillColor(activeParts.torso)} strokeWidth="3" strokeLinecap="round" />
                    </g>
                    <g onClick={() => setSelectedPart('leftArm')} className="cursor-pointer">
                      <rect x="152" y="72" width="24" height="86" rx="8" fill={partFillColor(activeParts.leftArm)} fillOpacity="0.25" stroke={selectedPart === 'leftArm' ? '#ffffff' : partFillColor(activeParts.leftArm)} strokeWidth={selectedPart === 'leftArm' ? '3' : '2'} strokeDasharray={activeParts.leftArm.torn ? '4 4' : undefined} />
                      <line x1="164" y1="80" x2="164" y2="150" stroke={partFillColor(activeParts.leftArm)} strokeWidth="4" />
                    </g>
                    <g onClick={() => setSelectedPart('rightArm')} className="cursor-pointer">
                      <rect x="44" y="72" width="24" height="86" rx="8" fill={partFillColor(activeParts.rightArm)} fillOpacity="0.25" stroke={selectedPart === 'rightArm' ? '#ffffff' : partFillColor(activeParts.rightArm)} strokeWidth={selectedPart === 'rightArm' ? '3' : '2'} strokeDasharray={activeParts.rightArm.torn ? '4 4' : undefined} />
                      <line x1="56" y1="80" x2="56" y2="150" stroke={partFillColor(activeParts.rightArm)} strokeWidth="4" />
                    </g>
                    <g onClick={() => setSelectedPart('rightLeg')} className="cursor-pointer">
                      <rect x="74" y="158" width="30" height="120" rx="8" fill={partFillColor(activeParts.rightLeg)} fillOpacity="0.25" stroke={selectedPart === 'rightLeg' ? '#ffffff' : partFillColor(activeParts.rightLeg)} strokeWidth={selectedPart === 'rightLeg' ? '3' : '2'} strokeDasharray={activeParts.rightLeg.torn ? '5 4' : undefined} />
                      <line x1="89" y1="168" x2="89" y2="266" stroke={partFillColor(activeParts.rightLeg)} strokeWidth="5" />
                      {activeParts.rightLeg.broken && <path d="M80 212 L96 220 L82 228" stroke="#fef08a" strokeWidth="2.5" fill="none" />}
                    </g>
                    <g onClick={() => setSelectedPart('leftLeg')} className="cursor-pointer">
                      <rect x="116" y="158" width="30" height="120" rx="8" fill={partFillColor(activeParts.leftLeg)} fillOpacity="0.25" stroke={selectedPart === 'leftLeg' ? '#ffffff' : partFillColor(activeParts.leftLeg)} strokeWidth={selectedPart === 'leftLeg' ? '3' : '2'} strokeDasharray={activeParts.leftLeg.torn ? '5 4' : undefined} />
                      <line x1="131" y1="168" x2="131" y2="266" stroke={partFillColor(activeParts.leftLeg)} strokeWidth="5" />
                      {activeParts.leftLeg.broken && <path d="M122 212 L138 220 L124 228" stroke="#fef08a" strokeWidth="2.5" fill="none" />}
                    </g>
                  </svg>

                  <div className="w-full mt-2 p-2 bg-[#0b111b] border border-[#334155] flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono-hud text-xs font-bold text-[#f8fafc]">
                        {activeParts[selectedPart].label.toUpperCase()}
                      </div>
                      <div className="font-mono-hud text-[10px] font-bold" style={{ color: partFillColor(activeParts[selectedPart]) }}>
                        {partStatusText(activeParts[selectedPart])}
                      </div>
                      <div className="font-mono-hud text-[9px] text-[#94a3b8] mt-0.5">
                        Internal affected: {internalByRegion[selectedPart]} parts
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-mono-hud text-sm font-bold text-[#e2e8f0] tabular-nums">
                        {activeParts[selectedPart].hp}%
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setRegionFilter(selectedPart);
                          setActiveTab('parts');
                          setPage(0);
                        }}
                        className="px-2 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#38bdf8]/50 font-mono-hud text-[9px] text-[#7dd3fc] cursor-pointer"
                      >
                        INSPECT PARTS →
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: 9 Realistic Medical Tools */}
              <div className="md:col-span-7 flex flex-col gap-2.5">
                {feedback && (
                  <div
                    className="px-3 py-2 border font-mono-hud text-xs font-bold"
                    style={{
                      backgroundColor: feedback.ok ? 'rgba(21,128,61,0.22)' : 'rgba(127,29,29,0.28)',
                      borderColor: feedback.ok ? '#4ade80' : '#f87171',
                      color: feedback.ok ? '#bbf7d0' : '#fecaca',
                    }}
                  >
                    {feedback.text}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MEDICAL_TOOLS.map((tool) => {
                    const count = hud.creativeMode ? 99 : (hud.craftedCounts[tool.recipeId] ?? 0);
                    const disabledBySelfRule = targetId === 'self' && !tool.selfUsable && tool.id !== 'heal_dart';
                    const canClick = count > 0;

                    return (
                      <div
                        key={tool.id}
                        className="bg-[#06090f] border p-2.5 flex flex-col justify-between gap-2"
                        style={{
                          borderColor: disabledBySelfRule ? '#334155' : count > 0 ? '#0ea5e9' : '#1e293b',
                          opacity: count > 0 ? 1 : 0.72,
                        }}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-bold text-xs sm:text-sm text-[#f8fafc]">
                              {tool.emoji} {tool.name}
                            </div>
                            <span className="font-mono-hud text-[10px] px-1.5 py-0.5 bg-[#111827] border border-[#334155] text-[#fde047] tabular-nums">
                              {hud.creativeMode ? '∞' : `x${count}`}
                            </span>
                          </div>
                          <div
                            className="font-mono-hud text-[9px] font-bold mt-0.5"
                            style={{ color: tool.selfUsable ? '#86efac' : '#fdba74' }}
                          >
                            {tool.ruleTag}
                          </div>
                          <div className="text-[11px] text-[#94a3b8] mt-1 leading-snug">
                            {tool.description}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!canClick}
                          onClick={() => {
                            const res = onUseMedicalTool(tool.id, selectedPart, targetId);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          className="w-full py-1.5 font-mono-hud text-[11px] font-bold uppercase border cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: disabledBySelfRule
                              ? '#1e293b'
                              : targetId === 'self'
                                ? '#0284c7'
                                : '#b91c1c',
                            borderColor: disabledBySelfRule ? '#475569' : '#7dd3fc',
                            color: '#f8fafc',
                          }}
                        >
                          {count <= 0
                            ? 'NONE CRAFTED'
                            : targetId === 'self'
                              ? tool.id === 'heal_dart'
                                ? 'FIRE DART'
                                : tool.selfUsable
                                  ? `APPLY TO ${activeParts[selectedPart].label.toUpperCase()}`
                                  : 'CO-OP ONLY IRL (CHECK)'
                              : `USE ON TEAMMATE`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}

        {/* === TAB 2: ALL PARTS EXPLORER === */}
        {activeTab === 'parts' && (
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Search & Filters */}
            <div className="p-3 border-b border-[#1e293b] bg-[#070a0f] flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  data-testid="anatomy-search-input"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Search femur, Brodmann, uvula, taste buds, ATP, chakra, soul, Atman..."
                  className="flex-1 min-w-[200px] px-3 py-1.5 bg-[#0b1017] border border-[#334155] font-mono-hud text-xs text-[#f8fafc] focus:outline-none focus:border-[#38bdf8]"
                />
                <select
                  value={regionFilter}
                  onChange={(e) => {
                    setRegionFilter(e.target.value as BodyPartId | 'all');
                    setPage(0);
                  }}
                  className="px-2 py-1.5 bg-[#0b1017] border border-[#334155] font-mono-hud text-xs text-[#f8fafc]"
                >
                  {REGION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {(['all', 'damaged', 'vital', 'postmortem'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setStatusFilter(mode);
                      setPage(0);
                    }}
                    className="px-2 py-1.5 border font-mono-hud text-[10px] font-bold uppercase cursor-pointer"
                    style={{
                      backgroundColor: statusFilter === mode ? '#0d9488' : '#0f172a',
                      borderColor: statusFilter === mode ? '#5eead4' : '#334155',
                      color: '#f8fafc',
                    }}
                  >
                    {mode === 'postmortem' ? 'Post-Mortem' : mode}
                  </button>
                ))}
              </div>

              {/* 18-System Filter Chips */}
              <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    setSystemFilter('all');
                    setPage(0);
                  }}
                  className="px-2 py-0.5 border font-mono-hud text-[10px] cursor-pointer"
                  style={{
                    backgroundColor: systemFilter === 'all' ? '#0284c7' : '#0f172a',
                    borderColor: systemFilter === 'all' ? '#7dd3fc' : '#334155',
                    color: '#f8fafc',
                  }}
                >
                  ALL ({allParts.length})
                </button>
                {ANATOMY_SYSTEMS.map((sys) => (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => {
                      setSystemFilter(sys.id);
                      setPage(0);
                    }}
                    className="px-2 py-0.5 border font-mono-hud text-[10px] cursor-pointer"
                    style={{
                      backgroundColor: systemFilter === sys.id ? '#1e293b' : '#06090f',
                      borderColor: systemFilter === sys.id ? sys.color : '#1e293b',
                      color: systemFilter === sys.id ? '#f8fafc' : '#cbd5e1',
                    }}
                  >
                    {sys.emoji} {sys.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Split List + Rich Detail Card */}
            <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-7 overflow-y-auto border-r border-[#1e293b] p-2 bg-[#05080d] flex flex-col gap-1">
                <div className="flex items-center justify-between px-1 pb-1 font-mono-hud text-[10px] text-[#94a3b8]">
                  <span>
                    Showing {filteredParts.length === 0 ? 0 : safePage * PARTS_PER_PAGE + 1}–
                    {Math.min(filteredParts.length, (safePage + 1) * PARTS_PER_PAGE)} of{' '}
                    {filteredParts.length.toLocaleString()} matches
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="px-2 py-0.5 bg-[#0f172a] border border-[#334155] disabled:opacity-35 cursor-pointer"
                    >
                      ◀
                    </button>
                    <span>
                      {safePage + 1}/{totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      className="px-2 py-0.5 bg-[#0f172a] border border-[#334155] disabled:opacity-35 cursor-pointer"
                    >
                      ▶
                    </button>
                  </div>
                </div>

                {pageSlice.map((part) => {
                  const runtime = hud.anatomyDamagedMap[part.index];
                  const status: AnatomyPartStatus = runtime?.status ?? 'intact';
                  const hp = runtime?.hp ?? 100;
                  const active = part.index === inspectedMeta.index;

                  return (
                    <button
                      key={part.index}
                      type="button"
                      onClick={() => setSelectedAnatomyIdx(part.index)}
                      className="w-full text-left px-2.5 py-1.5 border flex items-center justify-between gap-2 cursor-pointer"
                      style={{
                        backgroundColor: active ? '#172554' : runtime ? '#1b0f14' : '#0b1017',
                        borderColor: active ? '#38bdf8' : runtime ? STATUS_BADGE_COLORS[status] : '#1e293b',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f8fafc] truncate">
                          {part.systemEmoji} {part.name}{' '}
                          {part.vital && (
                            <span className="font-mono-hud text-[9px] text-[#fbbf24] ml-1">
                              ★VITAL
                            </span>
                          )}
                        </div>
                        <div className="font-mono-hud text-[9px] text-[#94a3b8] truncate">
                          #{part.index + 1} · {part.systemLabel} · {part.region}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 font-mono-hud text-[10px]">
                        <span
                          className="uppercase font-bold"
                          style={{ color: STATUS_BADGE_COLORS[status] }}
                        >
                          {status}
                        </span>
                        <span className="text-[#e2e8f0] tabular-nums w-9 text-right">
                          {Math.round(hp)}%
                        </span>
                      </div>
                    </button>
                  );
                })}

                {pageSlice.length === 0 && (
                  <div className="p-8 text-center font-mono-hud text-xs text-[#64748b]">
                    No anatomy parts match those filters.
                  </div>
                )}
              </div>

              {/* Detail Inspector Panel */}
              <div className="md:col-span-5 overflow-y-auto p-3 sm:p-4 bg-[#080c13] flex flex-col gap-3">
                <div className="border-b border-[#1e293b] pb-2">
                  <div className="font-mono-hud text-[10px] text-[#94a3b8]">
                    {inspectedMeta.systemEmoji} {inspectedMeta.systemLabel.toUpperCase()} · #{inspectedMeta.index + 1}
                    {inspectedMeta.index >= ORIGINAL_ANATOMY_COUNT ? ' · ADDED REALISM' : ' · CORE LIST'}
                  </div>
                  <h3 className="text-lg font-bold text-[#f8fafc] mt-0.5">{inspectedMeta.name}</h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5 font-mono-hud text-[10px]">
                    <span
                      className="px-1.5 py-0.5 border font-bold uppercase"
                      style={{
                        color: STATUS_BADGE_COLORS[inspectedRuntime.status],
                        borderColor: STATUS_BADGE_COLORS[inspectedRuntime.status],
                      }}
                    >
                      {inspectedRuntime.status} ({Math.round(inspectedRuntime.hp)}%)
                    </span>
                    <span className="text-[#cbd5e1] uppercase">Region: {inspectedMeta.region}</span>
                    {inspectedMeta.vital && (
                      <span className="text-[#fde047] font-bold">★ VITAL STRUCTURE</span>
                    )}
                  </div>
                  {inspectedRuntime.cause && (
                    <div className="font-mono-hud text-[10px] text-[#fca5a5] mt-1">
                      Active cause: {inspectedRuntime.cause}
                    </div>
                  )}
                </div>

                <div className="bg-[#0b111b] border border-[#1e293b] p-2.5">
                  <div className="font-mono-hud text-[10px] font-bold text-[#38bdf8]">
                    ⚙️ HOW IT WORKS
                  </div>
                  <p className="text-xs text-[#e2e8f0] mt-1 leading-relaxed">
                    {inspectedMeta.functionText}
                  </p>
                </div>

                <div className="bg-[#160b0f] border border-[#7f1d1d]/60 p-2.5">
                  <div className="font-mono-hud text-[10px] font-bold text-[#f87171]">
                    💥 WHEN DAMAGED
                  </div>
                  <p className="text-xs text-[#fecaca] mt-1 leading-relaxed">
                    {inspectedMeta.damageEffect}
                  </p>
                </div>

                <div className="bg-[#120b1f] border border-[#7e22ce]/60 p-2.5">
                  <div className="font-mono-hud text-[10px] font-bold text-[#d8b4fe]">
                    ⚰️ ON A CORPSE
                  </div>
                  <p className="text-xs text-[#f3e8ff] mt-1 leading-relaxed">
                    {inspectedMeta.corpseStateEffect}
                  </p>
                </div>

                <div className="bg-[#071912] border border-[#15803d]/60 p-2.5">
                  <div className="font-mono-hud text-[10px] font-bold text-[#4ade80]">
                    🩺 TREATMENT
                  </div>
                  <p className="text-xs text-[#bbf7d0] mt-1 leading-relaxed">
                    {inspectedMeta.treatment}
                  </p>
                </div>

                {/* Interactive Test Buttons */}
                {(onDamageAnatomyPart || onRepairAnatomyPart) && (
                  <div className="flex items-center gap-2 pt-1">
                    {onDamageAnatomyPart && (
                      <button
                        type="button"
                        onClick={() => onDamageAnatomyPart(inspectedMeta.index, 40)}
                        className="flex-1 py-1.5 bg-[#7f1d1d] hover:bg-[#991b1b] border border-[#ef4444]/60 font-mono-hud text-[10px] font-bold text-[#fef2f2] uppercase cursor-pointer"
                      >
                        💥 Simulate Damage (-40%)
                      </button>
                    )}
                    {onRepairAnatomyPart && (
                      <button
                        type="button"
                        onClick={() => onRepairAnatomyPart(inspectedMeta.index, 100)}
                        className="flex-1 py-1.5 bg-[#14532d] hover:bg-[#166534] border border-[#4ade80]/60 font-mono-hud text-[10px] font-bold text-[#f0fdf4] uppercase cursor-pointer"
                      >
                        ✨ Restore (100%)
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* === TAB 3: CORPSE & POST-MORTEM TIMELINE === */}
        {activeTab === 'corpse' && (
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col gap-4 bg-[#07050c]">
            {/* Top Status Banner */}
            <div className="bg-[#120b1f] border border-[#7e22ce] p-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono-hud text-[10px] tracking-[0.2em] text-[#d8b4fe] uppercase">
                  {hud.phase === 'gameover'
                    ? 'LIVE POST-MORTEM CORPSE TELEMETRY'
                    : corpse.isCorpse
                      ? 'CORPSE TIME-LAPSE PREVIEW ACTIVE'
                      : 'CORPSE PHYSIOLOGY PREVIEW (PLAYER STILL ALIVE)'}
                </div>
                <div className="text-lg font-bold text-[#f8fafc] mt-0.5">
                  {corpse.isCorpse
                    ? `STAGE: ${corpse.stage.replace('_', ' ').toUpperCase()} · ${formatCorpseElapsed(corpse.timeSinceDeathSec)} POST-MORTEM`
                    : 'ALIVE — Select a time jump below to inspect corpse decay'}
                </div>
                {corpse.causeOfDeath && (
                  <div className="font-mono-hud text-[11px] text-[#fca5a5] mt-0.5">
                    Cause: {corpse.causeOfDeath} · Ambient: {corpse.ambientTempC}°C
                  </div>
                )}
              </div>

              {onScrubCorpse && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { label: '+1M', sec: 60 },
                    { label: '+1H', sec: 3600 },
                    { label: '+6H', sec: 21600 },
                    { label: '+24H', sec: 86400 },
                    { label: '+7D', sec: 604800 },
                    { label: '+60D', sec: 5184000 },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      data-testid={`corpse-jump-${btn.label.replace('+', '')}`}
                      onClick={() => onScrubCorpse(btn.sec)}
                      className="px-2.5 py-1 bg-[#3b0764] hover:bg-[#581c87] border border-[#c084fc]/60 font-mono-hud text-[10px] font-bold text-[#f3e8ff] cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                  {hud.phase !== 'gameover' && onResetCorpse && (
                    <button
                      type="button"
                      onClick={onResetCorpse}
                      className="px-2.5 py-1 bg-[#1e293b] hover:bg-[#334155] border border-[#64748b] font-mono-hud text-[10px] font-bold text-[#f8fafc] cursor-pointer"
                    >
                      RESET
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 7 Quantitative Post-Mortem Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 tabular-nums">
              {[
                { label: 'ALGOR MORTIS', value: `${corpse.coreTempC.toFixed(1)}°C`, pct: Math.round(((37 - corpse.coreTempC) / 25) * 100), color: '#38bdf8' },
                { label: 'LIVOR MORTIS', value: `${corpse.livorMortisPct}%`, pct: corpse.livorMortisPct, color: '#a855f7' },
                { label: 'RIGOR MORTIS', value: `${corpse.rigorMortisPct}%`, pct: corpse.rigorMortisPct, color: '#c4b5fd' },
                { label: 'AUTOLYSIS', value: `${corpse.autolysisPct}%`, pct: corpse.autolysisPct, color: '#84cc16' },
                { label: 'PUTREFACTION', value: `${corpse.putrefactionPct}%`, pct: corpse.putrefactionPct, color: '#eab308' },
                { label: 'SKELETONIZED', value: `${corpse.skeletonizationPct}%`, pct: corpse.skeletonizationPct, color: '#e2e8f0' },
                { label: 'SOUL DEPARTED', value: `${corpse.soulDeparturePct}%`, pct: corpse.soulDeparturePct, color: '#f472b6' },
              ].map((m) => (
                <div key={m.label} className="bg-[#0b1017] border border-[#334155] p-2.5">
                  <div className="font-mono-hud text-[9px] text-[#94a3b8]">{m.label}</div>
                  <div className="font-mono-hud text-lg font-bold mt-0.5" style={{ color: m.color }}>
                    {m.value}
                  </div>
                  <div className="w-full h-1.5 bg-[#1e293b] mt-1.5 overflow-hidden">
                    <div
                      className="h-full transition-[width] duration-200"
                      style={{ width: `${Math.max(0, Math.min(100, m.pct))}%`, backgroundColor: m.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* 6-Stage Decomposition Timeline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {CORPSE_STAGES.map((stage) => {
                const isActive = corpse.stage === stage.id;
                return (
                  <div
                    key={stage.id}
                    className="p-3 border"
                    style={{
                      backgroundColor: isActive ? '#2e1065' : '#0b1017',
                      borderColor: isActive ? '#e9d5ff' : '#334155',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-[#f8fafc]">
                        {stage.emoji} {stage.label}
                      </span>
                      <span className="font-mono-hud text-[10px] text-[#c084fc]">{stage.window}</span>
                    </div>
                    <p className="text-[11px] text-[#cbd5e1] mt-1.5 leading-snug">
                      {stage.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1e293b]">
              <div className="font-mono-hud text-[11px] text-[#cbd5e1]">
                Affected post-mortem parts in corpse right now:{' '}
                <strong className="text-[#e879f9]">{postMortemCount.toLocaleString()}</strong> /{' '}
                {allParts.length.toLocaleString()}
              </div>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('postmortem');
                  setActiveTab('parts');
                  setPage(0);
                }}
                className="px-3 py-1.5 bg-[#0d9488] hover:bg-[#0f766e] border border-[#5eead4]/60 font-mono-hud text-xs font-bold text-white cursor-pointer"
              >
                🔍 INSPECT AFFECTED CORPSE PARTS →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
