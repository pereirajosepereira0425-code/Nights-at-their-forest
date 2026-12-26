import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createAnimalVisual, updateAnimalVisual, type AnimalVisual } from './animalBuilder';
import { HorrorAudioEngine } from './audio';
import {
  animatePoolBiddRig,
  createRemoteTeammateMesh,
  loadPoolBiddAvatar,
  type PoolBiddRig,
} from './avatarLoader';
import {
  createBuildPreviewMesh,
  createResourceNodeMesh,
  createStructureMesh,
  createWireMesh,
  getStructureWireAnchor,
  updateBuildPreviewMesh,
} from './buildingBuilder';
import { MATERIALS_CATALOG } from './catalogMaterials';
import { RECIPES_BY_ID, RECIPES_CATALOG } from './catalogRecipes';
import { CHUNK_SIZE, generateInfiniteChunk } from './chunkGenerator';
import {
  computeDayNightAtmosphere,
  createDarkAdaptationState,
  scotopicUniforms,
  stepDarkAdaptation,
} from './darkness';
import { createEnemyVisual, updateEnemyVisual, type EnemyVisual } from './enemyBuilder';
import { buildRetroForestScene, type BuiltForest } from './forestBuilder';
import {
  createInitialCorpseState,
  damageSpecificAnatomyPart,
  getAnatomySummary,
  repairSpecificAnatomyPart,
  scrubCorpseTime,
} from './humanAnatomy';
import { MultiplayerClient } from './multiplayerClient';
import { applyForestQualityPreset, upgradeForestWithRealScans } from './realisticForestAssets';
import {
  FLOOR_HEIGHT,
  applyIncomingMedicalAction,
  cancelWire,
  computeTargetGuidance,
  craftItem,
  createInitialSimulationState,
  formatGameClock,
  getBuildPreviewPose,
  getOwnedWireCount,
  getTargetBuildStory,
  getWalkableSurfaceY,
  isStructureLit,
  placeStructure,
  serializeLocalToRemoteState,
  setToast,
  stepBuildFloorLevel,
  stepSimulation,
  toggleCreativeMode as toggleSimCreativeMode,
  toggleWireMode,
  transferChestItem,
  useMedicalTool as simUseMedicalTool,
  useOrEquipCraftedItem,
} from './rules';
import {
  deleteSaveSlot,
  loadSaveSlots,
  replaceSaveSlot,
  restoreSimulationFromSave,
  saveNewSlot,
  type SaveSlot,
} from './saveSystem';
import { createWorldTextures } from './textures';
import type {
  BodyPartId,
  GamePhase,
  HudSnapshot,
  InputState,
  MedicalToolId,
  QualityPreset,
  SimulationState,
  WeatherKind,
} from './types';
import { generateWorldLayout, groundHeightAt } from './worldData';

const PARTICLE_COUNT = 160;

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  r: number;
  g: number;
  b: number;
}

export interface ForestHorrorEngine {
  start: () => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  returnToTitle: () => void;
  toggleMute: () => void;
  toggleFirstPerson: () => void;
  triggerInteract: () => void;
  triggerHunt: () => void;
  setVirtualMove: (x: number, y: number) => void;
  triggerJump: () => void;
  toggleFlashlight: () => void;
  setTouchSprint: (active: boolean) => void;
  setQuality: (preset: QualityPreset) => void;
  toggleQuality: () => void;
  toggleCreativeMode: () => void;
  craftRecipe: (recipeId: string) => void;
  useOrEquipItem: (recipeId: string) => void;
  useMedicalTool: (
    toolId: MedicalToolId,
    partId?: BodyPartId,
    targetRemoteId?: string,
  ) => { ok: boolean; message: string };
  damageAnatomyPart: (partIndex: number, amount?: number) => void;
  repairAnatomyPart: (partIndex: number, amount?: number) => void;
  scrubCorpsePreview: (targetSeconds: number) => void;
  resetCorpsePreview: () => void;
  toggleBuildMode: (recipeId?: string) => void;
  stepBuildFloor: (delta: number) => void;
  toggleWireMode: () => void;
  cancelWire: () => void;
  confirmBuild: () => void;
  closeChest: () => void;
  closeComputer: () => void;
  setMenuOverlayOpen: (open: boolean) => void;
  transferChest: (chestId: string, itemKey: string, dir: 'deposit' | 'withdraw', amount?: number) => void;
  joinRoom: (roomCode: string, playerName?: string) => void;
  getRunId: () => string;
  getSaveSlots: () => SaveSlot[];
  saveToNewSlot: (name: string) => SaveSlot[];
  replaceSaveSlotById: (slotId: string) => SaveSlot[];
  loadSaveSlotById: (slotId: string) => boolean;
  deleteSaveSlotById: (slotId: string) => SaveSlot[];
  dispose: () => void;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _pColor = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createForestHorrorEngine(
  mountEl: HTMLElement,
  onHudUpdate: (hud: HudSnapshot) => void,
  autostart = false,
): ForestHorrorEngine {
  let quality: QualityPreset = 'high';
  try {
    const saved = window.localStorage.getItem('dead_timber_quality');
    if (saved === 'low' || saved === 'high') quality = saved;
  } catch {
    // Ignore storage unavailability
  }

  const isSoftwareGl = detectSoftwareWebGL();
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: isSoftwareGl,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(
    quality === 'low'
      ? isSoftwareGl ? 0.85 : 1
      : isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
  );
  renderer.shadowMap.enabled = quality === 'high' && !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(mountEl.clientWidth || window.innerWidth, mountEl.clientHeight || window.innerHeight);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.tabIndex = 0;
  mountEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x09101c);
  scene.fog = new THREE.FogExp2(0x09101c, 0.025);

  const camera = new THREE.PerspectiveCamera(
    68,
    (mountEl.clientWidth || window.innerWidth) / (mountEl.clientHeight || window.innerHeight),
    0.1,
    185,
  );

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.34;
  pmremGenerator.dispose();

  const hemiLight = new THREE.HemisphereLight(0x6484b8, 0x162215, 0.72);
  scene.add(hemiLight);

  const moonLight = new THREE.DirectionalLight(0xa8c7fa, 0.96);
  moonLight.position.set(26, 40, -28);

  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 18),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe, fog: false }),
  );
  moonDisc.position.set(42, 46, -85);
  moonDisc.lookAt(0, 0, 0);
  scene.add(moonDisc);
  if (!isSoftwareGl) {
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.near = 2;
    moonLight.shadow.camera.far = 95;
    const d = 38;
    moonLight.shadow.camera.left = -d;
    moonLight.shadow.camera.right = d;
    moonLight.shadow.camera.top = d;
    moonLight.shadow.camera.bottom = -d;
    moonLight.shadow.bias = -0.0005;
    moonLight.shadow.normalBias = 0.02;
  }
  scene.add(moonLight);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = createWorldTextures(maxAniso);
  const layout = generateWorldLayout();
  const forest: BuiltForest = buildRetroForestScene(layout, textures, !isSoftwareGl);
  scene.add(forest.group);

  const darkState = createDarkAdaptationState();
  let currentAdaptationPct = 0;

  const playerContactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.75, 16),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  playerContactShadow.rotation.x = -Math.PI / 2;
  scene.add(playerContactShadow);

  let bestPages = 0;
  let bestTime: number | null = null;
  const sim: SimulationState = createInitialSimulationState(bestPages, bestTime, layout.colliders);
  if (autostart) {
    sim.phase = 'playing';
  }
  document.body.dataset.state = sim.phase;

  let runId = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  // Enemies Visuals (synced dynamically for Red Moon spawns & Save/Load)
  const enemyVisuals = new Map<string, EnemyVisual>();
  function syncEnemiesVisuals(): void {
    const aliveIds = new Set<string>();
    for (const e of sim.enemies) {
      aliveIds.add(e.id);
      if (!enemyVisuals.has(e.id)) {
        const vis = createEnemyVisual(e, textures, !isSoftwareGl);
        scene.add(vis.root);
        enemyVisuals.set(e.id, vis);
      }
    }
    for (const [id, vis] of enemyVisuals.entries()) {
      if (!aliveIds.has(id)) {
        scene.remove(vis.root);
        enemyVisuals.delete(id);
      }
    }
  }
  syncEnemiesVisuals();

  // Animals Visuals
  const animalVisuals = new Map<string, AnimalVisual>();
  for (const a of sim.animals) {
    const vis = createAnimalVisual(a, !isSoftwareGl);
    scene.add(vis.root);
    animalVisuals.set(a.id, vis);
  }

  // Harvestable Resource Node Visuals
  const nodeVisuals = new Map<string, THREE.Group>();
  for (const node of sim.resourceNodes) {
    const mesh = createResourceNodeMesh(node, textures);
    scene.add(mesh);
    nodeVisuals.set(node.id, mesh);
  }

  // Shared Geometries/Materials for Infinite Wilderness Chunks (zero leaks!)
  const chunkTrunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.6, 7);
  const chunkCanopy1Geo = new THREE.ConeGeometry(2.0, 3.2, 7);
  const chunkCanopy2Geo = new THREE.ConeGeometry(1.4, 2.5, 7);
  const chunkRockGeo = new THREE.DodecahedronGeometry(0.85, 0);
  const chunkTrunkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.barkColor,
    bumpMap: textures.barkBump,
    bumpScale: 0.04,
    roughness: 0.9,
  });
  const chunkPineMat = new THREE.MeshStandardMaterial({
    color: 0x164e2e,
    roughness: 0.88,
  });
  const chunkRockMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    map: textures.stoneColor,
    roughness: 0.85,
  });

  const activeChunkVisuals = new Map<
    string,
    { group: THREE.Group; groundGeo: THREE.PlaneGeometry }
  >();

  function syncInfiniteChunkVisuals(): void {
    const activeSet = new Set(sim.activeChunkKeys);

    // 1. Dispose chunks that walked out of range
    for (const [key, entry] of activeChunkVisuals.entries()) {
      if (!activeSet.has(key)) {
        scene.remove(entry.group);
        entry.groundGeo.dispose();
        activeChunkVisuals.delete(key);
      }
    }

    // 2. Build visuals for newly loaded outer chunks
    for (const key of sim.activeChunkKeys) {
      if (activeChunkVisuals.has(key)) continue;
      const [cxStr, czStr] = key.split(',');
      const cx = Number(cxStr);
      const cz = Number(czStr);
      const chunkData = generateInfiniteChunk(cx, cz);
      const chunkGroup = new THREE.Group();
      const originX = cx * CHUNK_SIZE;
      const originZ = cz * CHUNK_SIZE;

      // Ground tile seamlessly matching forest terrain heightfield
      const groundGeo = new THREE.PlaneGeometry(CHUNK_SIZE + 0.5, CHUNK_SIZE + 0.5, 8, 8);
      groundGeo.rotateX(-Math.PI / 2);
      const pos = groundGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i);
        pos.setY(i, groundHeightAt(originX + lx, originZ + lz));
      }
      groundGeo.computeVertexNormals();
      const groundMesh = new THREE.Mesh(groundGeo, forest.terrainMat);
      groundMesh.position.set(originX, 0, originZ);
      groundMesh.receiveShadow = true;
      chunkGroup.add(groundMesh);

      // Trees
      for (const t of chunkData.trees) {
        const ty = groundHeightAt(t.x, t.z);
        const treeG = new THREE.Group();
        treeG.position.set(t.x, ty, t.z);
        treeG.scale.setScalar(t.scale);
        treeG.rotation.y = t.rotation;

        const trunk = new THREE.Mesh(chunkTrunkGeo, chunkTrunkMat);
        trunk.position.y = 1.8;
        treeG.add(trunk);

        if (t.kind === 'pine') {
          const c1 = new THREE.Mesh(chunkCanopy1Geo, chunkPineMat);
          c1.position.y = 4.0;
          const c2 = new THREE.Mesh(chunkCanopy2Geo, chunkPineMat);
          c2.position.y = 5.6;
          treeG.add(c1, c2);
        }
        chunkGroup.add(treeG);
      }

      // Rocks
      for (const rk of chunkData.rocks) {
        const ry = groundHeightAt(rk.x, rk.z);
        const rMesh = new THREE.Mesh(chunkRockGeo, chunkRockMat);
        rMesh.position.set(rk.x, ry + rk.scaleY * 0.35, rk.z);
        rMesh.scale.set(rk.scaleX, rk.scaleY, rk.scaleZ);
        rMesh.rotation.y = rk.rotation;
        chunkGroup.add(rMesh);
      }

      scene.add(chunkGroup);
      activeChunkVisuals.set(key, { group: chunkGroup, groundGeo });
    }

    // 3. Ensure resourceNodes & animals visuals stay synced with active chunks
    const liveNodeIds = new Set(sim.resourceNodes.map((n) => n.id));
    for (const [id, mesh] of nodeVisuals.entries()) {
      if (!liveNodeIds.has(id)) {
        scene.remove(mesh);
        nodeVisuals.delete(id);
      }
    }
    for (const node of sim.resourceNodes) {
      if (!nodeVisuals.has(node.id)) {
        const mesh = createResourceNodeMesh(node, textures);
        scene.add(mesh);
        nodeVisuals.set(node.id, mesh);
      }
    }

    const liveAnimalIds = new Set(sim.animals.map((a) => a.id));
    for (const [id, vis] of animalVisuals.entries()) {
      if (!liveAnimalIds.has(id)) {
        scene.remove(vis.root);
        animalVisuals.delete(id);
      }
    }
    for (const a of sim.animals) {
      if (!animalVisuals.has(a.id)) {
        const vis = createAnimalVisual(a, !isSoftwareGl);
        scene.add(vis.root);
        animalVisuals.set(a.id, vis);
      }
    }
  }

  // Built Player Structures, 3D Power Wires & Build Hologram Preview
  const structureVisuals = new Map<
    string,
    { group: THREE.Group; purified: boolean; triggered: boolean; powered: boolean; lit: boolean }
  >();
  const wireVisuals = new Map<string, { mesh: THREE.Mesh; powered: boolean }>();
  let dragWireMesh: THREE.Mesh | null = null;
  const buildPreview = createBuildPreviewMesh();
  scene.add(buildPreview);

  function syncWireVisuals(): void {
    const byId = new Map(sim.structures.map((s) => [s.id, s]));
    const aliveWires = new Set<string>();
    for (const w of sim.wires) {
      const a = byId.get(w.fromId);
      const b = byId.get(w.toId);
      if (!a || !b) continue;
      aliveWires.add(w.id);
      const powered = isStructureLit(sim, w.fromId) || isStructureLit(sim, w.toId);
      const existing = wireVisuals.get(w.id);
      if (!existing || existing.powered !== powered) {
        if (existing) {
          scene.remove(existing.mesh);
          existing.mesh.geometry.dispose();
          (existing.mesh.material as THREE.Material).dispose();
        }
        const mesh = createWireMesh(getStructureWireAnchor(a), getStructureWireAnchor(b), powered);
        scene.add(mesh);
        wireVisuals.set(w.id, { mesh, powered });
      }
    }
    for (const [id, entry] of wireVisuals.entries()) {
      if (!aliveWires.has(id)) {
        scene.remove(entry.mesh);
        entry.mesh.geometry.dispose();
        (entry.mesh.material as THREE.Material).dispose();
        wireVisuals.delete(id);
      }
    }
  }

  function syncStructuresVisuals(): void {
    const aliveIds = new Set<string>();
    for (const st of sim.structures) {
      aliveIds.add(st.id);
      const lit = st.kind === 'light' ? isStructureLit(sim, st.id) : false;
      const genPowered = st.powered !== false;
      const existing = structureVisuals.get(st.id);
      if (
        !existing ||
        existing.purified !== st.purified ||
        existing.triggered !== Boolean(st.triggered) ||
        existing.powered !== genPowered ||
        existing.lit !== lit
      ) {
        if (existing) {
          scene.remove(existing.group);
        }
        const mesh = createStructureMesh(st, textures, lit);
        scene.add(mesh);
        structureVisuals.set(st.id, {
          group: mesh,
          purified: st.purified,
          triggered: Boolean(st.triggered),
          powered: genPowered,
          lit,
        });
      }
    }
    for (const [id, entry] of structureVisuals.entries()) {
      if (!aliveIds.has(id)) {
        scene.remove(entry.group);
        structureVisuals.delete(id);
      }
    }
    syncWireVisuals();
  }

  // Heal Dart Projectile Pool
  const dartPool: THREE.Mesh[] = [];
  const dartGeo = new THREE.CapsuleGeometry(0.06, 0.35, 4, 6);
  dartGeo.rotateX(Math.PI / 2);
  const dartMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.5,
  });
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(dartGeo, dartMat);
    m.visible = false;
    scene.add(m);
    dartPool.push(m);
  }

  // Remote Multiplayer Teammate Meshes
  const remoteVisuals = new Map<string, THREE.Group>();
  function syncRemoteTeammatesVisuals(elapsed: number): void {
    const aliveIds = new Set<string>();
    for (const rp of sim.remotePlayers) {
      aliveIds.add(rp.id);
      let mesh = remoteVisuals.get(rp.id);
      if (!mesh) {
        mesh = createRemoteTeammateMesh(rp.name);
        scene.add(mesh);
        remoteVisuals.set(rp.id, mesh);
      }
      mesh.position.set(rp.x, rp.y, rp.z);
      mesh.rotation.y = rp.yaw;

      const body = mesh.getObjectByName('remote-body');
      if (body) {
        body.rotation.x = rp.downed || rp.passedOut ? -Math.PI * 0.45 : 0;
        body.position.y = rp.downed || rp.passedOut ? 0.25 : Math.abs(Math.sin(rp.walkDistance * 2.5)) * 0.05;
      }
      const orb = mesh.getObjectByName('remote-status-orb') as THREE.Mesh | undefined;
      if (orb) {
        const orbMat = orb.material as THREE.MeshBasicMaterial;
        orbMat.color.setHex(
          rp.heartStopped || rp.downed
            ? 0xef4444
            : rp.bloodPct < 55
              ? 0xf59e0b
              : 0x34d399,
        );
        orb.position.y = 2.22 + Math.sin(elapsed * 4) * 0.06;
      }
    }
    for (const [id, mesh] of remoteVisuals.entries()) {
      if (!aliveIds.has(id)) {
        scene.remove(mesh);
        remoteVisuals.delete(id);
      }
    }
  }

  const hazardPool: THREE.Mesh[] = [];
  const hazardRingGeo = new THREE.RingGeometry(0.4, 2.5, 24);
  hazardRingGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(
      hazardRingGeo,
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    m.visible = false;
    scene.add(m);
    hazardPool.push(m);
  }

  // Zero-GC Pooled Particles
  const particles: ParticleSlot[] = Array.from({ length: PARTICLE_COUNT }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 1,
    scale: 0.1,
    r: 1,
    g: 1,
    b: 1,
  }));
  let particleCursor = 0;
  const particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
  particleMesh.frustumCulled = false;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    _dummy.position.set(0, -500, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();
    particleMesh.setMatrixAt(i, _dummy.matrix);
    _pColor.setRGB(1, 0.6, 0.2);
    particleMesh.setColorAt(i, _pColor);
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  scene.add(particleMesh);

  // Zero-GC 3D Rain Streaks & Snowflakes Weather Field
  const WEATHER_COUNT = 180;
  const weatherGeo = new THREE.BoxGeometry(0.05, 0.35, 0.05);
  const weatherMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.65,
  });
  const weatherMesh = new THREE.InstancedMesh(weatherGeo, weatherMat, WEATHER_COUNT);
  weatherMesh.frustumCulled = false;
  const weatherDrops = Array.from({ length: WEATHER_COUNT }, (_, idx) => ({
    x: ((idx * 37) % 34) - 17,
    y: (idx * 0.43) % 14,
    z: ((idx * 53) % 34) - 17,
    speed: 10 + (idx % 7) * 1.4,
  }));
  scene.add(weatherMesh);

  function spawnParticleBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    r: number,
    g: number,
    b: number,
    speed: number,
    upward: number,
    life = 0.65,
    scale = 1,
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = particles[particleCursor];
      particleCursor = (particleCursor + 1) % PARTICLE_COUNT;
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.8);
      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.35;
      slot.y = y + (Math.random() - 0.5) * 0.25;
      slot.z = z + (Math.random() - 0.5) * 0.35;
      slot.vx = Math.cos(a) * sp;
      slot.vy = upward * (0.6 + Math.random() * 0.7);
      slot.vz = Math.sin(a) * sp;
      slot.life = life * (0.7 + Math.random() * 0.5);
      slot.maxLife = slot.life;
      slot.scale = scale;
      slot.r = r;
      slot.g = g;
      slot.b = b;
    }
  }

  let avatarRig: PoolBiddRig | null = null;
  let disposed = false;
  void loadPoolBiddAvatar(maxAniso, !isSoftwareGl).then((rig) => {
    if (disposed) return;
    avatarRig = rig;
    scene.add(rig.root);
  });

  let scansRequested = false;
  function ensureHighQualityScans(): void {
    if (scansRequested || disposed) return;
    scansRequested = true;
    void upgradeForestWithRealScans(
      forest,
      layout,
      maxAniso,
      !isSoftwareGl,
      () => quality,
      () => disposed,
    );
  }
  if (quality === 'high') {
    ensureHighQualityScans();
  }

  const audio = new HorrorAudioEngine();
  let firstPerson = false;
  let lastHudSync = 0;
  let lastPhase: GamePhase = sim.phase;
  let lastPages = sim.pagesCollected;
  let lastHp = sim.player.hp;
  let lastFlashlight = sim.player.flashlightOn;
  let lastPrompt: string | null = sim.activePrompt;
  let lastPassedOut = false;
  let lastQuality: QualityPreset = quality;
  let lastChestId: string | null = sim.activeChestId;
  let lastComputerId: string | null = sim.activeComputerId;
  let lastCreative = sim.creativeMode;
  let lastBpm = Math.round(sim.player.heartBpm);
  let lastBlood = Math.round(sim.player.bloodPct);
  let lastBuildMode = sim.player.buildMode;
  let lastFloorLevel = sim.player.buildFloorLevel;
  let lastWireMode = sim.player.wireMode;
  let lastWiringFromId: string | null = sim.wiringFromId;
  let lastWireCount = sim.wires.length;
  let lastStructCount = sim.structures.length;
  let lastRemoteCount = sim.remotePlayers.length;
  let lastToast: string | null = sim.statusToast;
  let anatomySnapVersion = -1;
  let cachedAnatomyTotal = sim.player.anatomy.totalParts;
  let cachedAnatomyDamaged = 0;
  let cachedAnatomyVital = 0;
  let cachedAnatomyMap: typeof sim.player.anatomy.parts = {};
  let cachedCorpseStage = sim.player.anatomy.corpse.stage;
  let cachedCorpseSec = Math.floor(sim.player.anatomy.corpse.timeSinceDeathSec);
  let lastAnatomyKeyCount = 0;
  let lastAnatomyLastIdx = sim.player.anatomy.lastDamagedPartIndex;
  let lastWeather: WeatherKind = sim.weather;

  function addColliderForStructure(st: (typeof sim.structures)[number]): void {
    if (
      st.kind === 'wall' ||
      st.kind === 'pillar' ||
      st.kind === 'chest' ||
      st.kind === 'fountain' ||
      st.kind === 'computer' ||
      st.kind === 'generator'
    ) {
      const colHeight =
        st.kind === 'pillar' ? FLOOR_HEIGHT : st.kind === 'wall' ? 2.75 : st.kind === 'generator' ? 1.45 : 1.6;
      sim.colliders.push({
        id: `col-${st.id}`,
        x: st.x,
        z: st.z,
        radius: st.radius,
        kind: 'structure',
        y: st.y,
        height: colHeight,
      });
    }
  }

  // WebSocket Co-op Multiplayer Client
  const mpClient = new MultiplayerClient(sim.localPlayerId, {
    onConnectionChange: (connected) => {
      sim.multiplayerConnected = connected;
      pushHud(true);
    },
    onWelcome: (roomCode, peers, structures) => {
      sim.roomCode = roomCode;
      sim.remotePlayers = peers;
      for (const st of structures) {
        if (!sim.structures.some((existing) => existing.id === st.id)) {
          sim.structures.push(st);
          addColliderForStructure(st);
        }
      }
      syncStructuresVisuals();
      pushHud(true);
    },
    onPeerState: (peer) => {
      if (peer.id === sim.localPlayerId) return;
      const idx = sim.remotePlayers.findIndex((p) => p.id === peer.id);
      if (idx >= 0) sim.remotePlayers[idx] = peer;
      else sim.remotePlayers.push(peer);
    },
    onPeerLeave: (playerId) => {
      sim.remotePlayers = sim.remotePlayers.filter((p) => p.id !== playerId);
      pushHud(true);
    },
    onStructure: (st) => {
      if (!sim.structures.some((existing) => existing.id === st.id)) {
        sim.structures.push(st);
        addColliderForStructure(st);
        syncStructuresVisuals();
        pushHud(true);
      }
    },
    onMedicalAction: (toolId, _fromId, fromName, partId) => {
      const evs = applyIncomingMedicalAction(sim, toolId, fromName, partId);
      handleSimEvents(evs);
      pushHud(true);
    },
  });

  if (autostart) {
    mpClient.connect(sim.roomCode, serializeLocalToRemoteState(sim));
  }

  const keysHeld = new Set<string>();
  const justPressedQueue = new Set<string>();
  let virtualMoveX = 0;
  let virtualMoveY = 0;
  let touchSprint = false;
  let menuOverlayOpen = false;
  let mouseDragging = false;
  let mouseDownMoved = 0;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let activeLookTouchId: number | null = null;
  let lastTouchX = 0;
  let lastTouchY = 0;

  const camRaycaster = new THREE.Raycaster();
  const currentCamPos = new THREE.Vector3(0, 2.8, 10.5);
  const currentCamLook = new THREE.Vector3(0, 1.4, 0);

  function syncBodyState(phase: GamePhase): void {
    document.body.dataset.state = phase;
    if (phase !== 'playing' && document.pointerLockElement === renderer.domElement) {
      document.exitPointerLock?.();
    }
  }

  function pushHud(force = false): void {
    const now = performance.now();
    const isPassedOut = sim.player.passedOutTimer > 0;
    const roundedBpm = Math.round(sim.player.heartBpm);
    const roundedBlood = Math.round(sim.player.bloodPct);
    const changed =
      sim.phase !== lastPhase ||
      sim.pagesCollected !== lastPages ||
      sim.player.hp !== lastHp ||
      sim.player.flashlightOn !== lastFlashlight ||
      sim.activePrompt !== lastPrompt ||
      isPassedOut !== lastPassedOut ||
      quality !== lastQuality ||
      sim.activeChestId !== lastChestId ||
      sim.activeComputerId !== lastComputerId ||
      sim.creativeMode !== lastCreative ||
      roundedBpm !== lastBpm ||
      roundedBlood !== lastBlood ||
      sim.player.buildMode !== lastBuildMode ||
      sim.player.buildFloorLevel !== lastFloorLevel ||
      sim.player.wireMode !== lastWireMode ||
      sim.wiringFromId !== lastWiringFromId ||
      sim.wires.length !== lastWireCount ||
      sim.structures.length !== lastStructCount ||
      sim.remotePlayers.length !== lastRemoteCount ||
      sim.statusToast !== lastToast ||
      sim.weather !== lastWeather;

    if (!force && !changed && now - lastHudSync < 90) return;

    lastHudSync = now;
    lastPhase = sim.phase;
    lastPages = sim.pagesCollected;
    lastHp = sim.player.hp;
    lastFlashlight = sim.player.flashlightOn;
    lastPrompt = sim.activePrompt;
    lastPassedOut = isPassedOut;
    lastQuality = quality;
    lastChestId = sim.activeChestId;
    lastComputerId = sim.activeComputerId;
    lastCreative = sim.creativeMode;
    lastBpm = roundedBpm;
    lastBlood = roundedBlood;
    lastBuildMode = sim.player.buildMode;
    lastFloorLevel = sim.player.buildFloorLevel;
    lastWireMode = sim.player.wireMode;
    lastWiringFromId = sim.wiringFromId;
    lastWireCount = sim.wires.length;
    lastStructCount = sim.structures.length;
    lastRemoteCount = sim.remotePlayers.length;
    lastToast = sim.statusToast;
    lastWeather = sim.weather;

    const guide = computeTargetGuidance(sim);
    const totalMaterialsFound = Object.values(sim.inventory).filter((c) => c > 0).length;
    const eqRec = sim.player.equippedWeaponId ? RECIPES_BY_ID.get(sim.player.equippedWeaponId) : null;
    const buildRec = sim.player.selectedBuildRecipeId
      ? RECIPES_BY_ID.get(sim.player.selectedBuildRecipeId)
      : null;

    let lightsCount = 0;
    let poweredLightsCount = 0;
    let generatorsCount = 0;
    for (const st of sim.structures) {
      if (st.kind === 'light') {
        lightsCount++;
        if (isStructureLit(sim, st.id)) poweredLightsCount++;
      } else if (st.kind === 'generator') {
        generatorsCount++;
      }
    }

    onHudUpdate({
      phase: sim.phase,
      outcome: sim.outcome,
      deathReason: sim.deathReason,
      hp: Math.round(sim.player.hp),
      maxHp: sim.player.maxHp,
      stamina: Math.round(sim.player.stamina),
      maxStamina: sim.player.maxStamina,
      hunger: Math.round(sim.player.hunger),
      thirst: Math.round(sim.player.thirst),
      sanity: Math.round(sim.player.sanity),
      energy: Math.round(sim.player.energy),
      passedOut: isPassedOut,
      passoutReason: sim.player.passoutReason,
      battery: Math.round(sim.player.battery),
      maxBattery: sim.player.maxBattery,
      darkAdaptation: currentAdaptationPct,
      flashlightOn: sim.player.flashlightOn,
      speedBoostActive: sim.player.speedBoostTimer > 0,
      pagesCollected: sim.pagesCollected,
      totalPages: sim.totalPages,
      gateUnlocked: sim.gateUnlocked,
      elapsedSeconds: Math.floor(sim.elapsedTime),
      timeOfDay: sim.timeOfDay,
      dayCount: sim.dayCount,
      timePhase: sim.timePhase,
      formattedClock: formatGameClock(sim.timeOfDay),
      weather: sim.weather,
      frostbite: Math.round(sim.player.frostbite),
      nearHeatSource: sim.player.nearHeatSource,
      lightningFlash: sim.lightningFlash,
      nearestThreatDist: Math.round(sim.nearestThreatDist),
      staticIntensity: sim.staticIntensity,
      activePrompt: sim.activePrompt,
      lastCollectedTitle: sim.lastCollectedTitle,
      statusToast: sim.statusToast,
      compassBearingRad: guide.bearingRad,
      targetLabel: guide.label,
      targetDistance: Math.round(guide.distance),
      damageTaken: sim.damageTaken,
      passoutCount: sim.passoutCount,
      bunniesKilled: sim.bunniesKilled,
      animalsAlive: sim.animals.filter((a) => a.alive).length,
      bestPages: sim.bestPages,
      bestTimeSeconds: sim.bestTimeSeconds,
      firstPerson,
      muted: audio.isMuted(),
      quality,
      creativeMode: sim.creativeMode,
      heartBpm: roundedBpm,
      heartStopped: sim.player.heartStopped,
      bloodPct: roundedBlood,
      downed: sim.player.downed,
      bodyParts: {
        head: { ...sim.player.bodyParts.head },
        torso: { ...sim.player.bodyParts.torso },
        leftArm: { ...sim.player.bodyParts.leftArm },
        rightArm: { ...sim.player.bodyParts.rightArm },
        leftLeg: { ...sim.player.bodyParts.leftLeg },
        rightLeg: { ...sim.player.bodyParts.rightLeg },
      },
      ...(() => {
        const keyCount = Object.keys(sim.player.anatomy.parts).length;
        const corpseSec = Math.floor(sim.player.anatomy.corpse.timeSinceDeathSec);
        const needsRefresh =
          force ||
          anatomySnapVersion < 0 ||
          keyCount !== lastAnatomyKeyCount ||
          sim.player.anatomy.lastDamagedPartIndex !== lastAnatomyLastIdx ||
          sim.player.anatomy.corpse.stage !== cachedCorpseStage ||
          corpseSec !== cachedCorpseSec;
        if (needsRefresh) {
          anatomySnapVersion++;
          lastAnatomyKeyCount = keyCount;
          lastAnatomyLastIdx = sim.player.anatomy.lastDamagedPartIndex;
          cachedCorpseStage = sim.player.anatomy.corpse.stage;
          cachedCorpseSec = corpseSec;
          const summary = getAnatomySummary(sim.player.anatomy);
          cachedAnatomyTotal = summary.totalParts;
          cachedAnatomyDamaged = summary.damagedCount;
          cachedAnatomyVital = summary.vitalDamagedCount;
          cachedAnatomyMap = { ...sim.player.anatomy.parts };
        }
        return {
          anatomyTotalParts: cachedAnatomyTotal,
          anatomyDamagedCount: cachedAnatomyDamaged,
          anatomyVitalDamagedCount: cachedAnatomyVital,
          anatomyDamagedMap: cachedAnatomyMap,
          anatomyCorpseState: { ...sim.player.anatomy.corpse },
          anatomyLastDamagedPartIndex: sim.player.anatomy.lastDamagedPartIndex,
        };
      })(),
      inventory: { ...sim.inventory },
      craftedCounts: { ...sim.craftedCounts },
      totalMaterialsFound,
      totalMaterialsCatalog: MATERIALS_CATALOG.length,
      totalCraftablesCatalog: RECIPES_CATALOG.length,
      equippedWeaponId: sim.player.equippedWeaponId,
      equippedWeaponName: eqRec?.name ?? null,
      buildMode: sim.player.buildMode,
      selectedBuildRecipeId: sim.player.selectedBuildRecipeId,
      selectedBuildName: buildRec?.name ?? null,
      buildFloorLevel: sim.player.buildFloorLevel,
      targetBuildStory: getTargetBuildStory(sim),
      buildPreviewValid: sim.buildPreviewValid,
      buildPreviewNearRiver: sim.buildPreviewNearRiver,
      wireMode: sim.player.wireMode,
      wiringFromId: sim.wiringFromId,
      wireCount: getOwnedWireCount(sim),
      lightsCount,
      poweredLightsCount,
      generatorsCount,
      structures: sim.structures.map((s) => ({ ...s, chestItems: { ...s.chestItems } })),
      wires: sim.wires.map((w) => ({ ...w })),
      activeChestId: sim.activeChestId,
      activeComputerId: sim.activeComputerId,
      remotePlayers: sim.remotePlayers.map((rp) => ({ ...rp })),
      roomCode: sim.roomCode,
      multiplayerConnected: sim.multiplayerConnected,
      localPlayerName: sim.localPlayerName,
      distanceFromCamp: Math.round(Math.hypot(sim.player.x, sim.player.z)),
      activeChunksCount: sim.activeChunkKeys.length,
    });
  }

  function applyQualitySetting(nextQuality: QualityPreset): void {
    quality = nextQuality;
    try {
      window.localStorage.setItem('dead_timber_quality', nextQuality);
    } catch {
      // Ignore storage errors
    }
    renderer.setPixelRatio(
      nextQuality === 'low'
        ? isSoftwareGl ? 0.85 : 1
        : isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.shadowMap.enabled = nextQuality === 'high' && !isSoftwareGl;
    if (nextQuality === 'high') {
      ensureHighQualityScans();
    }
    applyForestQualityPreset(forest, nextQuality);
    renderer.render(scene, camera);
    pushHud(true);
  }

  function resetSimulationToPlaying(): void {
    runId = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    bestPages = Math.max(bestPages, sim.bestPages);
    if (sim.bestTimeSeconds !== null) {
      bestTime = bestTime === null ? sim.bestTimeSeconds : Math.min(bestTime, sim.bestTimeSeconds);
    }
    const wasCreative = sim.creativeMode;
    const savedRoom = sim.roomCode;
    const savedName = sim.localPlayerName;
    const fresh = createInitialSimulationState(bestPages, bestTime, layout.colliders);
    Object.assign(sim, fresh);
    sim.roomCode = savedRoom;
    sim.localPlayerName = savedName;
    sim.phase = 'playing';
    if (wasCreative) {
      toggleSimCreativeMode(sim, true);
    }
    darkState.adaptation = 0;
    darkState.darkDuration = 0;
    currentAdaptationPct = 0;
    scotopicUniforms.uScotopicAdapt.value = 0;
    keysHeld.clear();
    justPressedQueue.clear();
    virtualMoveX = 0;
    virtualMoveY = 0;
    touchSprint = false;
    syncInfiniteChunkVisuals();
    syncStructuresVisuals();
    syncEnemiesVisuals();
    const sp = sim.player;
    currentCamPos.set(
      sp.x + Math.sin(sp.yaw) * 4.6 + Math.cos(sp.yaw) * 0.65,
      sp.y + 2.25,
      sp.z + Math.cos(sp.yaw) * 4.6 - Math.sin(sp.yaw) * 0.65,
    );
    currentCamLook.set(
      sp.x - Math.sin(sp.yaw) * 4.5,
      sp.y + 1.55,
      sp.z - Math.cos(sp.yaw) * 4.5,
    );
    syncBodyState('playing');
    audio.unlock();
    mpClient.connect(sim.roomCode, serializeLocalToRemoteState(sim));
    renderer.domElement.focus();
    pushHud(true);
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (menuOverlayOpen) return;
    const targetTag = (e.target as HTMLElement | null)?.tagName;
    if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (sim.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        resetSimulationToPlaying();
      }
      return;
    }

    if (!e.repeat) {
      justPressedQueue.add(code);
      if (code === 'Escape' || code === 'KeyP') {
        if (sim.activeComputerId) {
          sim.activeComputerId = null;
          pushHud(true);
          return;
        }
        if (sim.activeChestId) {
          sim.activeChestId = null;
          pushHud(true);
          return;
        }
        if (sim.wiringFromId || sim.player.wireMode) {
          cancelWire(sim);
          pushHud(true);
          return;
        }
        if (sim.phase === 'playing') {
          sim.phase = 'paused';
          keysHeld.clear();
          syncBodyState('paused');
          audio.updateAmbience(0, true);
          pushHud(true);
        } else if (sim.phase === 'paused') {
          sim.phase = 'playing';
          keysHeld.clear();
          syncBodyState('playing');
          pushHud(true);
        }
      } else if (code === 'KeyM') {
        audio.setMuted(!audio.isMuted());
        pushHud(true);
      } else if (code === 'KeyV' && sim.phase === 'playing') {
        firstPerson = !firstPerson;
        pushHud(true);
      } else if (code === 'KeyB' && sim.phase === 'playing') {
        sim.player.buildMode = !sim.player.buildMode;
        if (sim.player.buildMode) sim.player.wireMode = false;
        if (sim.player.buildMode && sim.player.selectedBuildRecipeId) {
          const pose = getBuildPreviewPose(sim);
          sim.buildPreviewValid = pose.valid;
          sim.buildPreviewNearRiver = pose.nearRiver;
        } else {
          sim.buildPreviewValid = false;
          sim.buildPreviewNearRiver = false;
        }
        pushHud(true);
      } else if (code === 'KeyZ' && sim.phase === 'playing') {
        stepBuildFloorLevel(sim, -1);
        pushHud(true);
      } else if (code === 'KeyX' && sim.phase === 'playing') {
        stepBuildFloorLevel(sim, 1);
        pushHud(true);
      } else if (code === 'KeyG' && sim.phase === 'playing') {
        toggleWireMode(sim);
        pushHud(true);
      } else if (code === 'KeyR' && (sim.phase === 'playing' || sim.phase === 'paused')) {
        resetSimulationToPlaying();
      }
    }

    keysHeld.add(code);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keysHeld.delete(e.code);
  };

  const onBlur = () => {
    keysHeld.clear();
    virtualMoveX = 0;
    virtualMoveY = 0;
    touchSprint = false;
    mouseDragging = false;
    activeLookTouchId = null;
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      keysHeld.clear();
      virtualMoveX = 0;
      virtualMoveY = 0;
      touchSprint = false;
      mouseDragging = false;
      activeLookTouchId = null;
    }
  };

  const onMouseDown = (e: MouseEvent) => {
    if (sim.phase !== 'playing' || sim.activeComputerId || sim.activeChestId) return;
    audio.unlock();
    if (e.button === 2) {
      justPressedQueue.add('KeyF');
      return;
    }
    mouseDragging = true;
    mouseDownMoved = 0;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (!isSoftwareGl && document.pointerLockElement !== renderer.domElement) {
      try {
        const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // Fallback smoothly to mouse-drag look
      }
    }
  };

  const onMouseUp = (e: MouseEvent) => {
    if (mouseDragging && e.button === 0 && mouseDownMoved < 6 && sim.phase === 'playing') {
      if (sim.player.buildMode) {
        justPressedQueue.add('BuildConfirm');
      } else {
        justPressedQueue.add('KeyH');
      }
    }
    mouseDragging = false;
  };

  const onMouseMove = (e: MouseEvent) => {
    if (sim.phase !== 'playing' || sim.activeComputerId || sim.activeChestId) return;
    const locked = document.pointerLockElement === renderer.domElement;
    if (locked || mouseDragging) {
      const dx = locked ? e.movementX : e.movementX || e.clientX - lastMouseX;
      const dy = locked ? e.movementY : e.movementY || e.clientY - lastMouseY;
      mouseDownMoved += Math.hypot(dx, dy);
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      sim.player.yaw -= dx * 0.0028;
      sim.player.pitch = THREE.MathUtils.clamp(
        sim.player.pitch - dy * 0.0022,
        -0.65,
        0.55,
      );
    }
  };

  const onTouchStart = (e: TouchEvent) => {
    if (sim.phase !== 'playing') return;
    audio.unlock();
    if (activeLookTouchId === null && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      activeLookTouchId = t.identifier;
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
    }
  };

  const onTouchMove = (e: TouchEvent) => {
    if (sim.phase !== 'playing' || activeLookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === activeLookTouchId) {
        e.preventDefault();
        const dx = t.clientX - lastTouchX;
        const dy = t.clientY - lastTouchY;
        lastTouchX = t.clientX;
        lastTouchY = t.clientY;
        sim.player.yaw -= dx * 0.0052;
        sim.player.pitch = THREE.MathUtils.clamp(
          sim.player.pitch - dy * 0.0038,
          -0.65,
          0.55,
        );
        break;
      }
    }
  };

  const onTouchEndOrCancel = (e: TouchEvent) => {
    if (activeLookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeLookTouchId) {
        activeLookTouchId = null;
        break;
      }
    }
  };

  const onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibilityChange);
  renderer.domElement.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('mousemove', onMouseMove);
  renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
  renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: false });
  renderer.domElement.addEventListener('touchend', onTouchEndOrCancel, { passive: true });
  renderer.domElement.addEventListener('touchcancel', onTouchEndOrCancel, { passive: true });
  renderer.domElement.addEventListener('contextmenu', onContextMenu);

  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const w = Math.max(1, entry.contentRect.width);
      const h = Math.max(1, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
  });
  resizeObserver.observe(mountEl);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let frameId = 0;
  let lastTime = performance.now();
  let visualElapsed = 0;
  let emberAccumulator = 0;
  let heartbeatAccumulator = 0;
  let mpSyncAccumulator = 0;

  function handleSimEvents(simEvents: ReturnType<typeof stepSimulation>): void {
    for (const ev of simEvents) {
      if (ev.type === 'footstep') {
        const surf = sim.weather === 'snow' ? 'snow' : sim.weather === 'rain' || sim.weather === 'thunderstorm' ? 'water' : 'dirt';
        audio.playFootstep(sim.player.isSprinting, surf);
        spawnParticleBurst(ev.x ?? 0, (ev.y ?? 0) + 0.08, ev.z ?? 0, 3, 0.35, 0.3, 0.22, 1.4, 0.9, 0.35, 0.7);
      } else if (ev.type === 'thunder_strike') {
        audio.playThunder();
      } else if (ev.type === 'red_moon_rise') {
        audio.playRedMoonWarning();
      } else if (ev.type === 'jump') {
        audio.playJump();
        spawnParticleBurst(ev.x ?? 0, (ev.y ?? 0) + 0.1, ev.z ?? 0, 5, 0.65, 0.7, 0.6, 2.0, 1.2, 0.4, 0.8);
      } else if (ev.type === 'land') {
        audio.playLand();
        spawnParticleBurst(ev.x ?? 0, (ev.y ?? 0) + 0.08, ev.z ?? 0, 6, 0.45, 0.4, 0.3, 2.5, 0.8, 0.42, 0.85);
      } else if (ev.type === 'flashlight_toggle') {
        audio.playFlashlightClick();
      } else if (ev.type === 'page_collect') {
        audio.playPageCollect();
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 18, 0.95, 0.35, 0.35, 3.8, 2.6, 0.8, 1.15);
      } else if (ev.type === 'pickup_battery') {
        audio.playPickup('battery');
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 0.6, ev.z ?? 0, 10, 0.25, 0.75, 0.98, 2.8, 2.2, 0.6, 0.95);
      } else if (ev.type === 'pickup_cola') {
        audio.playPickup('cola');
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 0.6, ev.z ?? 0, 12, 0.95, 0.25, 0.25, 3.0, 2.5, 0.65, 1.0);
      } else if (ev.type === 'pickup_ration') {
        audio.playPickup('ration');
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 0.6, ev.z ?? 0, 11, 0.95, 0.72, 0.22, 2.7, 2.1, 0.6, 0.95);
      } else if (ev.type === 'pickup_water' || ev.type === 'water_purified') {
        audio.playPickup('water');
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 0.8, ev.z ?? 0, 12, 0.22, 0.78, 0.98, 2.8, 2.3, 0.65, 1.0);
      } else if (ev.type === 'gather_material' || ev.type === 'craft_item' || ev.type === 'purifier_attached') {
        audio.playCraft();
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 0.7, ev.z ?? 0, 10, 0.98, 0.82, 0.32, 2.5, 2.2, 0.55, 0.95);
      } else if (ev.type === 'place_structure') {
        audio.playBuild();
        syncStructuresVisuals();
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 0.5, ev.z ?? 0, 14, 0.6, 0.85, 0.55, 3.2, 2.4, 0.6, 1.0);
      } else if (ev.type === 'wire_connected') {
        audio.playCraft();
        syncStructuresVisuals();
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 1.0, ev.z ?? 0, 12, 0.98, 0.85, 0.25, 2.8, 2.0, 0.55, 0.9);
      } else if (ev.type === 'generator_toggle') {
        audio.playFlashlightClick();
        syncStructuresVisuals();
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 0.8, ev.z ?? 0, 8, 0.4, 0.95, 0.55, 2.2, 1.6, 0.45, 0.8);
      } else if (ev.type === 'hunter_swing') {
        audio.playSwing();
      } else if (ev.type === 'animal_hit' || ev.type === 'animal_kill') {
        audio.playHurt();
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 0.4, ev.z ?? 0, 14, 0.95, 0.2, 0.2, 3.2, 2.2, 0.55, 0.9);
      } else if (ev.type === 'water_poison' || ev.type === 'heart_attack' || ev.type === 'blood_loss_death') {
        audio.playHurt();
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 0.8, ev.z ?? 0, 14, 0.85, 0.15, 0.15, 3.2, 2.0, 0.65, 1.05);
      } else if (ev.type === 'medical_use') {
        if (ev.label === 'defibrillator') audio.playDefibrillator();
        else audio.playMedicalUse();
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 1.0, ev.z ?? 0, 14, 0.25, 0.95, 0.65, 2.6, 2.2, 0.65, 1.0);
      } else if (ev.type === 'heal_dart_fire') {
        audio.playDartFire();
      } else if (ev.type === 'enemy_telegraph') {
        audio.playTelegraph();
      } else if (ev.type === 'enemy_freeze') {
        audio.playFreeze();
      } else if (ev.type === 'player_hurt') {
        audio.playHurt();
        spawnParticleBurst(ev.x ?? 0, ev.y ?? 1.0, ev.z ?? 0, 20, 0.95, 0.15, 0.15, 4.5, 2.8, 0.55, 1.1);
      } else if (ev.type === 'player_passout') {
        audio.playPassout();
        spawnParticleBurst(ev.x ?? 0, (ev.y ?? 0) + 0.5, ev.z ?? 0, 14, 0.52, 0.58, 0.68, 2.2, 1.2, 0.7, 0.95);
      } else if (ev.type === 'victory') {
        audio.playVictory();
      }
    }
  }

  function afterDraw(cb: () => void): void {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      frameId = window.setTimeout(cb, 150);
      return;
    }
    gl.flush();
    let polls = 0;
    const poll = () => {
      if (disposed) return;
      polls++;
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED && polls < 12) {
        frameId = window.setTimeout(poll, 10);
      } else {
        gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 220);
      }
    };
    frameId = window.setTimeout(poll, 10);
  }

  function tick(): void {
    if (disposed) return;
    const now = performance.now();
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    visualElapsed += dt;

    const modalOpen = Boolean(sim.activeChestId || sim.activeComputerId);
    const input: InputState = modalOpen
      ? {
          forward: false,
          backward: false,
          left: false,
          right: false,
          moveX: 0,
          moveY: 0,
          sprint: false,
          jumpJustPressed: false,
          jumpHeld: false,
          flashlightJustPressed: false,
          interactJustPressed: false,
          attackJustPressed: false,
          buildConfirmJustPressed: false,
          turnLeft: false,
          turnRight: false,
        }
      : {
          forward: keysHeld.has('KeyW') || keysHeld.has('ArrowUp'),
          backward: keysHeld.has('KeyS') || keysHeld.has('ArrowDown'),
          left: keysHeld.has('KeyA'),
          right: keysHeld.has('KeyD'),
          moveX: virtualMoveX,
          moveY: virtualMoveY,
          sprint: keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight') || touchSprint,
          jumpJustPressed: justPressedQueue.has('Space'),
          jumpHeld: keysHeld.has('Space') || justPressedQueue.has('Space'),
          flashlightJustPressed: justPressedQueue.has('KeyF'),
          interactJustPressed: justPressedQueue.has('KeyE'),
          attackJustPressed: justPressedQueue.has('KeyH'),
          buildConfirmJustPressed: justPressedQueue.has('BuildConfirm'),
          turnLeft: keysHeld.has('ArrowLeft') || keysHeld.has('KeyQ'),
          turnRight: keysHeld.has('ArrowRight'),
        };
    justPressedQueue.clear();

    const prevPhase = sim.phase;
    const simEvents = stepSimulation(sim, input, dt);
    if (sim.phase !== prevPhase) {
      syncBodyState(sim.phase);
    }

    handleSimEvents(simEvents);
    syncInfiniteChunkVisuals();
    syncEnemiesVisuals();

    // Multiplayer State Broadcast (12Hz)
    if (sim.phase === 'playing' && sim.multiplayerConnected) {
      mpSyncAccumulator += dt;
      if (mpSyncAccumulator >= 0.085) {
        mpSyncAccumulator = 0;
        mpClient.sendPlayerState(serializeLocalToRemoteState(sim));
      }
    }

    // Elevated Heart BPM Pulse Audio Feedback
    if (sim.phase === 'playing' && sim.player.heartBpm >= 132 && !sim.player.heartStopped && !sim.creativeMode) {
      const interval = Math.max(0.28, 60 / sim.player.heartBpm);
      heartbeatAccumulator += dt;
      if (heartbeatAccumulator >= interval) {
        heartbeatAccumulator = 0;
        audio.playHeartbeatPulse(sim.player.heartBpm);
      }
    }

    // Day/Dusk/Night/Dawn Atmosphere + Realistic Scotopic Night Vision
    const atmo = computeDayNightAtmosphere(sim.timeOfDay);
    let nearTorch = false;
    for (const st of sim.structures) {
      if (st.kind === 'torch' || st.kind === 'campfire') {
        if (Math.hypot(st.x - sim.player.x, st.z - sim.player.z) < 6 && Math.abs(st.y - sim.player.y) < 4) {
          nearTorch = true;
          break;
        }
      } else if (st.kind === 'light' && isStructureLit(sim, st.id)) {
        if (Math.hypot(st.x - sim.player.x, st.z - sim.player.z) < 7.5 && Math.abs(st.y - sim.player.y) < 4) {
          nearTorch = true;
          break;
        }
      }
    }
    const darkParams = stepDarkAdaptation(
      darkState,
      {
        flashlightOn: sim.player.flashlightOn,
        battery: sim.player.battery,
        playerX: sim.player.x,
        playerZ: sim.player.z,
        gateUnlocked: sim.gateUnlocked,
        ambientSunLevel: atmo.sunStrength,
        nearCampfireOrTorch: nearTorch,
      },
      dt,
    );
    currentAdaptationPct = Math.round(darkParams.adaptation * 100);
    scotopicUniforms.uScotopicAdapt.value = darkParams.desaturation;
    renderer.toneMappingExposure = darkParams.exposure;

    const skyC = scene.background as THREE.Color;
    skyC.setHex(atmo.skyHex);
    if (sim.weather === 'red_moon') {
      skyC.lerp(new THREE.Color(0x5c0612), 0.72);
    } else if (sim.weather === 'snow') {
      skyC.lerp(new THREE.Color(0x93c5fd), 0.22);
    } else if (sim.weather === 'summer') {
      skyC.lerp(new THREE.Color(0xf59e0b), 0.16);
    }
    if (sim.lightningFlash > 0.01) {
      skyC.lerp(new THREE.Color(0xe2e8f0), sim.lightningFlash * 0.85);
    }

    if (scene.fog && 'density' in scene.fog) {
      const fog = scene.fog as THREE.FogExp2;
      fog.color.copy(skyC);
      if (sim.weather === 'red_moon') {
        fog.color.lerp(new THREE.Color(0x45050d), 0.55);
      }
      const weatherFog =
        sim.weather === 'red_moon'
          ? 0.005
          : sim.weather === 'snow' || sim.weather === 'thunderstorm'
            ? 0.006
            : sim.weather === 'summer'
              ? -0.004
              : 0.002;
      fog.density = Math.max(0.011, Math.min(atmo.fogBaseDensity, darkParams.fogDensity) + weatherFog);
    }
    hemiLight.color.setHex(sim.weather === 'red_moon' ? 0x991b1b : atmo.hemiSkyHex);
    hemiLight.groundColor.setHex(sim.weather === 'red_moon' ? 0x1a0408 : atmo.hemiGroundHex);
    hemiLight.intensity = Math.max(atmo.hemiBaseIntensity, darkParams.hemiIntensity) + sim.lightningFlash * 2.4;

    moonLight.color.setHex(
      sim.weather === 'red_moon'
        ? 0xff3b3b
        : sim.weather === 'summer'
          ? 0xffd27d
          : atmo.sunColorHex,
    );
    moonLight.intensity =
      (sim.weather === 'red_moon' ? 1.45 : atmo.sunIntensity + (sim.weather === 'summer' ? 0.45 : 0)) +
      sim.lightningFlash * 3.2;
    moonLight.position.set(
      sim.player.x + Math.cos(atmo.sunAngleRad) * 34,
      Math.max(18, Math.sin(atmo.sunAngleRad) * 42 + 24),
      sim.player.z - 26,
    );
    const moonMat = moonDisc.material as THREE.MeshBasicMaterial;
    if (sim.weather === 'red_moon') {
      moonMat.color.setHex(0xef4444);
      moonDisc.scale.setScalar(1.42);
      moonDisc.visible = true;
    } else {
      moonMat.color.setHex(0xdbeafe);
      moonDisc.scale.setScalar(1);
      moonDisc.visible = atmo.sunStrength < 0.35;
    }

    // 3D Rain / Thunderstorm / Snow Particle Field
    const isRain = sim.weather === 'rain' || sim.weather === 'thunderstorm';
    const isSnow = sim.weather === 'snow';
    weatherMesh.visible = isRain || isSnow;
    if (weatherMesh.visible) {
      weatherMat.color.setHex(isSnow ? 0xf8fafc : 0x93c5fd);
      weatherMat.opacity = isSnow ? 0.85 : 0.52;
      for (let i = 0; i < WEATHER_COUNT; i++) {
        const drop = weatherDrops[i];
        const fallSpeed = isSnow ? drop.speed * 0.24 : drop.speed * (sim.weather === 'thunderstorm' ? 1.5 : 1.15);
        drop.y -= fallSpeed * dt;
        if (drop.y < 0) drop.y = 14;
        const driftX = isSnow ? Math.sin(visualElapsed * 1.6 + i) * 0.6 : -0.8;
        _dummy.position.set(sim.player.x + drop.x + driftX, sim.player.y + drop.y, sim.player.z + drop.z);
        _dummy.rotation.set(0, 0, isSnow ? visualElapsed + i : 0.14);
        _dummy.scale.set(isSnow ? 2.1 : 0.7, isSnow ? 0.35 : 1.85, isSnow ? 2.1 : 0.7);
        _dummy.updateMatrix();
        weatherMesh.setMatrixAt(i, _dummy.matrix);
      }
      weatherMesh.instanceMatrix.needsUpdate = true;
    }

    forest.riverWaterMat.emissiveIntensity = 0.35 + Math.sin(visualElapsed * 2.2) * 0.1;
    audio.updateAmbience(sim.staticIntensity, sim.phase !== 'playing', sim.weather, sim.timePhase === 'night');

    const flicker = 4.6 + Math.sin(visualElapsed * 11.3) * 0.7 + Math.cos(visualElapsed * 17.7) * 0.4;
    forest.campfireLight.intensity = flicker;
    for (let li = 0; li < forest.lanternLights.length; li++) {
      forest.lanternLights[li].intensity = 2.0 + Math.sin(visualElapsed * 8.4 + li * 1.9) * 0.28;
    }
    forest.campfireFlames.forEach((f, idx) => {
      const s = 0.85 + Math.sin(visualElapsed * (9 + idx * 3)) * 0.22;
      f.scale.set(1, s, 1);
      f.rotation.y = visualElapsed * (1.8 + idx);
    });
    emberAccumulator += dt;
    if (emberAccumulator > 0.14) {
      emberAccumulator = 0;
      spawnParticleBurst(0, groundHeightAt(0, 0) + 0.55, 0, 1, 1.0, 0.52, 0.12, 0.45, 1.9, 1.35, 0.75);
    }

    const beaconPulse = Math.sin(visualElapsed * 3.2) > 0.25 ? 3.2 : 0.2;
    forest.radioBeaconMat.emissiveIntensity = beaconPulse;

    if (sim.gateUnlocked) {
      forest.gateBeamMat.color.setHex(0x10b981);
      forest.gateBeamMat.emissive.setHex(0x34d399);
      forest.gateBeamMat.emissiveIntensity = 1.4 + Math.sin(visualElapsed * 4) * 0.3;
      forest.gateBeamMat.opacity = 0.65;
      forest.gateBeaconLight.color.setHex(0x34d399);
      forest.gateBeaconLight.intensity = 4.2;
    } else {
      forest.gateBeamMat.color.setHex(0x7f1d1d);
      forest.gateBeamMat.emissive.setHex(0x991b1b);
      forest.gateBeamMat.emissiveIntensity = 0.5;
      forest.gateBeamMat.opacity = 0.35;
      forest.gateBeaconLight.color.setHex(0xef4444);
      forest.gateBeaconLight.intensity = 1.5;
    }

    for (const page of sim.pages) {
      const pg = forest.pageMeshes.get(page.id);
      if (!pg) continue;
      pg.visible = !page.collected;
      if (!page.collected) {
        const sheet = pg.getObjectByName('page-sheet');
        if (sheet) {
          sheet.rotation.y = Math.sin(visualElapsed * 2.2 + page.index) * 0.18;
        }
      }
    }
    for (const pk of sim.pickups) {
      const m = forest.pickupMeshes.get(pk.id);
      if (!m) continue;
      m.visible = !pk.collected;
      if (!pk.collected) {
        const holder = m.getObjectByName('pickup-spin');
        if (holder) {
          holder.rotation.y = visualElapsed * 1.9;
          holder.position.y = 0.65 + Math.sin(visualElapsed * 3.1) * 0.1;
        }
      }
    }

    for (const node of sim.resourceNodes) {
      const m = nodeVisuals.get(node.id);
      if (!m) continue;
      m.visible = node.remaining > 0;
      if (node.remaining > 0) {
        const scale = 0.65 + (node.remaining / node.maxRemaining) * 0.35;
        m.scale.setScalar(scale);
      }
    }

    syncStructuresVisuals();
    syncRemoteTeammatesVisuals(visualElapsed);

    // Animate running generator fans & enforce <= 5 active Three.js PointLights for electric lights
    const litLightsDist: Array<{ distSq: number; pt: THREE.PointLight }> = [];
    for (const st of sim.structures) {
      const entry = structureVisuals.get(st.id);
      if (!entry) continue;
      if (st.kind === 'generator' && st.powered !== false) {
        const fan = entry.group.getObjectByName('gen-fan');
        if (fan) fan.rotation.x += dt * 14;
      } else if (st.kind === 'light') {
        const pt = entry.group.getObjectByName('electric-point-light') as THREE.PointLight | undefined;
        if (pt) {
          if (entry.lit) {
            const dx = st.x - sim.player.x;
            const dy = st.y - sim.player.y;
            const dz = st.z - sim.player.z;
            litLightsDist.push({ distSq: dx * dx + dy * dy + dz * dz, pt });
          } else {
            pt.visible = false;
          }
        }
      }
    }
    litLightsDist.sort((a, b) => a.distSq - b.distSq);
    for (let i = 0; i < litLightsDist.length; i++) {
      litLightsDist[i].pt.visible = i < 5;
    }

    // Live dragging 3D copper wire preview while wiring between generator and light
    if (dragWireMesh) {
      scene.remove(dragWireMesh);
      dragWireMesh.geometry.dispose();
      (dragWireMesh.material as THREE.Material).dispose();
      dragWireMesh = null;
    }
    if (sim.wiringFromId && sim.phase === 'playing') {
      const srcStruct = sim.structures.find((s) => s.id === sim.wiringFromId);
      if (srcStruct) {
        dragWireMesh = createWireMesh(
          getStructureWireAnchor(srcStruct),
          new THREE.Vector3(sim.player.x, sim.player.y + 1.15, sim.player.z),
          isStructureLit(sim, srcStruct.id),
        );
        scene.add(dragWireMesh);
      }
    }

    for (let i = 0; i < dartPool.length; i++) {
      const dm = dartPool[i];
      const dart = sim.darts[i];
      if (!dart) {
        dm.visible = false;
        continue;
      }
      dm.visible = true;
      dm.position.set(dart.x, dart.y, dart.z);
      dm.lookAt(dart.x + dart.vx, dart.y + dart.vy, dart.z + dart.vz);
    }

    const p = sim.player;
    if (p.buildMode && p.selectedBuildRecipeId) {
      const rec = RECIPES_BY_ID.get(p.selectedBuildRecipeId);
      const pose = getBuildPreviewPose(sim);
      updateBuildPreviewMesh(
        buildPreview,
        rec?.placeableKind,
        pose.x,
        pose.y,
        pose.z,
        pose.yaw,
        pose.valid,
        pose.nearRiver,
      );
    } else {
      buildPreview.visible = false;
    }

    const pGround = getWalkableSurfaceY(sim, p.x, p.z, p.y);
    playerContactShadow.position.set(p.x, pGround + 0.025, p.z);
    const heightAboveGround = Math.max(0, p.y - pGround);
    playerContactShadow.scale.setScalar(Math.max(0.45, 1 - heightAboveGround * 0.2));

    if (avatarRig) {
      avatarRig.root.position.set(p.x, p.y, p.z);
      const is1P = firstPerson && sim.phase === 'playing';
      avatarRig.root.rotation.y = is1P ? p.yaw : p.facingYaw;
      avatarRig.headPivot.visible = !is1P;
      avatarRig.torsoGroup.visible = !is1P;
      avatarRig.leftArmPivot.visible = !is1P;
      avatarRig.leftLegPivot.visible = !is1P;
      avatarRig.rightLegPivot.visible = !is1P;

      animatePoolBiddRig(
        avatarRig,
        {
          elapsed: visualElapsed,
          walkDistance: p.walkDistance,
          vy: p.vy,
          isMoving: p.isMoving,
          isSprinting: p.isSprinting,
          grounded: p.grounded,
          flashlightOn: p.flashlightOn,
          battery: p.battery,
          aimPitch: p.pitch,
          squashX: p.squashX,
          squashY: p.squashY,
          energy: p.energy,
          sanity: p.sanity,
          passedOut: p.passedOutTimer > 0 || p.downed,
          leftLegTorn: p.bodyParts.leftLeg.torn,
          leftLegProsthetic: p.bodyParts.leftLeg.prosthetic,
          rightLegTorn: p.bodyParts.rightLeg.torn,
          rightLegProsthetic: p.bodyParts.rightLeg.prosthetic,
        },
        dt,
      );
    }

    for (const a of sim.animals) {
      const vis = animalVisuals.get(a.id);
      if (vis) updateAnimalVisual(vis, a, visualElapsed);
    }

    const isNight = sim.timePhase === 'night';
    for (const e of sim.enemies) {
      const vis = enemyVisuals.get(e.id);
      if (vis) updateEnemyVisual(vis, e, visualElapsed, isNight);
    }

    for (let i = 0; i < hazardPool.length; i++) {
      const mesh = hazardPool[i];
      const ring = sim.hazardRings[i];
      if (!ring) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(ring.x, groundHeightAt(ring.x, ring.z) + 0.04, ring.z);
      const progress = 1 - ring.timer / ring.duration;
      mesh.scale.setScalar(0.35 + progress * 0.65);
      (mesh.material as THREE.MeshBasicMaterial).opacity = 0.35 + progress * 0.55;
    }

    let anyParticleActive = false;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const slot = particles[i];
      if (!slot.active) continue;
      anyParticleActive = true;
      slot.life -= dt;
      if (slot.life <= 0) {
        slot.active = false;
        _dummy.position.set(0, -500, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      slot.x += slot.vx * dt;
      slot.y += slot.vy * dt;
      slot.z += slot.vz * dt;
      slot.vy -= 3.2 * dt;
      const frac = slot.life / slot.maxLife;
      _dummy.position.set(slot.x, slot.y, slot.z);
      _dummy.rotation.set(slot.life * 3, slot.life * 2, 0);
      _dummy.scale.setScalar(slot.scale * frac);
      _dummy.updateMatrix();
      particleMesh.setMatrixAt(i, _dummy.matrix);
      _pColor.setRGB(slot.r, slot.g, slot.b);
      particleMesh.setColorAt(i, _pColor);
    }
    if (anyParticleActive) {
      particleMesh.instanceMatrix.needsUpdate = true;
      if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
    }

    const camDamp = 1 - Math.exp(-10 * dt);
    if (sim.phase === 'title') {
      const panAngle = Math.sin(visualElapsed * 0.25) * 0.16;
      _camPos.set(
        p.x + 2.4 + Math.sin(panAngle) * 0.9,
        p.y + 2.35,
        p.z + 5.2 + Math.cos(panAngle) * 0.4,
      );
      _camTarget.set(p.x - 1.4, p.y + 1.35, p.z - 2.2);
      currentCamPos.lerp(_camPos, camDamp);
      currentCamLook.lerp(_camTarget, camDamp);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
    } else if (firstPerson) {
      const eyeHeight = p.passedOutTimer > 0 || p.downed ? 0.42 : 1.68;
      _camPos.set(p.x, p.y + eyeHeight, p.z);
      const lookDist = 10;
      _camTarget.set(
        p.x - Math.sin(p.yaw) * Math.cos(p.pitch) * lookDist,
        p.y + eyeHeight + Math.sin(p.pitch) * lookDist,
        p.z - Math.cos(p.yaw) * Math.cos(p.pitch) * lookDist,
      );
      camera.position.copy(_camPos);
      camera.lookAt(_camTarget);
      if (p.passedOutTimer > 0 || p.downed) {
        camera.rotation.z += 0.34;
      }
    } else {
      const camDist = 4.6;
      const shoulderOffset = 0.65;
      const cosP = Math.cos(p.pitch * 0.7);
      const sinP = Math.sin(p.pitch * 0.7);

      const desiredX =
        p.x + Math.sin(p.yaw) * camDist * cosP + Math.cos(p.yaw) * shoulderOffset;
      const desiredY = p.y + 2.25 - sinP * 2.2;
      const desiredZ =
        p.z + Math.cos(p.yaw) * camDist * cosP - Math.sin(p.yaw) * shoulderOffset;

      _rayOrigin.set(p.x, p.y + 1.55, p.z);
      _camPos.set(desiredX, Math.max(groundHeightAt(desiredX, desiredZ) + 0.55, desiredY), desiredZ);
      _rayDir.copy(_camPos).sub(_rayOrigin);
      const maxLen = _rayDir.length();
      if (maxLen > 0.05) {
        _rayDir.divideScalar(maxLen);
        camRaycaster.set(_rayOrigin, _rayDir);
        camRaycaster.far = maxLen;
        const hits = camRaycaster.intersectObjects(forest.raycastBlockers, true);
        if (hits.length > 0 && hits[0].distance < maxLen - 0.25) {
          _camPos.copy(_rayOrigin).addScaledVector(_rayDir, Math.max(0.9, hits[0].distance - 0.3));
        }
      }

      _camTarget.set(
        p.x - Math.sin(p.yaw) * 4.5,
        p.y + 1.55 + sinP * 2.5,
        p.z - Math.cos(p.yaw) * 4.5,
      );

      currentCamPos.lerp(_camPos, camDamp);
      currentCamLook.lerp(_camTarget, camDamp);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
    }

    if (sim.trauma > 0.01) {
      const shake = sim.trauma * sim.trauma * 0.22;
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
      camera.rotation.z += (Math.random() - 0.5) * shake * 0.16;
    }

    if (!(isSoftwareGl && (modalOpen || menuOverlayOpen || sim.phase === 'paused'))) {
      renderer.render(scene, camera);
    }
    pushHud(false);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  pushHud(true);
  frameId = requestAnimationFrame(tick);

  return {
    start: () => {
      resetSimulationToPlaying();
    },
    pause: () => {
      if (sim.phase === 'playing') {
        sim.phase = 'paused';
        keysHeld.clear();
        syncBodyState('paused');
        audio.updateAmbience(0, true);
        pushHud(true);
      }
    },
    resume: () => {
      if (sim.phase === 'paused') {
        sim.phase = 'playing';
        keysHeld.clear();
        syncBodyState('playing');
        renderer.domElement.focus();
        pushHud(true);
      }
    },
    restart: () => {
      resetSimulationToPlaying();
    },
    returnToTitle: () => {
      runId = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const savedCreative = sim.creativeMode;
      const savedRoom = sim.roomCode;
      const savedName = sim.localPlayerName;
      const fresh = createInitialSimulationState(bestPages, bestTime, layout.colliders);
      Object.assign(sim, fresh);
      sim.roomCode = savedRoom;
      sim.localPlayerName = savedName;
      if (savedCreative) toggleSimCreativeMode(sim, true);
      sim.phase = 'title';
      keysHeld.clear();
      justPressedQueue.clear();
      syncInfiniteChunkVisuals();
      syncStructuresVisuals();
      syncEnemiesVisuals();
      syncBodyState('title');
      audio.updateAmbience(0, true);
      pushHud(true);
    },
    toggleMute: () => {
      audio.unlock();
      audio.setMuted(!audio.isMuted());
      pushHud(true);
    },
    toggleFirstPerson: () => {
      firstPerson = !firstPerson;
      pushHud(true);
    },
    triggerInteract: () => {
      justPressedQueue.add('KeyE');
    },
    triggerHunt: () => {
      audio.unlock();
      if (sim.player.buildMode) {
        justPressedQueue.add('BuildConfirm');
      } else {
        justPressedQueue.add('KeyH');
      }
    },
    setVirtualMove: (x: number, y: number) => {
      virtualMoveX = Math.max(-1, Math.min(1, x));
      virtualMoveY = Math.max(-1, Math.min(1, y));
    },
    triggerJump: () => {
      audio.unlock();
      justPressedQueue.add('Space');
    },
    toggleFlashlight: () => {
      audio.unlock();
      justPressedQueue.add('KeyF');
    },
    setTouchSprint: (active: boolean) => {
      touchSprint = active;
    },
    setQuality: (preset: QualityPreset) => {
      applyQualitySetting(preset);
    },
    toggleQuality: () => {
      applyQualitySetting(quality === 'high' ? 'low' : 'high');
    },
    toggleCreativeMode: () => {
      audio.unlock();
      toggleSimCreativeMode(sim);
      pushHud(true);
    },
    craftRecipe: (recipeId: string) => {
      audio.unlock();
      const res = craftItem(sim, recipeId);
      handleSimEvents(res.events);
      pushHud(true);
    },
    useOrEquipItem: (recipeId: string) => {
      audio.unlock();
      useOrEquipCraftedItem(sim, recipeId);
      if (sim.player.buildMode && sim.player.selectedBuildRecipeId) {
        const pose = getBuildPreviewPose(sim);
        sim.buildPreviewValid = pose.valid;
        sim.buildPreviewNearRiver = pose.nearRiver;
      } else {
        sim.buildPreviewValid = false;
        sim.buildPreviewNearRiver = false;
      }
      pushHud(true);
    },
    useMedicalTool: (toolId: MedicalToolId, partId?: BodyPartId, targetRemoteId = 'self') => {
      audio.unlock();
      const res = simUseMedicalTool(sim, toolId, partId, targetRemoteId);
      handleSimEvents(res.events);
      if (res.forwardedAction && sim.multiplayerConnected) {
        mpClient.sendMedicalAction(
          res.forwardedAction.toolId,
          res.forwardedAction.targetId,
          sim.localPlayerName,
          res.forwardedAction.partId,
        );
      }
      pushHud(true);
      return { ok: res.ok, message: res.message };
    },
    damageAnatomyPart: (partIndex: number, amount = 35) => {
      damageSpecificAnatomyPart(sim.player.anatomy, partIndex, amount, 'Manual Trauma Test');
      pushHud(true);
    },
    repairAnatomyPart: (partIndex: number, amount = 100) => {
      repairSpecificAnatomyPart(sim.player.anatomy, partIndex, amount);
      pushHud(true);
    },
    scrubCorpsePreview: (targetSeconds: number) => {
      const ambientTempC =
        sim.weather === 'snow' ? 4 : sim.weather === 'summer' ? 26 : sim.weather === 'rain' || sim.weather === 'thunderstorm' ? 9 : 12;
      scrubCorpseTime(
        sim.player.anatomy,
        targetSeconds,
        ambientTempC,
        sim.deathReason ?? 'Corpse Time-Lapse Preview',
      );
      pushHud(true);
    },
    resetCorpsePreview: () => {
      if (sim.phase !== 'gameover') {
        sim.player.anatomy.corpse = createInitialCorpseState();
        // Clear post-mortem entries when exiting corpse preview while alive
        for (const [k, v] of Object.entries(sim.player.anatomy.parts)) {
          if (
            v.status === 'rigor' ||
            v.status === 'livor' ||
            v.status === 'autolyzed' ||
            v.status === 'necrotic' ||
            v.status === 'skeletonized' ||
            v.status === 'departed'
          ) {
            delete sim.player.anatomy.parts[Number(k)];
          }
        }
        pushHud(true);
      }
    },
    toggleBuildMode: (recipeId?: string) => {
      if (recipeId) {
        sim.player.selectedBuildRecipeId = recipeId;
        sim.player.buildMode = true;
      } else {
        sim.player.buildMode = !sim.player.buildMode;
      }
      if (sim.player.buildMode) {
        sim.player.wireMode = false;
      }
      if (!sim.player.buildMode) {
        sim.activePrompt = null;
        sim.buildPreviewValid = false;
        sim.buildPreviewNearRiver = false;
        buildPreview.visible = false;
      } else if (sim.player.selectedBuildRecipeId) {
        const pose = getBuildPreviewPose(sim);
        sim.buildPreviewValid = pose.valid;
        sim.buildPreviewNearRiver = pose.nearRiver;
      }
      if (isSoftwareGl) renderer.render(scene, camera);
      pushHud(true);
    },
    stepBuildFloor: (delta: number) => {
      audio.unlock();
      stepBuildFloorLevel(sim, delta);
      if (sim.player.buildMode && sim.player.selectedBuildRecipeId) {
        const pose = getBuildPreviewPose(sim);
        sim.buildPreviewValid = pose.valid;
        sim.buildPreviewNearRiver = pose.nearRiver;
      }
      if (isSoftwareGl) renderer.render(scene, camera);
      pushHud(true);
    },
    toggleWireMode: () => {
      audio.unlock();
      toggleWireMode(sim);
      if (isSoftwareGl) renderer.render(scene, camera);
      pushHud(true);
    },
    cancelWire: () => {
      cancelWire(sim);
      if (isSoftwareGl) renderer.render(scene, camera);
      pushHud(true);
    },
    confirmBuild: () => {
      audio.unlock();
      const res = placeStructure(sim);
      handleSimEvents(res.events);
      if (res.ok && res.structure && sim.multiplayerConnected) {
        mpClient.sendStructure(res.structure);
      }
      syncStructuresVisuals();
      if (!sim.player.buildMode) {
        sim.activePrompt = null;
        buildPreview.visible = false;
      }
      if (isSoftwareGl) renderer.render(scene, camera);
      pushHud(true);
    },
    closeChest: () => {
      sim.activeChestId = null;
      pushHud(true);
    },
    closeComputer: () => {
      sim.activeComputerId = null;
      pushHud(true);
    },
    setMenuOverlayOpen: (open: boolean) => {
      menuOverlayOpen = open;
      if (open) {
        keysHeld.clear();
        justPressedQueue.clear();
      }
    },
    transferChest: (chestId: string, itemKey: string, dir: 'deposit' | 'withdraw', amount = 1) => {
      transferChestItem(sim, chestId, itemKey, dir, amount);
      pushHud(true);
    },
    joinRoom: (roomCode: string, playerName?: string) => {
      const cleanedCode = roomCode.trim().toUpperCase() || 'FOREST-1';
      sim.roomCode = cleanedCode;
      if (playerName && playerName.trim()) {
        sim.localPlayerName = playerName.trim().slice(0, 18);
      }
      mpClient.connect(cleanedCode, serializeLocalToRemoteState(sim));
      setToast(sim, `🌐 JOINING CO-OP ROOM: ${cleanedCode}`);
      pushHud(true);
    },
    getRunId: () => runId,
    getSaveSlots: () => loadSaveSlots(),
    saveToNewSlot: (name: string) => {
      const res = saveNewSlot(sim, name, runId);
      setToast(sim, `💾 SAVED: ${res.slot.name.toUpperCase()}`);
      pushHud(true);
      return res.slots;
    },
    replaceSaveSlotById: (slotId: string) => {
      const res = replaceSaveSlot(slotId, sim, runId);
      if (res.slot) {
        setToast(sim, `💾 REPLACED SAVE: ${res.slot.name.toUpperCase()}`);
      }
      pushHud(true);
      return res.slots;
    },
    loadSaveSlotById: (slotId: string) => {
      const slots = loadSaveSlots();
      const target = slots.find((s) => s.id === slotId);
      if (!target) return false;
      const restored = restoreSimulationFromSave(target.payload, bestPages, bestTime);
      Object.assign(sim, restored);
      runId = target.runId;
      darkState.adaptation = 0;
      darkState.darkDuration = 0;
      currentAdaptationPct = 0;
      scotopicUniforms.uScotopicAdapt.value = 0;
      keysHeld.clear();
      justPressedQueue.clear();
      virtualMoveX = 0;
      virtualMoveY = 0;
      touchSprint = false;
      syncInfiniteChunkVisuals();
      syncStructuresVisuals();
      syncEnemiesVisuals();
      const sp = sim.player;
      currentCamPos.set(
        sp.x + Math.sin(sp.yaw) * 4.6 + Math.cos(sp.yaw) * 0.65,
        sp.y + 2.25,
        sp.z + Math.cos(sp.yaw) * 4.6 - Math.sin(sp.yaw) * 0.65,
      );
      currentCamLook.set(
        sp.x - Math.sin(sp.yaw) * 4.5,
        sp.y + 1.55,
        sp.z - Math.cos(sp.yaw) * 4.5,
      );
      syncBodyState('playing');
      audio.unlock();
      mpClient.connect(sim.roomCode, serializeLocalToRemoteState(sim));
      renderer.domElement.focus();
      pushHud(true);
      return true;
    },
    deleteSaveSlotById: (slotId: string) => {
      const next = deleteSaveSlot(slotId);
      setToast(sim, '🗑️ SAVE SLOT DELETED');
      pushHud(true);
      return next;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      mpClient.dispose();
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('touchstart', onTouchStart);
      renderer.domElement.removeEventListener('touchmove', onTouchMove);
      renderer.domElement.removeEventListener('touchend', onTouchEndOrCancel);
      renderer.domElement.removeEventListener('touchcancel', onTouchEndOrCancel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      if (dragWireMesh) {
        scene.remove(dragWireMesh);
        dragWireMesh.geometry.dispose();
        (dragWireMesh.material as THREE.Material).dispose();
      }
      for (const entry of wireVisuals.values()) {
        scene.remove(entry.mesh);
        entry.mesh.geometry.dispose();
        (entry.mesh.material as THREE.Material).dispose();
      }
      wireVisuals.clear();
      audio.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    },
  };
}
