import { useState, type FC } from 'react';
import type { BodyPartId, BodyPartState, HudSnapshot, MedicalToolId } from '../game/types';

interface BoneViewerModalProps {
  hud: HudSnapshot;
  onUseMedicalTool: (
    toolId: MedicalToolId,
    partId?: BodyPartId,
    targetRemoteId?: string,
  ) => { ok: boolean; message: string };
  onOpenCrafting: () => void;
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
    description: 'Stops active bleeding on any injured body part.',
  },
  {
    id: 'splint',
    recipeId: 'rec_med_splint',
    emoji: '🦴',
    name: 'Splint',
    selfUsable: true,
    ruleTag: 'SELF + CO-OP',
    description: 'Stabilizes broken bones in arms or legs.',
  },
  {
    id: 'blood_bag',
    recipeId: 'rec_med_blood_bag',
    emoji: '🩸',
    name: 'Blood Bag',
    selfUsable: true,
    ruleTag: 'SELF + CO-OP',
    description: 'Restores +38% blood before reviving or attaching prosthetics.',
  },
  {
    id: 'medkit',
    recipeId: 'rec_med_medkit',
    emoji: '🧰',
    name: 'Medkit',
    selfUsable: true,
    ruleTag: 'SELF + CO-OP',
    description: 'Restores HP & blood, seals bleeds, helps stabilize survivors.',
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
    description: 'Restarts a stopped heart and revives downed teammates.',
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
    description: 'Wakes knocked-out players after giving them enough blood.',
  },
  {
    id: 'stitch_kit',
    recipeId: 'rec_med_stitch_kit',
    emoji: '🧵',
    name: 'Stitch Kit',
    selfUsable: false,
    ruleTag: 'CO-OP CLOSE RANGE (≤3.5M)',
    description: 'Reattaches torn body parts when placed close to a teammate.',
  },
];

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
  onUseMedicalTool,
  onOpenCrafting,
  onClose,
}) => {
  const [targetId, setTargetId] = useState<string>('self');
  const [selectedPart, setSelectedPart] = useState<BodyPartId>('leftLeg');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const selectedPeer = targetId !== 'self'
    ? hud.remotePlayers.find((rp) => rp.id === targetId) ?? null
    : null;

  const activeParts = selectedPeer ? selectedPeer.bodyParts : hud.bodyParts;
  const activeBpm = selectedPeer ? Math.round(selectedPeer.heartBpm) : hud.heartBpm;
  const activeBlood = selectedPeer ? Math.round(selectedPeer.bloodPct) : hud.bloodPct;
  const activeHeartStopped = selectedPeer ? selectedPeer.heartStopped : hud.heartStopped;

  return (
    <div className="fixed inset-0 z-35 flex items-center justify-center bg-[#04060a]/88 p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#0b1017] border-2 border-[#475569] shadow-[0_20px_60px_rgba(0,0,0,0.95)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#1e293b] bg-[#070a0f]">
          <div className="flex items-center gap-3">
            <span className="text-xl" aria-hidden="true">🩻</span>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-wider text-[#f8fafc] uppercase">
                SKELETAL TRAUMA & VITALS SCANNER
              </h2>
              <div className="font-mono-hud text-[10px] text-[#94a3b8]">
                Click any bone to inspect · Realistic IRL self-treatment vs co-op rules active
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCrafting();
              }}
              className="px-3 py-1.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#f59e0b]/60 font-mono-hud text-xs font-bold text-[#fde68a] cursor-pointer"
            >
              🔨 CRAFT MEDS
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] font-mono-hud text-xs font-bold text-[#f8fafc] cursor-pointer"
            >
              CLOSE · PC: [K / ESC] | Mobile: [TAP]
            </button>
          </div>
        </div>

        {/* Target Switcher Bar */}
        <div className="px-4 py-2 border-b border-[#1e293b] bg-[#090d14] flex flex-wrap items-center gap-2">
          <span className="font-mono-hud text-[10px] text-[#94a3b8] uppercase">PATIENT TARGET:</span>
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

          {hud.remotePlayers.length === 0 ? (
            <span className="font-mono-hud text-[10px] text-[#64748b]">
              · Solo Mode (All 9 tools available; co-op-only IRL tools notify or fire Heal Dart)
            </span>
          ) : (
            hud.remotePlayers.map((rp) => (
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
            ))
          )}
        </div>

        {/* Main 2-Column Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Left: Visible Anatomical Bone Viewer + BPM & Blood Gauges */}
          <div className="md:col-span-5 flex flex-col gap-3 bg-[#06090f] border border-[#1e293b] p-3">
            {/* BPM + Blood Top Readouts */}
            <div className="grid grid-cols-2 gap-2 tabular-nums">
              <div className="p-2 bg-[#0b111b] border border-[#334155]">
                <div className="font-mono-hud text-[10px] text-[#94a3b8]">💓 HEART RATE</div>
                <div
                  className="font-mono-hud text-xl font-bold mt-0.5"
                  style={{
                    color: activeHeartStopped || activeBpm >= 180 ? '#ef4444' : activeBpm >= 130 ? '#f59e0b' : '#34d399',
                  }}
                >
                  {activeHeartStopped ? '0 BPM (STOP)' : `${activeBpm} BPM`}
                </div>
                <div className="font-mono-hud text-[9px] text-[#64748b]">
                  ≥200 BPM triggers Heart Attack
                </div>
              </div>

              <div className="p-2 bg-[#0b111b] border border-[#334155]">
                <div className="font-mono-hud text-[10px] text-[#94a3b8]">🩸 BLOOD VOLUME</div>
                <div
                  className="font-mono-hud text-xl font-bold mt-0.5"
                  style={{
                    color: activeBlood <= 25 ? '#ef4444' : activeBlood < 55 ? '#f59e0b' : '#f87171',
                  }}
                >
                  {activeBlood}%
                </div>
                <div className="w-full h-1.5 bg-[#111827] mt-1 overflow-hidden">
                  <div
                    className="h-full transition-[width] duration-150"
                    style={{
                      width: `${Math.max(0, Math.min(100, activeBlood))}%`,
                      backgroundColor: activeBlood <= 25 ? '#dc2626' : '#ef4444',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Interactive Anatomical SVG Skeleton */}
            <div className="flex-1 flex flex-col items-center justify-center bg-[#04070c] border border-[#1e293b] p-3 relative">
              <svg viewBox="0 0 220 300" className="w-48 sm:w-52 h-auto select-none" role="img" aria-label="Body Bone Trauma Diagram">
                {/* Faint Blueprint Grid */}
                <path d="M110 10 V290 M20 80 H200 M20 155 H200 M20 225 H200" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 4" />

                {/* SKULL / HEAD */}
                <g onClick={() => setSelectedPart('head')} className="cursor-pointer">
                  <rect
                    x="88"
                    y="16"
                    width="44"
                    height="46"
                    rx="14"
                    fill={partFillColor(activeParts.head)}
                    fillOpacity="0.25"
                    stroke={selectedPart === 'head' ? '#ffffff' : partFillColor(activeParts.head)}
                    strokeWidth={selectedPart === 'head' ? '3' : '2'}
                  />
                  <circle cx="101" cy="36" r="4" fill="#06090f" />
                  <circle cx="119" cy="36" r="4" fill="#06090f" />
                  <path d="M102 52 H118" stroke={partFillColor(activeParts.head)} strokeWidth="2" />
                </g>

                {/* RIBCAGE / TORSO */}
                <g onClick={() => setSelectedPart('torso')} className="cursor-pointer">
                  <rect
                    x="74"
                    y="70"
                    width="72"
                    height="82"
                    rx="8"
                    fill={partFillColor(activeParts.torso)}
                    fillOpacity="0.22"
                    stroke={selectedPart === 'torso' ? '#ffffff' : partFillColor(activeParts.torso)}
                    strokeWidth={selectedPart === 'torso' ? '3' : '2'}
                  />
                  {/* Spine & Ribs */}
                  <line x1="110" y1="68" x2="110" y2="152" stroke={partFillColor(activeParts.torso)} strokeWidth="4" />
                  <path d="M84 86 H136 M82 102 H138 M86 118 H134 M90 134 H130" stroke={partFillColor(activeParts.torso)} strokeWidth="3" strokeLinecap="round" />
                </g>

                {/* LEFT ARM (viewer's right side anatomically, or labeled cleanly) */}
                <g onClick={() => setSelectedPart('leftArm')} className="cursor-pointer">
                  <rect
                    x="152"
                    y="72"
                    width="24"
                    height="86"
                    rx="8"
                    fill={partFillColor(activeParts.leftArm)}
                    fillOpacity="0.25"
                    stroke={selectedPart === 'leftArm' ? '#ffffff' : partFillColor(activeParts.leftArm)}
                    strokeWidth={selectedPart === 'leftArm' ? '3' : '2'}
                    strokeDasharray={activeParts.leftArm.torn ? '4 4' : undefined}
                  />
                  <line x1="164" y1="80" x2="164" y2="150" stroke={partFillColor(activeParts.leftArm)} strokeWidth="4" />
                </g>

                {/* RIGHT ARM */}
                <g onClick={() => setSelectedPart('rightArm')} className="cursor-pointer">
                  <rect
                    x="44"
                    y="72"
                    width="24"
                    height="86"
                    rx="8"
                    fill={partFillColor(activeParts.rightArm)}
                    fillOpacity="0.25"
                    stroke={selectedPart === 'rightArm' ? '#ffffff' : partFillColor(activeParts.rightArm)}
                    strokeWidth={selectedPart === 'rightArm' ? '3' : '2'}
                    strokeDasharray={activeParts.rightArm.torn ? '4 4' : undefined}
                  />
                  <line x1="56" y1="80" x2="56" y2="150" stroke={partFillColor(activeParts.rightArm)} strokeWidth="4" />
                </g>

                {/* RIGHT LEG */}
                <g onClick={() => setSelectedPart('rightLeg')} className="cursor-pointer">
                  <rect
                    x="74"
                    y="158"
                    width="30"
                    height="120"
                    rx="8"
                    fill={partFillColor(activeParts.rightLeg)}
                    fillOpacity="0.25"
                    stroke={selectedPart === 'rightLeg' ? '#ffffff' : partFillColor(activeParts.rightLeg)}
                    strokeWidth={selectedPart === 'rightLeg' ? '3' : '2'}
                    strokeDasharray={activeParts.rightLeg.torn ? '5 4' : undefined}
                  />
                  <line x1="89" y1="168" x2="89" y2="266" stroke={partFillColor(activeParts.rightLeg)} strokeWidth="5" />
                  {activeParts.rightLeg.broken && (
                    <path d="M80 212 L96 220 L82 228" stroke="#fef08a" strokeWidth="2.5" fill="none" />
                  )}
                </g>

                {/* LEFT LEG */}
                <g onClick={() => setSelectedPart('leftLeg')} className="cursor-pointer">
                  <rect
                    x="116"
                    y="158"
                    width="30"
                    height="120"
                    rx="8"
                    fill={partFillColor(activeParts.leftLeg)}
                    fillOpacity="0.25"
                    stroke={selectedPart === 'leftLeg' ? '#ffffff' : partFillColor(activeParts.leftLeg)}
                    strokeWidth={selectedPart === 'leftLeg' ? '3' : '2'}
                    strokeDasharray={activeParts.leftLeg.torn ? '5 4' : undefined}
                  />
                  <line x1="131" y1="168" x2="131" y2="266" stroke={partFillColor(activeParts.leftLeg)} strokeWidth="5" />
                  {activeParts.leftLeg.broken && (
                    <path d="M122 212 L138 220 L124 228" stroke="#fef08a" strokeWidth="2.5" fill="none" />
                  )}
                </g>
              </svg>

              {/* Selected Part Status Card */}
              <div className="w-full mt-2 p-2 bg-[#0b111b] border border-[#334155] flex items-center justify-between">
                <div>
                  <div className="font-mono-hud text-xs font-bold text-[#f8fafc]">
                    {activeParts[selectedPart].label.toUpperCase()}
                  </div>
                  <div
                    className="font-mono-hud text-[10px] font-bold"
                    style={{ color: partFillColor(activeParts[selectedPart]) }}
                  >
                    {partStatusText(activeParts[selectedPart])}
                  </div>
                </div>
                <div className="font-mono-hud text-sm font-bold text-[#e2e8f0] tabular-nums">
                  {activeParts[selectedPart].hp}%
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
      </div>
    </div>
  );
};
