import { useEffect, useRef, useState } from 'react';
import { BoneViewerModal } from './components/BoneViewerModal';
import { ChestModal } from './components/ChestModal';
import { ChromeComputerModal } from './components/ChromeComputerModal';
import { CraftingDrawer, type CraftFilterCategory } from './components/CraftingDrawer';
import { DownloadAppModal } from './components/DownloadAppModal';
import { FullSelfViewModal } from './components/FullSelfViewModal';
import { GameHud } from './components/GameHud';
import { GameModal } from './components/GameModal';
import { MobileControls } from './components/MobileControls';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { TitleScreen } from './components/TitleScreen';
import { MATERIALS_CATALOG } from './game/catalogMaterials';
import { RECIPES_CATALOG } from './game/catalogRecipes';
import { createForestHorrorEngine, type ForestHorrorEngine } from './game/engine';
import { TOTAL_ANATOMY_COUNT, createInitialCorpseState } from './game/humanAnatomy';
import { createInitialBodyParts } from './game/rules';
import { loadSaveSlots, type SaveSlot } from './game/saveSystem';
import type { HudSnapshot, PcOsMode } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  outcome: 'none',
  deathReason: null,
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
  timeOfDay: 19.0,
  dayCount: 1,
  timePhase: 'dusk',
  formattedClock: '19:00',
  weather: 'clear',
  frostbite: 0,
  nearHeatSource: true,
  lightningFlash: 0,
  nearestThreatDist: 56,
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
  creativeMode: false,
  heartBpm: 72,
  heartStopped: false,
  bloodPct: 100,
  downed: false,
  bodyParts: createInitialBodyParts(),
  anatomyTotalParts: TOTAL_ANATOMY_COUNT,
  anatomyDamagedCount: 0,
  anatomyVitalDamagedCount: 0,
  anatomyDamagedMap: {},
  anatomyCorpseState: createInitialCorpseState(),
  anatomyLastDamagedPartIndex: null,
  inventory: {},
  craftedCounts: { rec_med_bandage: 2, rec_med_splint: 1 },
  totalMaterialsFound: 9,
  totalMaterialsCatalog: MATERIALS_CATALOG.length,
  totalCraftablesCatalog: RECIPES_CATALOG.length,
  equippedWeaponId: null,
  equippedWeaponName: null,
  buildMode: false,
  selectedBuildRecipeId: null,
  selectedBuildName: null,
  buildFloorLevel: 0,
  targetBuildStory: 0,
  buildPreviewValid: false,
  buildPreviewNearRiver: false,
  wireMode: false,
  wiringFromId: null,
  wireCount: 0,
  lightsCount: 0,
  poweredLightsCount: 0,
  generatorsCount: 0,
  structures: [],
  wires: [],
  activeChestId: null,
  activeComputerId: null,
  remotePlayers: [],
  roomCode: 'FOREST-1',
  multiplayerConnected: false,
  localPlayerName: 'poolBidd',
  distanceFromCamp: 6,
  activeChunksCount: 0,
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
  const [craftingInitialCat, setCraftingInitialCat] = useState<CraftFilterCategory>('all');
  const [boneViewerOpen, setBoneViewerOpen] = useState(false);
  const [boneViewerTab, setBoneViewerTab] = useState<'skeleton' | 'parts' | 'corpse'>('skeleton');
  const [fullSelfViewOpen, setFullSelfViewOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [savesOpen, setSavesOpen] = useState(false);
  const [menuComputerOpen, setMenuComputerOpen] = useState(false);
  const [saveSlots, setSaveSlots] = useState<SaveSlot[]>(() => loadSaveSlots());
  const [pcOsMode, setPcOsMode] = useState<PcOsMode>(() => {
    try {
      return window.localStorage.getItem('dead_timber_pc_os_mode') === 'windows10'
        ? 'windows10'
        : 'website';
    } catch {
      return 'website';
    }
  });

  const togglePcOsMode = () => {
    setPcOsMode((prev) => {
      const next: PcOsMode = prev === 'website' ? 'windows10' : 'website';
      try {
        window.localStorage.setItem('dead_timber_pc_os_mode', next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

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

  // Release pointer lock and pause engine hotkeys whenever an interactive modal/drawer opens
  useEffect(() => {
    const anyOverlayOpen =
      craftingOpen ||
      boneViewerOpen ||
      fullSelfViewOpen ||
      downloadOpen ||
      savesOpen ||
      menuComputerOpen;
    engineRef.current?.setMenuOverlayOpen(anyOverlayOpen);
    if (
      anyOverlayOpen ||
      Boolean(hud.activeChestId) ||
      Boolean(hud.activeComputerId)
    ) {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
  }, [craftingOpen, boneViewerOpen, fullSelfViewOpen, downloadOpen, savesOpen, menuComputerOpen, hud.activeChestId, hud.activeComputerId]);

  const openSavesManager = () => {
    setCraftingOpen(false);
    setBoneViewerOpen(false);
    setDownloadOpen(false);
    setMenuComputerOpen(false);
    setSaveSlots(engineRef.current?.getSaveSlots() ?? loadSaveSlots());
    setSavesOpen(true);
  };

  // Shortcuts: [C] Craft, [K] Bone Viewer, [Esc] close open modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (
        e.code === 'KeyC' &&
        !e.repeat &&
        hud.phase === 'playing' &&
        !hud.activeChestId &&
        !hud.activeComputerId &&
        !menuComputerOpen &&
        !downloadOpen &&
        !savesOpen
      ) {
        e.preventDefault();
        setBoneViewerOpen(false);
        setCraftingInitialCat('all');
        setCraftingOpen((prev) => !prev);
      } else if (
        e.code === 'KeyK' &&
        !e.repeat &&
        hud.phase === 'playing' &&
        !hud.activeChestId &&
        !hud.activeComputerId &&
        !menuComputerOpen &&
        !downloadOpen &&
        !savesOpen
      ) {
        e.preventDefault();
        setCraftingOpen(false);
        setBoneViewerTab('skeleton');
        setBoneViewerOpen((prev) => !prev);
      } else if (
        e.code === 'KeyU' &&
        !e.repeat &&
        !downloadOpen &&
        !savesOpen &&
        !menuComputerOpen &&
        !hud.activeComputerId
      ) {
        e.preventDefault();
        setCraftingOpen(false);
        setBoneViewerOpen(false);
        setFullSelfViewOpen((prev) => !prev);
      } else if (e.code === 'Escape' && !e.repeat) {
        if (fullSelfViewOpen) {
          setFullSelfViewOpen(false);
        } else if (savesOpen) {
          setSavesOpen(false);
        } else if (downloadOpen) {
          setDownloadOpen(false);
        } else if (menuComputerOpen) {
          setMenuComputerOpen(false);
        } else if (hud.activeComputerId) {
          engineRef.current?.closeComputer();
        } else if (boneViewerOpen) {
          setBoneViewerOpen(false);
        } else if (craftingOpen) {
          setCraftingOpen(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.phase, hud.activeChestId, hud.activeComputerId, craftingOpen, boneViewerOpen, fullSelfViewOpen, downloadOpen, savesOpen, menuComputerOpen]);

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
            setBoneViewerOpen(false);
            setMenuComputerOpen(false);
            engineRef.current?.start();
          }}
          quality={hud.quality}
          onToggleQuality={() => engineRef.current?.toggleQuality()}
          pcOsMode={pcOsMode}
          onTogglePcOsMode={togglePcOsMode}
          creativeMode={hud.creativeMode}
          onToggleCreative={() => engineRef.current?.toggleCreativeMode()}
          roomCode={hud.roomCode}
          playerName={hud.localPlayerName}
          onJoinRoom={(code, name) => engineRef.current?.joinRoom(code, name)}
          onOpenDownload={() => setDownloadOpen(true)}
          onOpenSaves={openSavesManager}
          onOpenComputer={() => {
            setSavesOpen(false);
            setDownloadOpen(false);
            setFullSelfViewOpen(false);
            setMenuComputerOpen(true);
          }}
          onOpenFullSelfView={() => setFullSelfViewOpen((prev) => !prev)}
          saveCount={saveSlots.length}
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
              setBoneViewerOpen(false);
              engineRef.current?.pause();
            }}
            onRestart={() => {
              setTouchSprint(false);
              setCraftingOpen(false);
              setBoneViewerOpen(false);
              engineRef.current?.restart();
            }}
            onToggleFirstPerson={() => engineRef.current?.toggleFirstPerson()}
            onToggleQuality={() => engineRef.current?.toggleQuality()}
            onToggleCreative={() => engineRef.current?.toggleCreativeMode()}
            onOpenCrafting={() => {
              setBoneViewerOpen(false);
              setCraftingInitialCat('all');
              setCraftingOpen(true);
            }}
            onOpenBoneViewer={() => {
              setCraftingOpen(false);
              setBoneViewerTab('skeleton');
              setBoneViewerOpen(true);
            }}
            onToggleFullSelfView={() => {
              setCraftingOpen(false);
              setBoneViewerOpen(false);
              setFullSelfViewOpen((prev) => !prev);
            }}
            onOpenSaves={openSavesManager}
            onInteract={() => engineRef.current?.triggerInteract()}
            onToggleBuildMode={() => engineRef.current?.toggleBuildMode()}
            onStepBuildFloor={(delta) => engineRef.current?.stepBuildFloor(delta)}
            onToggleWireMode={() => engineRef.current?.toggleWireMode()}
            onCancelWire={() => engineRef.current?.cancelWire()}
            onConfirmBuild={() => engineRef.current?.confirmBuild()}
            onHunt={() => engineRef.current?.triggerHunt()}
          />

          {mobileControlsEnabled &&
            !craftingOpen &&
            !boneViewerOpen &&
            !savesOpen &&
            !hud.activeChestId &&
            !hud.activeComputerId && (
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
                onOpenBoneViewer={() => {
                  setBoneViewerTab('skeleton');
                  setBoneViewerOpen(true);
                }}
                onHunt={() => engineRef.current?.triggerHunt()}
                onConfirmBuild={() => engineRef.current?.confirmBuild()}
              />
            )}

          {craftingOpen && (
            <CraftingDrawer
              hud={hud}
              initialCategory={craftingInitialCat}
              onCraft={(recipeId) => engineRef.current?.craftRecipe(recipeId)}
              onUseOrEquip={(recipeId) => engineRef.current?.useOrEquipItem(recipeId)}
              onClose={() => setCraftingOpen(false)}
            />
          )}

          {boneViewerOpen && (
            <BoneViewerModal
              hud={hud}
              initialTab={boneViewerTab}
              onUseMedicalTool={(toolId, partId, targetRemoteId) =>
                engineRef.current?.useMedicalTool(toolId, partId, targetRemoteId) ?? {
                  ok: false,
                  message: 'Engine unavailable',
                }
              }
              onDamageAnatomyPart={(idx, amt) => engineRef.current?.damageAnatomyPart(idx, amt)}
              onRepairAnatomyPart={(idx, amt) => engineRef.current?.repairAnatomyPart(idx, amt)}
              onScrubCorpse={(sec) => engineRef.current?.scrubCorpsePreview(sec)}
              onResetCorpse={() => engineRef.current?.resetCorpsePreview()}
              onOpenCrafting={(cat) => {
                setCraftingInitialCat(cat ?? 'all');
                setCraftingOpen(true);
              }}
              onClose={() => setBoneViewerOpen(false)}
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

          {hud.activeComputerId && (
            <ChromeComputerModal
              hud={hud}
              pcOsMode={pcOsMode}
              onTogglePcOsMode={togglePcOsMode}
              onOpenCrafting={() => {
                engineRef.current?.closeComputer();
                setCraftingOpen(true);
              }}
              onClose={() => engineRef.current?.closeComputer()}
            />
          )}
        </>
      )}

      {(hud.phase === 'paused' || hud.phase === 'gameover') && (
        <GameModal
          hud={hud}
          pcOsMode={pcOsMode}
          onTogglePcOsMode={togglePcOsMode}
          onResume={() => engineRef.current?.resume()}
          onRestart={() => {
            setTouchSprint(false);
            setCraftingOpen(false);
            setBoneViewerOpen(false);
            setMenuComputerOpen(false);
            engineRef.current?.restart();
          }}
          onReturnToTitle={() => {
            setTouchSprint(false);
            setCraftingOpen(false);
            setBoneViewerOpen(false);
            setMenuComputerOpen(false);
            engineRef.current?.returnToTitle();
          }}
          onToggleQuality={() => engineRef.current?.toggleQuality()}
          onToggleCreative={() => engineRef.current?.toggleCreativeMode()}
          onJoinRoom={(code, name) => engineRef.current?.joinRoom(code, name)}
          onOpenDownload={() => setDownloadOpen(true)}
          onOpenSaves={openSavesManager}
          onOpenCorpseInspector={() => {
            setBoneViewerTab('corpse');
            setBoneViewerOpen(true);
          }}
          onOpenComputer={() => {
            setSavesOpen(false);
            setDownloadOpen(false);
            setFullSelfViewOpen(false);
            setMenuComputerOpen(true);
          }}
          onOpenFullSelfView={() => setFullSelfViewOpen((prev) => !prev)}
          saveCount={saveSlots.length}
        />
      )}

      {(hud.phase === 'paused' || hud.phase === 'gameover') && boneViewerOpen && (
        <BoneViewerModal
          hud={hud}
          initialTab={boneViewerTab}
          onUseMedicalTool={(toolId, partId, targetRemoteId) =>
            engineRef.current?.useMedicalTool(toolId, partId, targetRemoteId) ?? {
              ok: false,
              message: 'Engine unavailable',
            }
          }
          onDamageAnatomyPart={(idx, amt) => engineRef.current?.damageAnatomyPart(idx, amt)}
          onRepairAnatomyPart={(idx, amt) => engineRef.current?.repairAnatomyPart(idx, amt)}
          onScrubCorpse={(sec) => engineRef.current?.scrubCorpsePreview(sec)}
          onResetCorpse={() => engineRef.current?.resetCorpsePreview()}
          onOpenCrafting={(cat) => {
            setCraftingInitialCat(cat ?? 'all');
            setCraftingOpen(true);
          }}
          onClose={() => setBoneViewerOpen(false)}
        />
      )}

      {menuComputerOpen && !hud.activeComputerId && (
        <ChromeComputerModal
          hud={hud}
          pcOsMode={pcOsMode}
          menuMode
          onTogglePcOsMode={togglePcOsMode}
          onOpenCrafting={() => {
            setMenuComputerOpen(false);
            if (hud.phase === 'playing') {
              setCraftingOpen(true);
            }
          }}
          onClose={() => setMenuComputerOpen(false)}
        />
      )}

      {savesOpen && (
        <SaveSlotsModal
          hud={hud}
          currentRunId={engineRef.current?.getRunId() ?? ''}
          slots={saveSlots}
          canSaveCurrent={hud.phase === 'playing' || hud.phase === 'paused'}
          onSaveNew={(name) => {
            if (!engineRef.current) return;
            setSaveSlots(engineRef.current.saveToNewSlot(name));
          }}
          onReplaceSlot={(slotId) => {
            if (!engineRef.current) return;
            setSaveSlots(engineRef.current.replaceSaveSlotById(slotId));
          }}
          onLoadSlot={(slotId) => {
            if (!engineRef.current) return;
            if (engineRef.current.loadSaveSlotById(slotId)) {
              setTouchSprint(false);
              setCraftingOpen(false);
              setBoneViewerOpen(false);
              setSavesOpen(false);
            }
          }}
          onDeleteSlot={(slotId) => {
            if (!engineRef.current) return;
            setSaveSlots(engineRef.current.deleteSaveSlotById(slotId));
          }}
          onNewGame={() => {
            setTouchSprint(false);
            setCraftingOpen(false);
            setBoneViewerOpen(false);
            setSavesOpen(false);
            engineRef.current?.restart();
          }}
          onClose={() => setSavesOpen(false)}
        />
      )}

      {downloadOpen && <DownloadAppModal onClose={() => setDownloadOpen(false)} />}

      {fullSelfViewOpen && (
        <FullSelfViewModal hud={hud} onClose={() => setFullSelfViewOpen(false)} />
      )}
    </main>
  );
}
