import { useRef, useState, type FC } from 'react';

interface MobileControlsProps {
  flashlightOn: boolean;
  sprinting: boolean;
  hasInteractPrompt: boolean;
  buildMode: boolean;
  onVirtualMove: (x: number, y: number) => void;
  onJump: () => void;
  onToggleFlashlight: () => void;
  onToggleSprint: () => void;
  onInteract: () => void;
  onOpenCrafting: () => void;
  onOpenBoneViewer: () => void;
  onHunt: () => void;
  onConfirmBuild: () => void;
}

export const MobileControls: FC<MobileControlsProps> = ({
  flashlightOn,
  sprinting,
  hasInteractPrompt,
  buildMode,
  onVirtualMove,
  onJump,
  onToggleFlashlight,
  onToggleSprint,
  onInteract,
  onOpenCrafting,
  onOpenBoneViewer,
  onHunt,
  onConfirmBuild,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activeTouchId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  const maxRadius = 40;

  function updateFromClient(clientX: number, clientY: number): void {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    // Normalize (-1..1); y up is positive forward intent
    onVirtualMove(dx / maxRadius, -dy / maxRadius);
  }

  function releaseStick(): void {
    activeTouchId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onVirtualMove(0, 0);
  }

  return (
    <div className="fixed inset-0 z-15 pointer-events-none select-none">
      {/* Left Virtual Analog Thumbstick (sits cleanly above bottom-left PAGES card) */}
      <div
        ref={padRef}
        role="group"
        aria-label="Movement joystick"
        className="pointer-events-auto fixed bottom-24 left-4 w-24 h-24 rounded-full border-2 border-[#64748b]/75 bg-[#090d14]/78 flex items-center justify-center touch-none"
        onPointerDown={(e) => {
          e.stopPropagation();
          if (activeTouchId.current !== null) return;
          activeTouchId.current = e.pointerId;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore synthetic or already-ended pointer captures
          }
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activeTouchId.current !== e.pointerId) return;
          e.stopPropagation();
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activeTouchId.current !== e.pointerId) return;
          e.stopPropagation();
          releaseStick();
        }}
        onPointerCancel={(e) => {
          if (activeTouchId.current !== e.pointerId) return;
          releaseStick();
        }}
      >
        <div
          className="w-10 h-10 rounded-full bg-[#cbd5e1]/85 border-2 border-[#0f172a] shadow-md"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Action Buttons Cluster (>=44px tap targets) */}
      <div className="pointer-events-auto fixed bottom-5 right-3 flex flex-col items-end gap-2 touch-none">
        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-use-btn"
            aria-label="Use or interact"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className="w-12 h-12 rounded-full border-2 font-mono-hud text-[10px] font-bold tracking-wider transition-opacity"
            style={{
              backgroundColor: hasInteractPrompt ? 'rgba(185, 28, 28, 0.94)' : 'rgba(9, 13, 20, 0.72)',
              borderColor: hasInteractPrompt ? '#fca5a5' : '#475569',
              color: hasInteractPrompt ? '#f8fafc' : '#94a3b8',
              opacity: hasInteractPrompt ? 1 : 0.72,
            }}
          >
            USE
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Open Bone Viewer and Medical"
            onPointerDown={(e) => {
              e.stopPropagation();
              onOpenBoneViewer();
            }}
            className="w-12 h-12 rounded-full bg-[#090d14]/88 active:bg-[#1e293b] border-2 border-[#ef4444]/80 text-[#fecaca] font-mono-hud text-[10px] font-bold"
          >
            MEDS
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Open Crafting"
            onPointerDown={(e) => {
              e.stopPropagation();
              onOpenCrafting();
            }}
            className="w-12 h-12 rounded-full bg-[#090d14]/88 active:bg-[#1e293b] border-2 border-[#f59e0b]/80 text-[#fde68a] font-mono-hud text-[10px] font-bold"
          >
            CRAFT
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={buildMode ? 'Place Structure' : 'Hunt Wildlife'}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (buildMode) onConfirmBuild();
              else onHunt();
            }}
            className="w-12 h-12 rounded-full border-2 font-mono-hud text-[10px] font-bold"
            style={{
              backgroundColor: buildMode ? 'rgba(2, 132, 199, 0.9)' : 'rgba(127, 29, 29, 0.88)',
              borderColor: buildMode ? '#7dd3fc' : '#fca5a5',
              color: '#f8fafc',
            }}
          >
            {buildMode ? 'PLACE' : 'HUNT'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Toggle Sprint"
            onPointerDown={(e) => {
              e.stopPropagation();
              onToggleSprint();
            }}
            className="w-12 h-12 rounded-full border-2 font-mono-hud text-[10px] font-bold tracking-wide"
            style={{
              backgroundColor: sprinting ? 'rgba(34, 197, 94, 0.85)' : 'rgba(9, 13, 20, 0.82)',
              borderColor: sprinting ? '#86efac' : '#475569',
              color: '#f8fafc',
            }}
          >
            RUN
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Toggle Flashlight"
            onPointerDown={(e) => {
              e.stopPropagation();
              onToggleFlashlight();
            }}
            className="w-12 h-12 rounded-full border-2 font-mono-hud text-[10px] font-bold tracking-wide"
            style={{
              backgroundColor: flashlightOn ? 'rgba(250, 204, 21, 0.85)' : 'rgba(9, 13, 20, 0.82)',
              borderColor: flashlightOn ? '#fef08a' : '#475569',
              color: flashlightOn ? '#090d14' : '#f8fafc',
            }}
          >
            TORCH
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Jump"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="w-14 h-14 rounded-full bg-[#1e293b]/90 active:bg-[#334155] border-2 border-[#94a3b8] text-[#f8fafc] font-mono-hud text-xs font-bold tracking-wider"
          >
            JUMP
          </button>
        </div>
      </div>
    </div>
  );
};
