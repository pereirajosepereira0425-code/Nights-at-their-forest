import { useEffect, useRef, useState, type FC } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ANATOMY_CAMERA_PRESETS,
  ANATOMY_LAYERS,
  buildAnatomy3DModel,
  type AnatomyCameraPreset,
  type AnatomyLayerId,
  type InspectableOrganInfo,
} from '../game/anatomy3DBuilder';
import { getAnatomyPartMeta } from '../game/humanAnatomy';
import type { HudSnapshot } from '../game/types';

interface FullSelfViewModalProps {
  hud: HudSnapshot;
  onClose: () => void;
}

const DEFAULT_LAYER_VIS: Record<AnatomyLayerId, boolean> = ANATOMY_LAYERS.reduce(
  (acc, l) => {
    acc[l.id] = l.defaultVisible;
    return acc;
  },
  {} as Record<AnatomyLayerId, boolean>,
);

const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const FullSelfViewModal: FC<FullSelfViewModalProps> = ({ hud, onClose }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hudRef = useRef(hud);
  hudRef.current = hud;

  const [layerVis, setLayerVis] = useState<Record<AnatomyLayerId, boolean>>(DEFAULT_LAYER_VIS);
  const [explodePct, setExplodePct] = useState(0);
  const [skinOpacityPct, setSkinOpacityPct] = useState(14);
  const [autoSpin, setAutoSpin] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [activePreset, setActivePreset] = useState<AnatomyCameraPreset['id']>('full');
  const [selectedInfo, setSelectedInfo] = useState<InspectableOrganInfo | null>(null);

  const controlsStateRef = useRef({
    layerVis: DEFAULT_LAYER_VIS,
    explodeTarget: 0,
    skinOpacity: 0.14,
    autoSpin: true,
    camTransitionActive: false,
  });
  const requestRenderRef = useRef<() => void>(() => {});
  const applyPresetRef = useRef<(preset: AnatomyCameraPreset) => void>(() => {});
  const resetViewRef = useRef<() => void>(() => {});

  // Sync React controls to live 3D refs without tearing down WebGL
  useEffect(() => {
    controlsStateRef.current.layerVis = layerVis;
    requestRenderRef.current();
  }, [layerVis]);

  useEffect(() => {
    controlsStateRef.current.explodeTarget = explodePct / 100;
    requestRenderRef.current();
  }, [explodePct]);

  useEffect(() => {
    controlsStateRef.current.skinOpacity = skinOpacityPct / 100;
    requestRenderRef.current();
  }, [skinOpacityPct]);

  useEffect(() => {
    controlsStateRef.current.autoSpin = autoSpin;
    requestRenderRef.current();
  }, [autoSpin]);

  useEffect(() => {
    requestRenderRef.current();
  }, [hud.anatomyDamagedMap, hud.anatomyCorpseState, hud.heartBpm, hud.heartStopped]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a12);
    scene.fog = new THREE.FogExp2(0x060a12, 0.085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 40);
    camera.position.set(0.28, 1.02, 3.55);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.76, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.35;
    controls.maxDistance = 7.5;
    controls.autoRotate = !isSoftwareGl && controlsStateRef.current.autoSpin;
    controls.autoRotateSpeed = 1.4;
    controls.update();

    // 3-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(2.4, 3.2, 2.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 12;
      keyLight.shadow.camera.left = -2;
      keyLight.shadow.camera.right = 2;
      keyLight.shadow.camera.top = 2.5;
      keyLight.shadow.camera.bottom = -0.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-2.6, 1.8, -2.5);
    scene.add(rimLight);

    // Subtle forensic studio pedestal grid
    const grid = new THREE.GridHelper(6, 24, 0x1e3a5f, 0x0f172a);
    grid.position.y = 0;
    scene.add(grid);

    const model = buildAnatomy3DModel();
    scene.add(model.root);
    model.applyVisibility(controlsStateRef.current.layerVis);
    model.applySkinOpacity(controlsStateRef.current.skinOpacity);
    model.applyPhysiology(hudRef.current.anatomyDamagedMap, hudRef.current.anatomyCorpseState);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    let pointerDownX = 0;
    let pointerDownY = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (moved > 6) return; // Dragged to spin, not a click pick
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(model.pickables, true);
      if (hits.length > 0) {
        const hit = hits[0];
        if (hit.object === model.atlasMesh && typeof hit.instanceId === 'number') {
          const meta = getAnatomyPartMeta(hit.instanceId);
          setSelectedInfo({
            id: `part_${meta.index}`,
            name: meta.name,
            system: meta.system,
            layer: 'cells_atlas',
            region: meta.region,
            description: meta.functionText,
            partIndex: meta.index,
          });
          return;
        }
        let curr: THREE.Object3D | null = hit.object;
        while (curr) {
          if (curr.userData?.organInfo) {
            setSelectedInfo(curr.userData.organInfo as InspectableOrganInfo);
            return;
          }
          curr = curr.parent;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let frameId = 0;
    let disposed = false;
    let currentExplode = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    let renderBusy = false;
    let renderDirty = false;
    let lastDamagedRef = hudRef.current.anatomyDamagedMap;
    let lastCorpseStage = hudRef.current.anatomyCorpseState.stage;
    let lastCorpseSoul = Math.round(hudRef.current.anatomyCorpseState.soulDeparturePct);

    const applySceneState = (dt: number, elapsedSec: number) => {
      const cfg = controlsStateRef.current;
      model.applyVisibility(cfg.layerVis);
      model.applySkinOpacity(cfg.skinOpacity);

      if (isSoftwareGl) {
        currentExplode = cfg.explodeTarget;
      } else {
        currentExplode = THREE.MathUtils.damp(currentExplode, cfg.explodeTarget, 8, dt);
        if (Math.abs(currentExplode - cfg.explodeTarget) < 0.002) {
          currentExplode = cfg.explodeTarget;
        }
      }
      model.applyExplode(currentExplode);

      const h = hudRef.current;
      const soulRounded = Math.round(h.anatomyCorpseState.soulDeparturePct);
      if (
        h.anatomyDamagedMap !== lastDamagedRef ||
        h.anatomyCorpseState.stage !== lastCorpseStage ||
        soulRounded !== lastCorpseSoul
      ) {
        lastDamagedRef = h.anatomyDamagedMap;
        lastCorpseStage = h.anatomyCorpseState.stage;
        lastCorpseSoul = soulRounded;
        model.applyPhysiology(h.anatomyDamagedMap, h.anatomyCorpseState);
      }

      model.updateVitalAnimation(elapsedSec, h.heartBpm, h.heartStopped, h.anatomyCorpseState);

      controls.autoRotate = !isSoftwareGl && cfg.autoSpin;
      if (cfg.camTransitionActive) {
        camera.position.lerp(_camGoalPos, 1 - Math.exp(-8 * dt));
        controls.target.lerp(_camGoalTarget, 1 - Math.exp(-8 * dt));
        if (
          camera.position.distanceTo(_camGoalPos) < 0.01 &&
          controls.target.distanceTo(_camGoalTarget) < 0.01
        ) {
          camera.position.copy(_camGoalPos);
          controls.target.copy(_camGoalTarget);
          cfg.camTransitionActive = false;
        }
      }
      controls.update();
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const renderOnce = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        applySceneState(dt, (now - startTime) / 1000);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (
            renderDirty ||
            controlsStateRef.current.camTransitionActive ||
            Math.abs(currentExplode - controlsStateRef.current.explodeTarget) > 0.002
          ) {
            renderOnce();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    // Continuous smooth loop on GPU; on-demand coalesced rendering on software WebGL
    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      applySceneState(dt, (now - startTime) / 1000);
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    };

    requestRenderRef.current = isSoftwareGl ? renderOnce : () => {};

    applyPresetRef.current = (preset: AnatomyCameraPreset) => {
      _camGoalPos.set(preset.position[0], preset.position[1], preset.position[2]);
      _camGoalTarget.set(preset.target[0], preset.target[1], preset.target[2]);
      if (isSoftwareGl) {
        camera.position.copy(_camGoalPos);
        controls.target.copy(_camGoalTarget);
        controls.update();
        renderOnce();
      } else {
        controlsStateRef.current.camTransitionActive = true;
      }
    };

    resetViewRef.current = () => {
      applyPresetRef.current(ANATOMY_CAMERA_PRESETS[0]);
    };

    const onControlStart = () => {
      controlsStateRef.current.camTransitionActive = false;
    };
    const onControlChange = () => {
      if (isSoftwareGl) renderOnce();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (isSoftwareGl) renderOnce();
    });
    resizeObserver.observe(mount);

    if (isSoftwareGl) {
      renderOnce();
    } else {
      tick();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      model.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  const toggleLayer = (id: AnatomyLayerId) => {
    setLayerVis((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllLayers = (value: boolean) => {
    const next = {} as Record<AnatomyLayerId, boolean>;
    for (const l of ANATOMY_LAYERS) next[l.id] = value;
    setLayerVis(next);
  };

  const selectedMeta =
    selectedInfo && typeof selectedInfo.partIndex === 'number'
      ? getAnatomyPartMeta(selectedInfo.partIndex)
      : null;
  const selectedDamage =
    selectedInfo && typeof selectedInfo.partIndex === 'number'
      ? hud.anatomyDamagedMap[selectedInfo.partIndex]
      : undefined;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#060a12]"
      role="dialog"
      aria-label="Full self view 3D Anatomy Viewer"
      data-testid="full-self-view-modal"
    >
      {/* Isolated Full-Viewport WebGL Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Title Badge */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 pointer-events-none flex flex-col gap-2 max-w-[320px]">
        <div className="bg-[#090e18]/92 border border-[#334155] px-3 py-2 shadow-lg pointer-events-auto">
          <div className="flex items-center gap-2">
            <span className="text-base">🧬</span>
            <h2 className="font-bold text-sm sm:text-base tracking-wider text-[#f8fafc] uppercase">
              Full self view
            </h2>
            <span className="font-mono-hud text-[10px] px-1.5 py-0.5 bg-[#0f172a] border border-[#38bdf8]/50 text-[#7dd3fc]">
              {hud.anatomyTotalParts.toLocaleString()} PARTS
            </span>
          </div>
          <div className="font-mono-hud text-[10px] text-[#94a3b8] mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5">
            <span style={{ color: hud.heartStopped ? '#ef4444' : '#fb7185' }}>
              💓 {hud.heartStopped ? 'STOPPED' : `${hud.heartBpm} BPM`}
            </span>
            <span style={{ color: hud.bloodPct <= 30 ? '#ef4444' : '#fca5a5' }}>
              🩸 {hud.bloodPct}%
            </span>
            <span style={{ color: hud.anatomyDamagedCount > 0 ? '#fbbf24' : '#86efac' }}>
              {hud.anatomyDamagedCount > 0 ? `⚠️ ${hud.anatomyDamagedCount} DAMAGED` : '✓ ALL INTACT'}
            </span>
            {hud.anatomyCorpseState.isCorpse && (
              <span className="text-[#c084fc]">⚰️ {hud.anatomyCorpseState.stage.toUpperCase()}</span>
            )}
          </div>
          <div className="font-mono-hud text-[9px] text-[#64748b] mt-1">
            Drag to spin 360° · Scroll to zoom · Click any organ/node to inspect
          </div>
        </div>

        {/* Selected Organ / Part Readout (only shown after user clicks a 3D organ/node) */}
        {selectedInfo && (
          <div className="bg-[#090e18]/94 border border-[#38bdf8]/70 px-3 py-2 shadow-lg pointer-events-auto">
            <div className="flex items-start justify-between gap-2">
              <div className="font-bold text-xs text-[#f8fafc]">{selectedInfo.name}</div>
              <button
                type="button"
                onClick={() => setSelectedInfo(null)}
                aria-label="Clear selection"
                className="text-[#94a3b8] hover:text-[#f8fafc] text-xs font-mono-hud cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="font-mono-hud text-[10px] mt-0.5" style={{ color: selectedDamage ? '#fbbf24' : '#86efac' }}>
              {selectedDamage
                ? `STATUS: ${selectedDamage.status.toUpperCase()} (${Math.round(selectedDamage.hp)}% HP)`
                : 'STATUS: INTACT (100%)'}
              {' · '}REGION: {selectedInfo.region.toUpperCase()}
            </div>
            <p className="text-[11px] text-[#cbd5e1] mt-1 leading-snug">{selectedInfo.description}</p>
            {selectedMeta && (
              <div className="font-mono-hud text-[9px] text-[#94a3b8] mt-1 pt-1 border-t border-[#1e293b]">
                <div>If damaged: {selectedMeta.damageEffect}</div>
                <div className="text-[#7dd3fc] mt-0.5">Treatment: {selectedMeta.treatment}</div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top-Right Turn Off Button */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setActivePreset('full');
            setExplodePct(0);
            resetViewRef.current();
          }}
          className="px-2.5 py-1.5 bg-[#0f172a]/95 hover:bg-[#1e293b] border border-[#475569] font-mono-hud text-[11px] font-bold text-[#e2e8f0] cursor-pointer"
        >
          ↺ Reset
        </button>
        <button
          type="button"
          data-testid="full-self-view-close"
          onClick={onClose}
          className="px-3.5 py-1.5 bg-[#991b1b] hover:bg-[#b91c1c] border border-[#fca5a5]/60 font-mono-hud text-xs font-bold text-[#f8fafc] uppercase cursor-pointer shadow-lg"
        >
          ✕ Turn Off [U / ESC]
        </button>
      </div>

      {/* Collapsible Unified Bottom Control Dock (Zero Mid-Screen Occlusion) */}
      <div
        className="fixed bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none"
        style={{ width: 'min(960px, 95vw)' }}
      >
        <button
          type="button"
          data-testid="full-self-view-dock-toggle"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto px-3 py-1 bg-[#0b1017]/95 hover:bg-[#1e293b] border border-b-0 border-[#475569] font-mono-hud text-[10px] font-bold text-[#cbd5e1] uppercase cursor-pointer"
        >
          {dockOpen ? '▾ Hide Controls' : '▴ Show Controls'}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto w-full bg-[#090e18]/94 border border-[#475569] px-3 py-2.5 shadow-[0_10px_32px_rgba(0,0,0,0.85)] flex flex-col gap-2">
            {/* Row 1: Camera Presets + Exploded Slider + Skin Opacity + Auto-Spin */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {ANATOMY_CAMERA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`cam-preset-${preset.id}`}
                    onClick={() => {
                      setActivePreset(preset.id);
                      applyPresetRef.current(preset);
                    }}
                    className="px-2 py-1 border font-mono-hud text-[10px] font-bold uppercase cursor-pointer"
                    style={{
                      backgroundColor: activePreset === preset.id ? '#0284c7' : '#0f172a',
                      borderColor: activePreset === preset.id ? '#7dd3fc' : '#334155',
                      color: activePreset === preset.id ? '#ffffff' : '#cbd5e1',
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAutoSpin((s) => !s)}
                  className="px-2 py-1 border font-mono-hud text-[10px] font-bold uppercase cursor-pointer"
                  style={{
                    backgroundColor: autoSpin ? '#15803d' : '#0f172a',
                    borderColor: autoSpin ? '#86efac' : '#334155',
                    color: '#f8fafc',
                  }}
                >
                  ⟳ Spin {autoSpin ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 font-mono-hud text-[10px] text-[#cbd5e1]">
                <label className="flex items-center gap-1.5">
                  <span className="text-[#94a3b8]">Explode</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={explodePct}
                    data-testid="full-self-explode-slider"
                    onChange={(e) => setExplodePct(Number(e.target.value))}
                    className="w-20 accent-[#38bdf8] cursor-pointer"
                  />
                  <span className="w-8 text-right">{explodePct}%</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <span className="text-[#94a3b8]">Skin</span>
                  <input
                    type="range"
                    min={0}
                    max={65}
                    value={skinOpacityPct}
                    onChange={(e) => setSkinOpacityPct(Number(e.target.value))}
                    className="w-20 accent-[#38bdf8] cursor-pointer"
                  />
                  <span className="w-8 text-right">{skinOpacityPct}%</span>
                </label>
              </div>
            </div>

            {/* Row 2: Layer Toggle Chips for Literally Every System */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#1e293b]">
              <button
                type="button"
                onClick={() => setAllLayers(true)}
                className="px-2 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] font-mono-hud text-[10px] font-bold text-[#e2e8f0] uppercase cursor-pointer"
              >
                All ON
              </button>
              <button
                type="button"
                onClick={() => setAllLayers(false)}
                className="px-2 py-0.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] font-mono-hud text-[10px] font-bold text-[#94a3b8] uppercase cursor-pointer"
              >
                All OFF
              </button>
              {ANATOMY_LAYERS.map((layer) => {
                const on = layerVis[layer.id];
                return (
                  <button
                    key={layer.id}
                    type="button"
                    data-testid={`layer-toggle-${layer.id}`}
                    onClick={() => toggleLayer(layer.id)}
                    className="px-2 py-0.5 border font-mono-hud text-[10px] font-bold uppercase cursor-pointer"
                    style={{
                      backgroundColor: on ? '#1e293b' : '#06080b',
                      borderColor: on ? layer.color : '#1e293b',
                      color: on ? '#f8fafc' : '#64748b',
                    }}
                  >
                    {layer.emoji} {layer.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
