import { useEffect, useRef, useState } from 'react';
import { ChestModal } from './components/ChestModal';
import { CraftingDrawer } from './components/CraftingDrawer';
import { DownloadAppModal } from './components/DownloadAppModal';
import { GameHud } from './components/GameHud';
import { GameModal } from './components/GameModal';
import { MobileControls } from './components/MobileControls';
import { TitleScreen } from './components/TitleScreen';
import { MATERIALS_CATALOG } from './game/catalogMaterials';
import { RECIPES_CATALOG } from './game/catalogRecipes';
import { createForestHorrorEngine, type ForestHorrorEngine } from './game/engine';
import type { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  outcome: 'none',
  hp: 5,
  maxHp: 5,
  stamina: 100,
  maxStamina: 100,
  hunger: 100,
  thirst: 100,
  sanity: 100,
  energy: 100,
  passedOut: false,
  passoutReason: null,
  battery: 100,
  maxBattery: 100,
  darkAdaptation: 0,
  flashlightOn: true,
  speedBoostActive: false,
  pagesCollected: 0,
  totalPages: 6,
  gateUnlocked: false,
  elapsedSeconds: 0,
  timeOfDay: 19.2,
  dayCount: 1,
  timePhase: 'dusk',
  formattedClock: '19:12',
  weather: 'rain',
  frostbite: 0,
  nearHeatSource: true,
  lightningFlash: 0,
  nearestThreatDist: 99,
  staticIntensity: 0,
  activePrompt: null,
  lastCollectedTitle: null,
  statusToast: null,
  compassBearingRad: 0,
  targetLabel: 'BY THE TRAILHEAD SIGNPOST',
  targetDistance: 18,
  damageTaken: 0,
  passoutCount: 0,
  bunniesKilled: 0,
  animalsAlive: 12,
  bestPages: 0,
  bestTimeSeconds: null,
  firstPerson: false,
  muted: false,
  quality: 'high',
  inventory: {},
  craftedCounts: {},
  totalMaterialsFound: 8,
  totalMaterialsCatalog: MATERIALS_CATALOG.length,
  totalCraftablesCatalog: RECIPES_CATALOG.length,
  equippedWeaponId: null,
  equippedWeaponName: null,
  buildMode: false,
  selectedBuildRecipeId: null,
  selectedBuildName: null,
  buildPreviewValid: false,
  buildPreviewNearRiver: false,
  structures: [],
  activeChestId: null,
};

function detectTouchViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    window.innerWidth < 900
  );
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ForestHorrorEngine | null>(null);
  const [mobileControlsEnabled, setMobileControlsEnabled] = useState<boolean>(detectTouchViewport);
  const [touchSprint, setTouchSprint] = useState(false);
  const [craftingOpen, setCraftingOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    return {
      ...INITIAL_HUD,
      phase: autostart ? 'playing' : 'title',
    };
  });

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const autostart =
      new URLSearchParams(window.location.search).get('autostart') === '1';

    const engine = createForestHorrorEngine(
      mount,
      (snapshot) => {
        setHud(snapshot);
      },
      autostart,
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Release pointer lock whenever an interactive modal/drawer opens
  useEffect(() => {
    if (craftingOpen || downloadOpen || Boolean(hud.activeChestId)) {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
  }, [craftingOpen, downloadOpen, hud.activeChestId]);

  // Close crafting/download on phase exit + support [C] shortcut during gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'KeyC' && !e.repeat && hud.phase === 'playing' && !hud.activeChestId && !downloadOpen) {
        e.preventDefault();
        setCraftingOpen((prev) => !prev);
      } else if (e.code === 'Escape' && !e.repeat) {
        if (downloadOpen) {
          setDownloadOpen(false);
        } else if (craftingOpen) {
          setCraftingOpen(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.phase, hud.activeChestId, craftingOpen, downloadOpen]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#06080b]">
      {/* Isolated WebGL canvas container */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-mount"
        className="absolute inset-0 w-full h-full touch-none"
      />

      {hud.phase === 'title' && (
        <TitleScreen
          onStart={() => {
            setTouchSprint(false);
            setCraftingOpen(false);
            engineRef.current?.start();
          }}
          quality={hud.quality}
          onToggleQuality={() => engineRef.current?.toggleQuality()}
          onOpenDownload={() => setDownloadOpen(true)}
          bestPages={hud.bestPages}
          bestTimeSeconds={hud.bestTimeSeconds}
        />
      )}

      {hud.phase === 'playing' && (
        <>
          <GameHud
            hud={hud}
            mobileControlsEnabled={mobileControlsEnabled}
            onToggleMobileControls={() => setMobileControlsEnabled((prev) => !prev)}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onTogglePause={() => {
              setCraftingOpen(false);
              engineRef.current?.pause();
            }}
            onRestart={() => {
              setTouchSprint(false);
              setCraftingOpen(false);
              engineRef.current?.restart();
            }}
            onToggleFirstPerson={() => engineRef.current?.toggleFirstPerson()}
            onToggleQuality={() => engineRef.current?.toggleQuality()}
            onOpenCrafting={() => setCraftingOpen(true)}
            onToggleBuildMode={() => engineRef.current?.toggleBuildMode()}
            onConfirmBuild={() => engineRef.current?.confirmBuild()}
            onHunt={() => engineRef.current?.triggerHunt()}
          />

          {mobileControlsEnabled && !craftingOpen && !hud.activeChestId && (
            <MobileControls
              flashlightOn={hud.flashlightOn}
              sprinting={touchSprint}
              hasInteractPrompt={Boolean(hud.activePrompt)}
              buildMode={hud.buildMode}
              onVirtualMove={(x, y) => engineRef.current?.setVirtualMove(x, y)}
              onJump={() => engineRef.current?.triggerJump()}
              onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
              onToggleSprint={() => {
                setTouchSprint((prev) => {
                  const next = !prev;
                  engineRef.current?.setTouchSprint(next);
                  return next;
                });
              }}
              onInteract={() => engineRef.current?.triggerInteract()}
              onOpenCrafting={() => setCraftingOpen(true)}
              onHunt={() => engineRef.current?.triggerHunt()}
              onConfirmBuild={() => engineRef.current?.confirmBuild()}
            />
          )}

          {craftingOpen && (
            <CraftingDrawer
              hud={hud}
              onCraft={(recipeId) => engineRef.current?.craftRecipe(recipeId)}
              onUseOrEquip={(recipeId) => engineRef.current?.useOrEquipItem(recipeId)}
              onClose={() => setCraftingOpen(false)}
            />
          )}

          {hud.activeChestId && (
            <ChestModal
              hud={hud}
              onTransfer={(chestId, itemKey, dir, amount) =>
                engineRef.current?.transferChest(chestId, itemKey, dir, amount)
              }
              onClose={() => engineRef.current?.closeChest()}
            />
          )}
        </>
      )}

      {(hud.phase === 'paused' || hud.phase === 'gameover') && (
        <GameModal
          hud={hud}
          onResume={() => engineRef.current?.resume()}
          onRestart={() => {
            setTouchSprint(false);
            setCraftingOpen(false);
            engineRef.current?.restart();
          }}
          onReturnToTitle={() => {
            setTouchSprint(false);
            setCraftingOpen(false);
            engineRef.current?.returnToTitle();
          }}
          onToggleQuality={() => engineRef.current?.toggleQuality()}
          onOpenDownload={() => setDownloadOpen(true)}
        />
      )}

      {downloadOpen && <DownloadAppModal onClose={() => setDownloadOpen(false)} />}
    </main>
  );
}
