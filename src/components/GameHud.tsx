import type { FC } from 'react';
import type { HudSnapshot, TimePhase, WeatherKind } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  mobileControlsEnabled: boolean;
  onToggleMobileControls: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleFirstPerson: () => void;
  onToggleQuality: () => void;
  onToggleCreative: () => void;
  onOpenCrafting: () => void;
  onOpenBoneViewer: () => void;
  onToggleFullSelfView: () => void;
  onOpenSaves: () => void;
  onInteract: () => void;
  onToggleBuildMode: () => void;
  onStepBuildFloor: (delta: number) => void;
  onToggleWireMode: () => void;
  onCancelWire: () => void;
  onConfirmBuild: () => void;
  onHunt: () => void;
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function weatherBadge(weather: WeatherKind): { icon: string; label: string; color: string; border: string } {
  switch (weather) {
    case 'red_moon':
      return { icon: '🔴', label: 'RED MOON (2X DMG)', color: '#fca5a5', border: '#ef4444' };
    case 'thunderstorm':
      return { icon: '⛈️', label: 'STORM', color: '#fde047', border: '#eab308' };
    case 'snow':
      return { icon: '❄️', label: 'SNOW', color: '#bae6fd', border: '#38bdf8' };
    case 'summer':
      return { icon: '☀️', label: 'SUMMER', color: '#fdba74', border: '#f97316' };
    case 'rain':
      return { icon: '🌧️', label: 'RAIN', color: '#93c5fd', border: '#3b82f6' };
    default:
      return { icon: '🌲', label: 'CLEAR', color: '#cbd5e1', border: '#475569' };
  }
}

function timePhaseIcon(phase: TimePhase): string {
  switch (phase) {
    case 'night':
      return '🌙';
    case 'dusk':
      return '🌆';
    case 'dawn':
      return '🌅';
    default:
      return '☀️';
  }
}

export const GameHud: FC<GameHudProps> = ({
  hud,
  mobileControlsEnabled,
  onToggleMobileControls,
  onToggleMute,
  onTogglePause,
  onRestart,
  onToggleFirstPerson,
  onToggleQuality,
  onToggleCreative,
  onOpenCrafting,
  onOpenBoneViewer,
  onToggleFullSelfView,
  onOpenSaves,
  onInteract,
  onToggleBuildMode,
  onStepBuildFloor,
  onToggleWireMode,
  onCancelWire,
  onConfirmBuild,
  onHunt,
}) => {
  const lowHp = hud.hp <= 2 && !hud.creativeMode;
  const lowSanity = hud.sanity < 30 && !hud.passedOut && !hud.creativeMode;
  const freezing = hud.frostbite > 20 && !hud.creativeMode;
  const compassDeg = Math.round((hud.compassBearingRad * 180) / Math.PI);
  const wBadge = weatherBadge(hud.weather);
  const injuredCount = Object.values(hud.bodyParts).filter(
    (bp) => bp.bleeding || bp.broken || bp.torn,
  ).length;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Proximity VHS Static, Low-Sanity, Frostbite, Lightning & Low-HP Overlays */}
      {hud.lightningFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none bg-[#e2e8f0]"
          style={{ opacity: Math.min(0.42, hud.lightningFlash * 0.42) }}
        />
      )}
      {hud.staticIntensity > 0.04 && (
        <div
          className="fixed inset-0 vhs-scanlines pointer-events-none"
          style={{
            opacity: Math.min(0.45, hud.staticIntensity * 0.45),
            boxShadow: `inset 0 0 ${Math.round(60 + hud.staticIntensity * 120)}px rgba(185, 28, 28, ${
              (hud.staticIntensity * 0.48).toFixed(2)
            })`,
          }}
        />
      )}
      {freezing && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 ${Math.round(70 + hud.frostbite)}px rgba(56, 189, 248, ${(0.18 + (hud.frostbite / 100) * 0.45).toFixed(2)})`,
          }}
        />
      )}
      {lowSanity && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 130px rgba(76, 29, 149, ${(0.55 - (hud.sanity / 30) * 0.35).toFixed(2)})`,
          }}
        />
      )}
      {hud.weather === 'red_moon' && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 140px rgba(220, 38, 38, 0.48)',
            backgroundColor: 'rgba(127, 29, 29, 0.08)',
          }}
        />
      )}
      {lowHp && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 110px rgba(153, 27, 27, 0.55)',
          }}
        />
      )}
      {hud.passedOut && (
        <div className="fixed inset-0 z-25 pointer-events-none flex flex-col items-center justify-center bg-[#020306]/90 px-4 text-center">
          <div className="px-4 py-3 border-2 border-[#ef4444]/80 bg-[#090d14]/95 shadow-[0_0_40px_rgba(0,0,0,0.95)]">
            <div className="font-mono-hud text-xs sm:text-sm tracking-[0.22em] text-[#f87171] font-bold uppercase">
              {hud.passoutReason ?? 'PASSED OUT'}
            </div>
            <div className="font-mono-hud text-[11px] text-[#cbd5e1] mt-1 tracking-wider">
              BLACKOUT · CATCHING BREATH...
            </div>
          </div>
        </div>
      )}

      {/* Center Crosshair Dot + Clickable/Tappable Dual PC & Mobile Proximity Prompt */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <div
          className="w-2 h-2 rounded-full border border-[#05070a]"
          style={{
            backgroundColor: hud.buildMode ? '#38bdf8' : hud.flashlightOn ? '#fef08a' : '#94a3b8',
            opacity: 0.8,
          }}
        />
        {hud.activePrompt && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-interact-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteract();
            }}
            className="pointer-events-auto mt-5 px-3 py-1 bg-[#090d14]/94 hover:bg-[#1e293b] border border-[#f59e0b]/85 font-mono-hud text-[11px] sm:text-xs text-[#fef3c7] tracking-wide whitespace-nowrap max-w-[92vw] truncate cursor-pointer shadow-md"
          >
            {hud.activePrompt}
          </button>
        )}
      </div>

      {/* Top-Left Cluster: Avatar + Vitality + Stamina + Battery + Eye Dark Adaptation + Survival */}
      <div className="fixed top-2.5 left-2.5 sm:top-4 sm:left-4 flex items-start gap-2 sm:gap-3">
        <img
          src="/assets/avatar/items/14532846222-skeptic-head/preview.png"
          alt="poolBidd"
          className="hidden sm:block w-12 h-12 border-2 border-[#475569] bg-[#0b1018]/90 object-cover shrink-0"
        />

        <div className="flex flex-col gap-1 bg-[#090d14]/90 border border-[#334155] px-1.5 py-1.5 sm:px-3 sm:py-2 w-[146px] sm:w-[228px] tabular-nums">
          {/* 3-State Classic Roblox Vitality Pips */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="font-mono-hud text-[9px] sm:text-[10px] tracking-widest text-[#94a3b8] uppercase">
              HP
            </span>
            <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              {Array.from({ length: hud.maxHp }).map((_, i) => {
                const filled = i < hud.hp;
                const cracked = filled && hud.hp <= 2 && i === hud.hp - 1;
                return (
                  <svg key={i} viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-5 sm:h-5">
                    <rect
                      x="2"
                      y="3"
                      width="20"
                      height="18"
                      rx="2"
                      fill={filled ? (cracked ? '#f97316' : '#dc2626') : '#111827'}
                      stroke="#05070a"
                      strokeWidth="2.5"
                    />
                    {filled && (
                      <rect x="4.5" y="5" width="15" height="3.5" fill="rgba(255,255,255,0.28)" />
                    )}
                    {cracked && (
                      <path
                        d="M12 4 L9 11 L14 14 L10 20"
                        stroke="#05070a"
                        strokeWidth="2"
                        fill="none"
                      />
                    )}
                  </svg>
                );
              })}
            </div>
          </div>

          {/* Stamina Bar */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="font-mono-hud text-[9px] sm:text-[10px] tracking-widest text-[#94a3b8] w-6 sm:w-8">
              STM
            </span>
            <div className="flex-1 h-1.5 sm:h-2 bg-[#111827] border border-[#1e293b] overflow-hidden">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${Math.max(0, Math.min(100, hud.stamina))}%`,
                  backgroundColor: hud.speedBoostActive ? '#38bdf8' : '#22c55e',
                }}
              />
            </div>
            <span className="font-mono-hud text-[9px] sm:text-[11px] text-[#cbd5e1] w-7 sm:w-8 text-right">
              {hud.stamina}
            </span>
          </div>

          {/* Flashlight Battery Bar */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="font-mono-hud text-[9px] sm:text-[10px] tracking-widest text-[#94a3b8] w-6 sm:w-8">
              BAT
            </span>
            <div className="flex-1 h-1.5 sm:h-2 bg-[#111827] border border-[#1e293b] overflow-hidden">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${Math.max(0, Math.min(100, hud.battery))}%`,
                  backgroundColor: hud.flashlightOn ? '#facc15' : '#64748b',
                }}
              />
            </div>
            <span className="font-mono-hud text-[9px] sm:text-[11px] text-[#cbd5e1] w-7 sm:w-8 text-right">
              {hud.battery}%
            </span>
          </div>

          {/* Scotopic Human-Eye Dark Adaptation */}
          <div className="flex items-center gap-1.5 sm:gap-2" title="Eye Dark Adaptation (Scotopic Night Vision)">
            <span className="font-mono-hud text-[9px] sm:text-[10px] tracking-widest text-[#93c5fd] w-6 sm:w-8">
              EYE
            </span>
            <div className="flex-1 h-1.5 sm:h-2 bg-[#111827] border border-[#1e293b] overflow-hidden">
              <div
                className="h-full transition-[width] duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, hud.darkAdaptation))}%`,
                  backgroundColor: hud.darkAdaptation > 55 ? '#93c5fd' : '#475569',
                }}
              />
            </div>
            <span className="font-mono-hud text-[9px] sm:text-[11px] text-[#bfdbfe] w-7 sm:w-8 text-right">
              {hud.darkAdaptation}%
            </span>
          </div>

          {/* 2x2 Survival Gauges: Hunger, Thirst, Sanity, Energy */}
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1 mt-0.5 border-t border-[#1e293b]/90">
            <div className="flex items-center gap-1" title="Hunger">
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#fdba74] w-6">HGR</span>
              <div className="flex-1 h-1.5 bg-[#111827] border border-[#1e293b] overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, hud.hunger))}%`,
                    backgroundColor: hud.hunger <= 20 ? '#ef4444' : '#f59e0b',
                  }}
                />
              </div>
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#e2e8f0] w-5 text-right">
                {hud.hunger}
              </span>
            </div>

            <div className="flex items-center gap-1" title="Thirst">
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#7dd3fc] w-6">THR</span>
              <div className="flex-1 h-1.5 bg-[#111827] border border-[#1e293b] overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, hud.thirst))}%`,
                    backgroundColor: hud.thirst <= 20 ? '#ef4444' : '#0ea5e9',
                  }}
                />
              </div>
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#e2e8f0] w-5 text-right">
                {hud.thirst}
              </span>
            </div>

            <div className="flex items-center gap-1" title="Sanity">
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#c4b5fd] w-6">SAN</span>
              <div className="flex-1 h-1.5 bg-[#111827] border border-[#1e293b] overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, hud.sanity))}%`,
                    backgroundColor: hud.sanity <= 25 ? '#ef4444' : '#8b5cf6',
                  }}
                />
              </div>
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#e2e8f0] w-5 text-right">
                {hud.sanity}
              </span>
            </div>

            <div className="flex items-center gap-1" title="Energy (0 Energy causes Pass-Out)">
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#86efac] w-6">ENR</span>
              <div className="flex-1 h-1.5 bg-[#111827] border border-[#1e293b] overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, hud.energy))}%`,
                    backgroundColor: hud.energy <= 20 ? '#ef4444' : '#10b981',
                  }}
                />
              </div>
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#e2e8f0] w-5 text-right">
                {hud.energy}
              </span>
            </div>
          </div>

          {/* Heart BPM & Blood % Row (clickable to open Bone Viewer [K]) */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenBoneViewer();
            }}
            className="pointer-events-auto flex items-center justify-between gap-1 pt-1 mt-0.5 border-t border-[#1e293b]/90 text-left cursor-pointer hover:bg-[#111827]/70 px-0.5"
            title="Open Skeletal Bone Viewer & Medical Tools (PC: [K] | Mobile: [MEDS])"
          >
            <span
              className="font-mono-hud text-[9px] sm:text-[10px] font-bold"
              style={{
                color: hud.heartStopped || hud.heartBpm >= 180 ? '#ef4444' : hud.heartBpm >= 130 ? '#fbbf24' : '#34d399',
              }}
            >
              💓 {hud.heartStopped ? 'STOP' : `${hud.heartBpm}`}
            </span>
            <span
              className="font-mono-hud text-[9px] sm:text-[10px] font-bold"
              style={{ color: hud.bloodPct <= 30 ? '#ef4444' : '#f87171' }}
            >
              🩸 {hud.bloodPct}%
            </span>
            <span
              className="font-mono-hud text-[8px] sm:text-[9px] font-bold"
              style={{ color: injuredCount > 0 ? '#fca5a5' : '#94a3b8' }}
            >
              {injuredCount > 0 ? `🦴${injuredCount}!` : '🩻K|MED'}
            </span>
          </button>

          {/* Frostbite Gauge (Snow / Cold) or Heatwave Indicator */}
          {(hud.weather === 'snow' || hud.frostbite > 0) && (
            <div className="flex items-center gap-1.5 pt-1 border-t border-[#1e293b]/90" title="Frostbite Level (Find campfire or torch to warm up!)">
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#7dd3fc] w-6">FRZ</span>
              <div className="flex-1 h-1.5 bg-[#111827] border border-[#1e293b] overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, hud.frostbite))}%`,
                    backgroundColor: hud.frostbite >= 70 ? '#ef4444' : '#38bdf8',
                  }}
                />
              </div>
              <span className="font-mono-hud text-[8px] sm:text-[9px] text-[#bae6fd] w-9 text-right">
                {hud.nearHeatSource ? 'WARM' : `${hud.frostbite}%`}
              </span>
            </div>
          )}
          {hud.weather === 'summer' && (
            <div className="pt-0.5 border-t border-[#1e293b]/90 font-mono-hud text-[8px] sm:text-[9px] text-[#fdba74] tracking-wider">
              ☀️ HEATWAVE · 2x THIRST DRAIN
            </div>
          )}
        </div>
      </div>

      {/* Top-Center Objective Compass + Day/Night, Weather, Distance & Co-op Status */}
      <div className="fixed top-[178px] sm:top-[192px] md:top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 max-w-[94vw]">
        <div className="flex items-center gap-2 px-2.5 py-1 bg-[#090d14]/90 border border-[#334155]">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0"
            style={{ transform: `rotate(${-compassDeg}deg)` }}
          >
            <path
              d="M12 2 L19 19 L12 15 L5 19 Z"
              fill={hud.gateUnlocked ? '#34d399' : '#f87171'}
              stroke="#05070a"
              strokeWidth="2"
            />
          </svg>
          <div className="font-mono-hud text-[10px] sm:text-xs tracking-wider text-[#e2e8f0] truncate tabular-nums">
            {hud.targetLabel} · <span className="text-[#fbbf24]">{hud.targetDistance}M</span>
          </div>
        </div>

        {/* Compact Day/Night, Weather, Infinite Wilderness & MP Readout on Desktop */}
        <div className="hidden md:flex items-center gap-2 px-2.5 py-0.5 bg-[#090d14]/88 border text-[11px] font-mono-hud tabular-nums" style={{ borderColor: wBadge.border }}>
          <span className="text-[#e2e8f0]">
            {timePhaseIcon(hud.timePhase)} DAY {hud.dayCount} · {hud.formattedClock}
          </span>
          <span className="text-[#475569]">|</span>
          <span style={{ color: wBadge.color }}>
            {wBadge.icon} {wBadge.label}
          </span>
          <span className="text-[#475569]">|</span>
          <span className="text-[#94a3b8]">
            {hud.distanceFromCamp > 72 ? `♾️ OUTER WOODS ${hud.distanceFromCamp}M` : `CAMP ${hud.distanceFromCamp}M`}
          </span>
          <span className="text-[#475569]">|</span>
          <span style={{ color: hud.multiplayerConnected ? '#34d399' : '#94a3b8' }}>
            🌐 {hud.roomCode} ({hud.remotePlayers.length + 1}P)
          </span>
        </div>
      </div>

      {/* Top-Right Compact Square Utility Buttons + Mobile Weather/Day Readout */}
      <div className="fixed top-2.5 right-2.5 sm:top-4 sm:right-4 flex flex-col items-end gap-1.5 pointer-events-auto">
        <div className="grid grid-cols-4 sm:flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            data-testid="open-saves-hud"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSaves();
            }}
            aria-label="Open Save and Load Slots"
            title="Save / Load Slots"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#090d14]/90 hover:bg-[#1e293b] border border-[#38bdf8]/70 text-[#bae6fd] font-mono-hud text-xs font-bold cursor-pointer"
          >
            💾
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="toggle-creative-hud"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCreative();
            }}
            aria-label={hud.creativeMode ? 'Disable Creative Mode' : 'Enable Creative Mode'}
            title="Toggle Creative Mode (Invincible + Infinite Items)"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center border font-mono-hud text-[10px] font-bold tracking-tight cursor-pointer"
            style={{
              backgroundColor: hud.creativeMode ? '#7c3aed' : 'rgba(9, 13, 20, 0.9)',
              borderColor: hud.creativeMode ? '#ddd6fe' : '#475569',
              color: hud.creativeMode ? '#ffffff' : '#c4b5fd',
            }}
          >
            {hud.creativeMode ? '✨' : 'CR'}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleQuality();
            }}
            aria-label={`Quality: ${hud.quality === 'high' ? 'High (3D Scans)' : 'Low (Retro)'}`}
            title={`Graphics Quality: ${hud.quality === 'high' ? 'High (3D Scans)' : 'Low (Retro)'}`}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center border font-mono-hud text-[10px] font-bold tracking-tight cursor-pointer"
            style={{
              backgroundColor: hud.quality === 'low' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(9, 13, 20, 0.9)',
              borderColor: hud.quality === 'low' ? '#f59e0b' : '#475569',
              color: hud.quality === 'low' ? '#fde68a' : '#93c5fd',
            }}
          >
            {hud.quality === 'high' ? 'HQ' : 'LQ'}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMobileControls();
            }}
            aria-label={mobileControlsEnabled ? 'Hide touch controls' : 'Show touch controls'}
            title="Touch Controls"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center border cursor-pointer"
            style={{
              backgroundColor: mobileControlsEnabled ? 'rgba(56, 189, 248, 0.22)' : 'rgba(9, 13, 20, 0.9)',
              borderColor: mobileControlsEnabled ? '#38bdf8' : '#475569',
              color: mobileControlsEnabled ? '#7dd3fc' : '#e2e8f0',
            }}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="6" width="20" height="12" rx="3" />
              <path d="M6 12h4M8 10v4" />
              <circle cx="15.5" cy="11" r="1" fill="currentColor" />
              <circle cx="17.5" cy="13" r="1" fill="currentColor" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleFirstPerson();
            }}
            aria-label={hud.firstPerson ? 'Switch to third-person camera' : 'Switch to first-person camera'}
            title="Toggle Camera [V]"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#090d14]/90 hover:bg-[#1e293b] border border-[#475569] text-[#e2e8f0] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
              <circle cx="12" cy="12" r="2.8" fill={hud.firstPerson ? 'currentColor' : 'none'} />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            title="Mute [M]"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#090d14]/90 hover:bg-[#1e293b] border border-[#475569] text-[#e2e8f0] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              {hud.muted ? (
                <path d="M22 9l-6 6M16 9l6 6" stroke="#f87171" />
              ) : (
                <path d="M15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14" />
              )}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart run"
            title="Restart [R]"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#090d14]/90 hover:bg-[#1e293b] border border-[#475569] text-[#e2e8f0] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            aria-label="Pause game"
            title="Pause [P / Esc]"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-[#090d14]/90 hover:bg-[#1e293b] border border-[#475569] text-[#e2e8f0] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" />
              <rect x="14" y="5" width="4" height="14" />
            </svg>
          </button>
        </div>

        {/* Mobile Compact Clock + Weather Box neatly stacked below top-right buttons */}
        <div
          className="md:hidden px-2 py-0.5 bg-[#090d14]/90 border font-mono-hud text-[9px] tabular-nums pointer-events-none"
          style={{ borderColor: wBadge.border, color: wBadge.color }}
        >
          {timePhaseIcon(hud.timePhase)} D{hud.dayCount} {hud.formattedClock} · {wBadge.icon} {wBadge.label}
        </div>
      </div>

      {/* Status Toast, Build Mode & Wire Mode Floating Bar */}
      <div className="fixed bottom-36 sm:bottom-18 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[92vw]">
        {hud.buildMode && hud.selectedBuildName && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 bg-[#090d14]/95 border-2 border-[#38bdf8] shadow-lg">
            <span className="font-mono-hud text-xs font-bold text-[#bae6fd]">
              🧱 {hud.selectedBuildName.toUpperCase()} · FLOOR {hud.targetBuildStory + 1} (+{hud.targetBuildStory * 3}M)
              {hud.buildPreviewNearRiver ? ' · 💧 RIVER LINK OK' : ''}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="build-floor-down"
                disabled={hud.targetBuildStory <= 0}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStepBuildFloor(-1);
                }}
                className="px-2 py-1 bg-[#0f172a] hover:bg-[#1e293b] border border-[#38bdf8]/60 disabled:opacity-35 text-[#bae6fd] font-mono-hud text-[10px] font-bold uppercase cursor-pointer"
              >
                - FLOOR · PC: [Z]
              </button>
              <button
                type="button"
                data-testid="build-floor-up"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStepBuildFloor(1);
                }}
                className="px-2 py-1 bg-[#0f172a] hover:bg-[#1e293b] border border-[#38bdf8]/60 text-[#bae6fd] font-mono-hud text-[10px] font-bold uppercase cursor-pointer"
              >
                + FLOOR · PC: [X]
              </button>
            </div>
            <button
              type="button"
              disabled={!hud.buildPreviewValid}
              onClick={(e) => {
                e.currentTarget.blur();
                onConfirmBuild();
              }}
              className="px-2.5 py-1 bg-[#15803d] hover:bg-[#16a34a] disabled:opacity-40 text-[#f8fafc] font-mono-hud text-[11px] font-bold uppercase cursor-pointer"
            >
              PLACE · PC: [E]/Click | Mobile: [PLACE]
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleBuildMode();
              }}
              className="px-2 py-1 bg-[#1e293b] hover:bg-[#334155] text-[#cbd5e1] font-mono-hud text-[11px] uppercase cursor-pointer"
            >
              CANCEL · PC: [B] | Mobile: [TAP]
            </button>
          </div>
        )}

        {(hud.wireMode || hud.wiringFromId) && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 bg-[#090d14]/95 border-2 border-[#facc15] shadow-lg">
            <span className="font-mono-hud text-xs font-bold text-[#fef08a]">
              {hud.wiringFromId
                ? '⚡ WIRING ACTIVE — WALK TO GENERATOR OR LIGHT & PRESS PC: [E] | Mobile: [USE]'
                : `🔌 WIRE MODE (${hud.wireCount} LEFT) — PRESS PC: [E] | Mobile: [USE] ON LIGHT OR GENERATOR`}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onCancelWire();
              }}
              className="px-2 py-1 bg-[#1e293b] hover:bg-[#334155] text-[#cbd5e1] font-mono-hud text-[11px] uppercase cursor-pointer"
            >
              CANCEL WIRE · PC: [G/ESC] | Mobile: [TAP]
            </button>
          </div>
        )}

        {hud.statusToast && (
          <div className="px-3 py-1 bg-[#090d14]/92 border border-[#fde047]/65 font-mono-hud text-[11px] sm:text-xs text-[#fef08a] text-center tracking-wide">
            {hud.statusToast}
          </div>
        )}
      </div>

      {/* Bottom HUD Bar (Pages, Clock, Action Buttons + Non-Overlapping Right Hint) */}
      <div className="fixed bottom-3 inset-x-3 sm:bottom-4 sm:inset-x-4 flex items-end justify-between gap-4 pointer-events-none tabular-nums">
        <div className="flex flex-wrap items-end gap-2 sm:gap-3 min-w-0">
          <div className="bg-[#090d14]/90 border border-[#334155] px-3 py-1.5 sm:px-4 sm:py-2.5 flex items-center gap-2.5 sm:gap-3 shrink-0">
            <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-7 sm:h-7 shrink-0">
              <path
                d="M5 3h10l4 4v14H5V3z"
                fill="#e5dcc5"
                stroke="#05070a"
                strokeWidth="2"
              />
              <path d="M8 10h8M8 14h6" stroke="#991b1b" strokeWidth="2" />
            </svg>
            <div>
              <div className="font-mono-hud text-[9px] sm:text-[10px] tracking-[0.2em] text-[#94a3b8] uppercase">
                {hud.gateUnlocked ? 'GATE OPEN' : 'PAGES'}
              </div>
              <div className="font-mono-hud text-xl sm:text-3xl font-bold leading-none text-[#f8fafc] hud-text-stroke">
                {hud.pagesCollected}
                <span className="text-sm sm:text-lg text-[#94a3b8]">/{hud.totalPages}</span>
              </div>
            </div>
            <div className="pl-2.5 sm:pl-3 border-l border-[#334155]">
              <div className="font-mono-hud text-[9px] sm:text-[10px] tracking-[0.18em] text-[#94a3b8]">RUN</div>
              <div className="font-mono-hud text-sm sm:text-lg font-bold text-[#cbd5e1]">
                {formatClock(hud.elapsedSeconds)}
              </div>
            </div>
          </div>

          {/* Desktop Quick Crafting / Bone Viewer / Hunt / Build Buttons */}
          {!mobileControlsEnabled && (
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 pointer-events-auto">
              <button
                type="button"
                data-testid="open-crafting-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenCrafting();
                }}
                className="px-2 py-1.5 sm:px-3 sm:py-2 bg-[#090d14]/92 hover:bg-[#1e293b] border border-[#f59e0b]/70 font-mono-hud text-[10px] sm:text-xs font-bold text-[#fde68a] tracking-wide cursor-pointer whitespace-nowrap"
              >
                🔨 CRAFT · PC: [C] | Mobile: [CRAFT]
              </button>

              <button
                type="button"
                data-testid="open-bone-viewer-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenBoneViewer();
                }}
                className="px-2 py-1.5 sm:px-3 sm:py-2 bg-[#090d14]/92 hover:bg-[#1e293b] border border-[#ef4444]/65 font-mono-hud text-[10px] sm:text-xs font-bold text-[#fecaca] tracking-wide cursor-pointer whitespace-nowrap"
              >
                🩻 BONES · PC: [K] | Mobile: [MEDS]
              </button>

              <button
                type="button"
                data-testid="full-self-view-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleFullSelfView();
                }}
                className="px-2 py-1.5 sm:px-3 sm:py-2 bg-[#082f49]/95 hover:bg-[#0c4a6e] border border-[#38bdf8]/80 font-mono-hud text-[10px] sm:text-xs font-bold text-[#e0f2fe] tracking-wide cursor-pointer whitespace-nowrap"
              >
                🧬 Full self view
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onHunt();
                }}
                className="hidden sm:inline-flex px-3 py-2 bg-[#090d14]/92 hover:bg-[#1e293b] border border-[#f97316]/65 font-mono-hud text-xs font-bold text-[#fed7aa] tracking-wide cursor-pointer whitespace-nowrap"
              >
                🗡️ HUNT · PC: [H] | Mobile: [HUNT] · {hud.equippedWeaponName ?? 'FIST'}
              </button>

              {hud.selectedBuildRecipeId && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleBuildMode();
                  }}
                  className="px-2 py-1.5 sm:px-3 sm:py-2 border font-mono-hud text-[10px] sm:text-xs font-bold tracking-wide cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: hud.buildMode ? '#0284c7' : 'rgba(9, 13, 20, 0.92)',
                    borderColor: hud.buildMode ? '#7dd3fc' : '#475569',
                    color: '#f8fafc',
                  }}
                >
                  🧱 BUILD · PC: [B]
                </button>
              )}

              {(hud.wireCount > 0 || hud.lightsCount > 0 || hud.generatorsCount > 0 || hud.creativeMode) && (
                <button
                  type="button"
                  data-testid="toggle-wire-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleWireMode();
                  }}
                  className="px-2 py-1.5 sm:px-3 sm:py-2 border font-mono-hud text-[10px] sm:text-xs font-bold tracking-wide cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: hud.wireMode ? '#ca8a04' : 'rgba(9, 13, 20, 0.92)',
                    borderColor: hud.wireMode ? '#fef08a' : '#eab308',
                    color: '#fefce8',
                  }}
                >
                  🔌 WIRE · PC: [G] ({hud.wireCount}){hud.lightsCount > 0 ? ` · 💡${hud.poweredLightsCount}/${hud.lightsCount}` : ''}
                </button>
              )}
            </div>
          )}

          {hud.lastCollectedTitle && (
            <div className="hidden sm:block px-3 py-1.5 bg-[#450a0a]/95 border border-[#f87171] font-mono-hud text-xs text-[#fecaca] tracking-wide">
              {hud.lastCollectedTitle}
            </div>
          )}
        </div>

        {/* Bottom-Right Subtle Key Hint (never overlaps left buttons) */}
        {!mobileControlsEnabled && (
          <div className="hidden 2xl:block shrink-0 font-mono-hud text-[11px] text-[#94a3b8] hud-text-stroke text-right whitespace-nowrap">
            PC: [F] Torch · [V] {hud.firstPerson ? '1P' : '3P'} | Mobile: 🎮 Top-Right
          </div>
        )}
      </div>
    </div>
  );
};
