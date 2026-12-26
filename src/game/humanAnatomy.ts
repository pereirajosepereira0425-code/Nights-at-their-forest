import { ALL_ANATOMY_PART_NAMES } from './humanAnatomyData';
import {
  SUPPLEMENTAL_ANATOMY_PARTS,
  type SupplementalAnatomyEntry,
} from './humanAnatomySupplemental';
import type { BodyPartId, MedicalToolId } from './types';

export type AnatomySystemId =
  | 'skull_bone'
  | 'axial_bone'
  | 'appendicular_bone'
  | 'suture_joint'
  | 'ligament'
  | 'muscle'
  | 'brain_cns'
  | 'organ'
  | 'vascular'
  | 'nerve'
  | 'blood_fluid'
  | 'tissue_cell'
  | 'cellular_genetic'
  | 'biochem_pathway'
  | 'receptor'
  | 'nutrient_element'
  | 'microbiome'
  | 'mind_soul';

export type AnatomyPartStatus =
  | 'intact'
  | 'stressed'
  | 'bruised'
  | 'fractured'
  | 'bleeding'
  | 'torn'
  | 'failing'
  | 'necrotic'
  | 'rigor'
  | 'livor'
  | 'autolyzed'
  | 'skeletonized'
  | 'departed';

export type CorpseStage =
  | 'alive'
  | 'fresh'
  | 'algor_livor'
  | 'rigor_mortis'
  | 'autolysis'
  | 'putrefaction'
  | 'skeletonized';

export interface AnatomySystemInfo {
  id: AnatomySystemId;
  label: string;
  emoji: string;
  color: string;
}

export const ANATOMY_SYSTEMS: readonly AnatomySystemInfo[] = [
  { id: 'skull_bone', label: 'Skull & Face Bones', emoji: '💀', color: '#e2e8f0' },
  { id: 'axial_bone', label: 'Spine, Ribs & Sternum', emoji: '🦴', color: '#cbd5e1' },
  { id: 'appendicular_bone', label: 'Limb & Girdle Bones', emoji: '🦿', color: '#94a3b8' },
  { id: 'suture_joint', label: 'Sutures & Joints', emoji: '🔗', color: '#a5b4fc' },
  { id: 'ligament', label: 'Ligaments & Connective', emoji: '🪢', color: '#c4b5fd' },
  { id: 'muscle', label: 'Muscles & Myocardium', emoji: '💪', color: '#f87171' },
  { id: 'brain_cns', label: 'Brain, Brodmann & CNS', emoji: '🧠', color: '#f472b6' },
  { id: 'organ', label: 'Organs & Sensory', emoji: '🫀', color: '#fb7185' },
  { id: 'vascular', label: 'Arteries & Veins', emoji: '🩸', color: '#ef4444' },
  { id: 'nerve', label: 'Cranial & Spinal Nerves', emoji: '⚡', color: '#facc15' },
  { id: 'blood_fluid', label: 'Blood, Lymph & Fluids', emoji: '🧪', color: '#dc2626' },
  { id: 'tissue_cell', label: 'Tissues & Specialized Cells', emoji: '🔬', color: '#38bdf8' },
  { id: 'cellular_genetic', label: 'Organelles & Genetics', emoji: '🧬', color: '#22d3ee' },
  { id: 'biochem_pathway', label: 'Enzymes, Hormones & Pathways', emoji: '⚗️', color: '#34d399' },
  { id: 'receptor', label: 'Receptors & Channels', emoji: '📡', color: '#818cf8' },
  { id: 'nutrient_element', label: 'Vitamins, Water & Elements', emoji: '💧', color: '#60a5fa' },
  { id: 'microbiome', label: 'Microbiome & Symbionts', emoji: '🦠', color: '#a3e635' },
  { id: 'mind_soul', label: 'Mind, Psyche & Soul', emoji: '✨', color: '#c084fc' },
] as const;

export const ANATOMY_SYSTEMS_BY_ID: Record<AnatomySystemId, AnatomySystemInfo> = ANATOMY_SYSTEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AnatomySystemId, AnatomySystemInfo>,
);

export interface AnatomyPartMeta {
  index: number;
  name: string;
  system: AnatomySystemId;
  systemLabel: string;
  systemEmoji: string;
  region: BodyPartId;
  vital: boolean;
  functionText: string;
  damageEffect: string;
  corpseStateEffect: string;
  treatment: string;
}

export interface AnatomyPartDamage {
  hp: number; // 0..100
  status: AnatomyPartStatus;
  cause?: string;
}

export interface CorpseState {
  isCorpse: boolean;
  causeOfDeath: string | null;
  timeSinceDeathSec: number;
  ambientTempC: number;
  stage: CorpseStage;
  coreTempC: number; // Starts at 37.0 °C (Algor Mortis)
  rigorMortisPct: number; // Peaks around 12h, fades by 36-48h
  livorMortisPct: number; // Blood pooling stabilizes 6-12h
  autolysisPct: number; // Self-digestion of cells/organs
  putrefactionPct: number; // Microbiome/bacterial breakdown
  skeletonizationPct: number; // Soft tissue loss exposing bone
  soulDeparturePct: number; // Mind/Soul/Atma/Vitality separation
}

export interface PlayerAnatomyState {
  totalParts: number;
  /** Sparse map: only non-intact/damaged/post-mortem part indices are stored. */
  parts: Record<number, AnatomyPartDamage>;
  lastDamagedPartIndex: number | null;
  corpse: CorpseState;
}

export interface AnatomyModifiers {
  legSpeedMult: number;
  armDamageMult: number;
  staminaRegenMult: number;
  bleedRateMult: number;
  sanityDrainMult: number;
  bpmBonus: number;
}

export interface AnatomySummary {
  totalParts: number;
  damagedCount: number;
  vitalDamagedCount: number;
  postMortemCount: number;
  byRegion: Record<BodyPartId, number>;
  bySystem: Record<AnatomySystemId, number>;
}

export interface CorpseStageMeta {
  id: CorpseStage;
  label: string;
  emoji: string;
  window: string;
  description: string;
}

export const CORPSE_STAGES: readonly CorpseStageMeta[] = [
  {
    id: 'fresh',
    label: 'Fresh / Clinical Death',
    emoji: '🖤',
    window: '0–1h',
    description: 'Heart stops, ATP depletes, Soul & Consciousness detach, pallor sets in.',
  },
  {
    id: 'algor_livor',
    label: 'Algor & Livor Mortis',
    emoji: '🧊',
    window: '1–6h',
    description: 'Core cools toward ambient temp; gravity pools stagnant blood in lower tissues.',
  },
  {
    id: 'rigor_mortis',
    label: 'Rigor Mortis',
    emoji: '🪨',
    window: '6–36h',
    description: 'Loss of ATP locks actin–myosin cross-bridges, stiffening jaw, neck, torso, and limbs.',
  },
  {
    id: 'autolysis',
    label: 'Autolysis',
    emoji: '🧪',
    window: '36–72h',
    description: 'Lysosomal enzymes break down cell membranes, brain tissue, liver, and pancreas.',
  },
  {
    id: 'putrefaction',
    label: 'Putrefaction',
    emoji: '🦠',
    window: '3–30d',
    description: 'Gut microbiota proliferate without immunity, liquefying organs and soft tissues.',
  },
  {
    id: 'skeletonized',
    label: 'Skeletonized Remains',
    emoji: '☠️',
    window: '30d+',
    description: 'Soft tissue, DNA, and fluids vanish; only cortical bone, teeth, and mineralized cartilage endure.',
  },
] as const;

const POST_MORTEM_STATUSES = new Set<AnatomyPartStatus>([
  'rigor',
  'livor',
  'autolyzed',
  'necrotic',
  'skeletonized',
  'departed',
]);

export function isPostMortemStatus(status: AnatomyPartStatus): boolean {
  return POST_MORTEM_STATUSES.has(status);
}

function classifySystem(index: number, lower: string): AnatomySystemId {
  if (index >= 1827) return 'mind_soul';
  if (index >= 1817) return 'microbiome';
  if (index >= 1773) return 'nutrient_element';
  if (index >= 1735) return 'receptor';
  if (index >= 1543) return 'biochem_pathway';
  if (index >= 1425) return 'cellular_genetic';
  if (index >= 1338) return 'tissue_cell';
  if (index >= 1253) return 'blood_fluid';
  if (index >= 1174) return 'nerve';
  if (index >= 1055) return 'vascular';
  if (index >= 700) return 'organ';
  if (index >= 562) return 'brain_cns';
  if (index >= 300) return 'muscle';
  if (index >= 185) return 'ligament';
  if (index >= 134) return 'suture_joint';
  if (index >= 60) {
    if (lower.includes('sutural')) return 'skull_bone';
    return 'appendicular_bone';
  }
  if (index >= 18) return 'axial_bone';
  return 'skull_bone';
}

function classifyRegion(index: number, system: AnatomySystemId, lower: string): BodyPartId {
  // Deterministic alternating left/right side for paired limb items so both arms/legs accumulate internal telemetry
  const side: 'left' | 'right' = index % 2 === 0 ? 'left' : 'right';

  if (system === 'skull_bone' || system === 'brain_cns' || system === 'mind_soul') {
    return 'head';
  }

  if (
    lower.includes('coronal') ||
    lower.includes('sagittal') ||
    lower.includes('lambdoid') ||
    lower.includes('squamous suture') ||
    lower.includes('metopic') ||
    lower.includes('temporomandibular') ||
    lower.includes('atlanto-') ||
    lower.includes('nuchal') ||
    lower.includes('alar') ||
    lower.includes('atlas') ||
    lower.includes('axis') ||
    lower.includes('occipito') ||
    lower.includes('frontalis') ||
    lower.includes('orbicularis') ||
    lower.includes('masseter') ||
    lower.includes('temporalis') ||
    lower.includes('pterygoid') ||
    lower.includes('buccinator') ||
    lower.includes('zygomatic') ||
    lower.includes('nasal') ||
    lower.includes('tongue') ||
    lower.includes('taste') ||
    lower.includes('tooth') ||
    lower.includes('incisor') ||
    lower.includes('canine') ||
    lower.includes('molar') ||
    lower.includes('premolar') ||
    lower.includes('enamel') ||
    lower.includes('dentin') ||
    lower.includes('gingiva') ||
    lower.includes('parotid') ||
    lower.includes('submandibular') ||
    lower.includes('sublingual') ||
    lower.includes('eye') ||
    lower.includes('retina') ||
    lower.includes('cornea') ||
    lower.includes('iris') ||
    lower.includes('lens') ||
    lower.includes('pupil') ||
    lower.includes('optic') ||
    lower.includes('ear') ||
    lower.includes('cochlea') ||
    lower.includes('tympan') ||
    lower.includes('vestibul') ||
    lower.includes('semicircular') ||
    lower.includes('pinna') ||
    lower.includes('nose') ||
    lower.includes('olfactory') ||
    lower.includes('pituitary') ||
    lower.includes('pineal') ||
    lower.includes('hypothalam') ||
    lower.includes('cranial') ||
    lower.includes('cn i') ||
    lower.includes('cn ii') ||
    lower.includes('cn iii') ||
    lower.includes('cn iv') ||
    lower.includes('cn v') ||
    lower.includes('cn vi') ||
    lower.includes('cn vii') ||
    lower.includes('cn viii') ||
    lower.includes('cn ix') ||
    lower.includes('cn x') ||
    lower.includes('cn xi') ||
    lower.includes('cn xii') ||
    lower.includes('trigeminal') ||
    lower.includes('facial nerve') ||
    lower.includes('oculomotor') ||
    lower.includes('trochlear') ||
    lower.includes('abducens') ||
    lower.includes('hypoglossal') ||
    lower.includes('glossopharyngeal') ||
    lower.includes('carotid') ||
    lower.includes('jugular') ||
    lower.includes('cerebral') ||
    lower.includes('mening') ||
    lower.includes('dura') ||
    lower.includes('pia') ||
    lower.includes('arachnoid') ||
    lower.includes('csf') ||
    lower.includes('cerebrospinal') ||
    lower.includes('dopamine') ||
    lower.includes('serotonin') ||
    lower.includes('gaba') ||
    lower.includes('glutamate') ||
    lower.includes('acetylcholine') ||
    lower.includes('endorphin') ||
    lower.includes('melatonin') ||
    lower.includes('oxytocin') ||
    lower.includes('consciousness') ||
    lower.includes('memory') ||
    lower.includes('scalp') ||
    lower.includes('lip') ||
    lower.includes('palate') ||
    lower.includes('uvula')
  ) {
    return 'head';
  }

  // Lower limb check
  if (
    lower.includes('femur') ||
    lower.includes('femoral') ||
    lower.includes('patella') ||
    lower.includes('tibia') ||
    lower.includes('fibula') ||
    lower.includes('calcane') ||
    lower.includes('talus') ||
    lower.includes('talo') ||
    lower.includes('navicular') ||
    lower.includes('cuneiform') ||
    lower.includes('cuboid') ||
    lower.includes('metatarsal') ||
    lower.includes('tarsal') ||
    lower.includes('of foot') ||
    lower.includes('hip joint') ||
    lower.includes('knee') ||
    lower.includes('cruciate') ||
    lower.includes('menisc') ||
    lower.includes('ankle') ||
    lower.includes('achilles') ||
    lower.includes('plantar') ||
    lower.includes('quadriceps') ||
    lower.includes('rectus femoris') ||
    lower.includes('vastus') ||
    lower.includes('hamstring') ||
    lower.includes('biceps femoris') ||
    lower.includes('semitendinosus') ||
    lower.includes('semimembranosus') ||
    lower.includes('gastrocnemius') ||
    lower.includes('soleus') ||
    lower.includes('sartorius') ||
    lower.includes('gracilis') ||
    lower.includes('adductor') ||
    lower.includes('poplite') ||
    lower.includes('sciatic') ||
    lower.includes('saphenous') ||
    lower.includes('peroneal') ||
    lower.includes('fibular') ||
    lower.includes('glute') ||
    lower.includes('piriformis') ||
    lower.includes('iliotibial') ||
    lower.includes('fabella') ||
    lower.includes('sesamoid') ||
    lower.includes('hallucis') ||
    lower.includes('dorsalis pedis') ||
    lower.includes('acetabul')
  ) {
    return side === 'left' ? 'leftLeg' : 'rightLeg';
  }

  // Upper limb check
  if (
    lower.includes('clavicle') ||
    lower.includes('scapula') ||
    lower.includes('acromi') ||
    lower.includes('coracoid') ||
    lower.includes('gleno') ||
    lower.includes('humer') ||
    lower.includes('radius') ||
    lower.includes('radial') ||
    lower.includes('ulna') ||
    lower.includes('olecranon') ||
    lower.includes('scaphoid') ||
    lower.includes('lunate') ||
    lower.includes('triquetrum') ||
    lower.includes('pisiform') ||
    lower.includes('trapezium') ||
    lower.includes('trapezoid') ||
    lower.includes('capitate') ||
    lower.includes('hamate') ||
    lower.includes('carpal') ||
    lower.includes('metacarpal') ||
    lower.includes('of hand') ||
    lower.includes('wrist') ||
    lower.includes('elbow') ||
    lower.includes('shoulder') ||
    lower.includes('biceps brachii') ||
    lower.includes('triceps') ||
    lower.includes('brachial') ||
    lower.includes('deltoid') ||
    lower.includes('rotator cuff') ||
    lower.includes('supraspinatus') ||
    lower.includes('infraspinatus') ||
    lower.includes('teres ') ||
    lower.includes('subscapularis') ||
    lower.includes('pronator') ||
    lower.includes('supinator') ||
    lower.includes('palmar') ||
    lower.includes('thenar') ||
    lower.includes('hypothenar') ||
    lower.includes('lumbrical') ||
    lower.includes('carpi ') ||
    lower.includes('pollicis') ||
    lower.includes('median nerve') ||
    lower.includes('ulnar nerve') ||
    lower.includes('axillary') ||
    lower.includes('cephalic') ||
    lower.includes('basilic') ||
    lower.includes('subclavian')
  ) {
    return side === 'left' ? 'leftArm' : 'rightArm';
  }

  return 'torso';
}

function classifyVital(system: AnatomySystemId, lower: string): boolean {
  if (
    lower === 'heart' ||
    lower === 'brain' ||
    lower === 'lungs' ||
    lower === 'liver' ||
    lower === 'kidneys' ||
    lower === 'blood' ||
    lower === 'atp' ||
    lower === 'water' ||
    lower === 'oxygen' ||
    lower === 'glucose' ||
    lower === 'dna' ||
    lower === 'soul' ||
    lower === 'spirit' ||
    lower === 'atma' ||
    lower === 'consciousness' ||
    lower === 'life force' ||
    lower === 'vitality' ||
    lower === 'mind' ||
    lower === 'self-awareness' ||
    lower === 'myocardium' ||
    lower === 'ascending aorta' ||
    lower === 'aortic arch' ||
    lower === 'descending aorta' ||
    lower === 'pulmonary trunk' ||
    lower === 'superior vena cava' ||
    lower === 'inferior vena cava' ||
    lower === 'trachea' ||
    lower === 'diaphragm' ||
    lower === 'spinal cord' ||
    lower === 'brainstem' ||
    lower === 'medulla' ||
    lower === 'pons' ||
    lower === 'cerebrum' ||
    lower === 'cerebellum' ||
    lower === 'sa node' ||
    lower === 'av node' ||
    lower === 'hemoglobin' ||
    lower === 'erythrocytes' ||
    lower === 'red blood cells' ||
    lower === 'vagus nerve (cn x)' ||
    lower === 'phrenic' ||
    lower === 'mitochondria' ||
    lower === 'cell membrane' ||
    lower === 'nucleus'
  ) {
    return true;
  }
  if (system === 'brain_cns' && (lower.includes('medulla') || lower.includes('pons') || lower.includes('thalamus') || lower.includes('cortex') || lower.includes('amygdala'))) {
    return true;
  }
  if (system === 'vascular' && (lower.includes('aorta') || lower.includes('coronary') || lower.includes('carotid') || lower.includes('vena cava') || lower.includes('pulmonary'))) {
    return true;
  }
  if (system === 'axial_bone' && (lower.includes('atlas') || lower.includes('axis') || lower.includes('sternum'))) {
    return true;
  }
  if (system === 'blood_fluid' && (lower.includes('plasma') || lower.includes('platelet') || lower.includes('lymphocyte'))) {
    return true;
  }
  return false;
}

function buildPartMeta(index: number, name: string): AnatomyPartMeta {
  const lower = name.toLowerCase();
  const system = classifySystem(index, lower);
  const sysInfo = ANATOMY_SYSTEMS_BY_ID[system];
  const region = classifyRegion(index, system, lower);
  const vital = classifyVital(system, lower);

  let functionText = '';
  let damageEffect = '';
  let corpseStateEffect = '';
  let treatment = 'Medkit / Rest & Nutrition';

  switch (system) {
    case 'skull_bone':
      functionText = `Forms part of the rigid cranial/facial vault (${name}), shielding the brain, airways, and sensory organs from blunt trauma.`;
      damageEffect = `Concussive force causes micro-fractures, intracranial bleeding risk, disorientation, and sanity spikes.`;
      corpseStateEffect = `Resists soft-tissue decay and survives into full Skeletonized Remains (30d+), preserving cranial shape.`;
      treatment = `Bandage (stop scalp bleed) + Medkit (stabilize head trauma)`;
      break;
    case 'axial_bone':
      functionText = `Load-bearing axial skeletal segment (${name}) protecting the spinal cord, heart, and lungs while anchoring posture.`;
      damageEffect = `Cracks or compression elevate heart BPM, limit breathing stamina regen, and endanger central nerve conduits.`;
      corpseStateEffect = `Endures autolysis and putrefaction; remains intact in Skeletonized stage as the core skeletal frame.`;
      treatment = `Medkit + Rest near campfire (stabilizes torso)`;
      break;
    case 'appendicular_bone':
      functionText = `Structural lever bone (${name}) transmitting muscular force for locomotion, climbing, melee swings, and tool handling.`;
      damageEffect = `Fractures sharply cut limb speed or swing damage and trigger severe pain/bleeding if the limb is torn.`;
      corpseStateEffect = `Retains mineral density long after muscle decay; exposed as dry bone during Skeletonization.`;
      treatment = region === 'leftLeg' || region === 'rightLeg'
        ? `Splint (fracture), Stitch Kit (co-op reattach), or Prosthetic Leg (≥50% blood)`
        : `Splint (fracture) + Bandage / Stitch Kit (co-op reattach)`;
      break;
    case 'suture_joint':
      functionText = `Articulation/suture (${name}) allowing controlled movement or interlocking bone plates while absorbing mechanical shock.`;
      damageEffect = `Sprain or dislocation lowers agility, spikes pain BPM, and destabilizes attached bones during sprinting.`;
      corpseStateEffect = `Locks rigid during Rigor Mortis (6–36h); cartilage dries and separates slowly after soft tissue decomposes.`;
      treatment = `Splint + Rest / Medkit`;
      break;
    case 'ligament':
      functionText = `Dense fibrous collagen band (${name}) stabilizing bone-to-bone alignment and preventing hyperextension under load.`;
      damageEffect = `Partial tear or rupture causes joint instability, slower movement, and heightened risk of secondary fracture.`;
      corpseStateEffect = `Stiffens in Rigor Mortis, then gradually breaks down under putrefactive bacteria after week 1.`;
      treatment = `Splint + Bandage + Medkit`;
      break;
    case 'muscle':
      functionText = lower.includes('myocard')
        ? `Striated cardiac muscle (${name}) driving continuous rhythmic blood pumping through every organ and capillary.`
        : `Contractile myofiber group (${name}) converting ATP into physical movement, heat generation, and joint stabilization.`;
      damageEffect = lower.includes('myocard')
        ? `Ischemia or overload drives BPM toward fatal cardiac arrest (>200 BPM).`
        : `Strain, laceration, or torn fibers cause bleeding, weakness, slower sprint speed, and lowered swing power.`;
      corpseStateEffect = `ATP depletion locks actin–myosin filaments causing Rigor Mortis (6–36h), followed by autolysis and liquefaction.`;
      treatment = lower.includes('myocard')
        ? `Defibrillator (co-op restart) + Rest + Blood Bag`
        : `Bandage + Medkit + Protein/Food & Rest`;
      break;
    case 'brain_cns':
      functionText = lower.includes('brodmann')
        ? `Specialized cerebral cortical region (${name}) mapping sensory perception, motor planning, language, or executive cognition.`
        : `Central nervous system hub (${name}) integrating threat response, motor commands, autonomic vitals, and survival awareness.`;
      damageEffect = `Trauma, hypoxia, or severe sanity loss impairs perception, heightens fear static, and disrupts autonomic heart rate.`;
      corpseStateEffect = `Electrical activity ceases within seconds of death; high lipid content undergoes rapid Autolysis (36–72h).`;
      treatment = `Medkit + Campfire Sanity Recovery + Blood Bag (restore O₂ perfusion)`;
      break;
    case 'organ':
      functionText = `Specialized visceral or sensory organ (${name}) maintaining respiration, filtration, digestion, immunity, or perception.`;
      damageEffect = `Organ trauma or chronic survival deprivation degrades stamina, blood regeneration, vision/hearing clarity, and BPM stability.`;
      corpseStateEffect = `Stops functioning at clinical death; undergoes rapid enzymatic Autolysis and bacterial Putrefaction.`;
      treatment = `Medkit + Food/Water + Blood Bag (restore perfusion)`;
      break;
    case 'vascular':
      functionText = `High- or low-pressure vessel (${name}) transporting oxygenated blood, nutrients, hormones, and metabolic waste across the body.`;
      damageEffect = `Laceration triggers rapid blood loss (% drops fast), plunging blood pressure and spiking compensatory heart BPM.`;
      corpseStateEffect = `Circulation halts immediately; gravity drains blood downward causing Livor Mortis discoloration (1–12h).`;
      treatment = `Bandage (stop bleed) + Blood Bag (restore volume) + Stitch Kit (co-op)`;
      break;
    case 'nerve':
      functionText = `Electrical signaling cable (${name}) relaying rapid action potentials between brain, spinal cord, muscles, and sensors.`;
      damageEffect = `Compression or severing creates numbness, sluggish reflexes, pain-induced BPM spikes, and reduced limb control.`;
      corpseStateEffect = `Axons rapidly depolarize post-mortem and dissolve early during Autolysis and Putrefaction.`;
      treatment = `Splint (relieve compression) + Medkit + Stitch Kit (co-op)`;
      break;
    case 'blood_fluid':
      functionText = `Circulating fluid component (${name}) delivering oxygen, clotting factors, electrolytes, immune defense, and thermal buffering.`;
      damageEffect = `Depletion via bleeding or dehydration lowers blood %, triggers dizziness/passouts, and forces cardiac overload.`;
      corpseStateEffect = `Clots/separates and pools in dependent tissues (Livor Mortis), then darkens and degrades during putrefaction.`;
      treatment = `Blood Bag (+38% blood) + Clean Water + Bandage`;
      break;
    case 'tissue_cell':
      functionText = `Specialized cellular population (${name}) responsible for structural repair, epithelial barriers, immune defense, and regeneration.`;
      damageEffect = `Cell injury or frostbite kills local barriers, accelerating infection, bleeding, and slower healing recovery.`;
      corpseStateEffect = `Membranes fail from oxygen starvation; lysosomes digest cells internally during Autolysis (36–72h).`;
      treatment = `Medkit + Bandage + Campfire warmth (prevent frostbite necrosis)`;
      break;
    case 'cellular_genetic':
      functionText = lower.includes('mitochondri')
        ? `Powerhouse organelle (${name}) driving oxidative phosphorylation to synthesize cellular ATP energy.`
        : `Intracellular architecture / genetic carrier (${name}) orchestrating protein synthesis, repair, and biological fidelity.`;
      damageEffect = `Oxidative stress, starvation, or radiation damages energy output, slowing stamina regen and accelerating fatigue.`;
      corpseStateEffect = `Energy production stops immediately; nucleic acids & organelles fragment rapidly during Autolysis.`;
      treatment = `Food/Water/Rest + Medkit (supports cellular repair)`;
      break;
    case 'biochem_pathway':
      functionText = lower.includes('atp')
        ? `Primary intracellular energy currency (${name}) fueling every muscle contraction, nerve impulse, and ion pump.`
        : lower.includes('dopamine') || lower.includes('serotonin') || lower.includes('adrenaline') || lower.includes('cortisol')
          ? `Neurochemical messenger (${name}) calibrating stress, heart rate, motivation, mood, and survival sanity response.`
          : `Metabolic catalyst/signaling molecule (${name}) regulating energy conversion, inflammation, endocrine balance, and homeostasis.`;
      damageEffect = `Depletion or dysregulation drives fatigue, erratic BPM, mood/sanity collapse, and slowed tissue healing.`;
      corpseStateEffect = lower.includes('atp')
        ? `Depletes to zero within minutes of death, directly triggering Rigor Mortis lockup.`
        : `Reactions halt or invert into decomposition chemistry; metabolites degrade rapidly in putrefaction.`;
      treatment = `Balanced Food + Clean Water + Campfire Rest (or Adrenaline for co-op revival)`;
      break;
    case 'receptor':
      functionText = `Membrane protein sensor (${name}) transducing neurotransmitters, hormones, light, pain, or ion gradients into cellular signals.`;
      damageEffect = `Desensitization or damage dulls reflexes, intensifies fear/static trauma, and destabilizes cardiac rhythm.`;
      corpseStateEffect = `Loses voltage gradients at death and denatures rapidly during enzymatic Autolysis.`;
      treatment = `Rest + Hydration + Medkit`;
      break;
    case 'nutrient_element':
      functionText = lower === 'water'
        ? `Essential universal solvent (${name}) comprising ~60% of body mass, regulating blood pressure, thermoregulation, and every reaction.`
        : `Vital micronutrient or element (${name}) acting as a cofactor for bone mineralization, oxygen transport, and neural firing.`;
      damageEffect = `Deficit from thirst, hunger, or blood loss lowers stamina, causes passouts, cramps, and cardiac arrhythmias.`;
      corpseStateEffect = `Fluids evaporate/drain away post-mortem; structural minerals (calcium, phosphorus) endure inside bone.`;
      treatment = `Purified Water + Rations/Food + Blood Bag`;
      break;
    case 'microbiome':
      functionText = `Symbiotic microbial community (${name}) aiding digestion, vitamin synthesis, pathogen exclusion, and immune calibration.`;
      damageEffect = `Starvation or dirty water disrupts gut flora, triggering nausea, weaker energy recovery, and lower immunity.`;
      corpseStateEffect = `No longer constrained by the immune system — multiplies aggressively and drives Putrefaction (3–30d)!`;
      treatment = `Purified Water + Safe Cooked Food + Medkit`;
      break;
    case 'mind_soul':
      functionText =
        lower === 'soul' || lower === 'spirit' || lower === 'atma'
          ? `Metaphysical essence (${name}) anchoring identity, continuity of being, and vitality beyond raw biochemistry.`
          : lower === 'vitality' || lower === 'life force'
            ? `Animating biological/metaphysical drive (${name}) sustaining living organization against entropy.`
            : `Higher cognitive/psychological faculty (${name}) shaping perception, memory, morality, fear, willpower, and decisions in the woods.`;
      damageEffect = `Extreme horror, Red Moon, isolation, and darkness erode sanity, triggering dread, trembling, and panic BPM spikes.`;
      corpseStateEffect = `Separates & departs at clinical death (Soul Departure reaches 100% in the Fresh/Early post-mortem window).`;
      treatment = `Campfire Light + Safe Shelter + Co-op Teammate Presence + Sanity Rest`;
      break;
  }

  // Targeted overrides for iconic headline parts
  if (lower === 'heart') {
    functionText = 'Four-chambered muscular pump circulating ~5 L/min of oxygenated blood throughout the entire vascular tree.';
    damageEffect = 'High stress, fear, or blood loss spikes BPM; ≥200 BPM sustained triggers fatal cardiac arrest.';
    corpseStateEffect = 'Stops beating at clinical death; pooled blood sinks into dependent tissues (Livor Mortis) before autolyzing.';
    treatment = 'Defibrillator (co-op restart), Blood Bag, Rest near campfire';
  } else if (lower === 'femur') {
    functionText = 'Longest and strongest bone in the human body, supporting full body weight and powering sprint strides.';
    damageEffect = 'Fracturing cuts leg mobility sharply and triggers severe internal bleeding risk.';
    corpseStateEffect = 'Persists for centuries into Skeletonized Remains as dense cortical bone.';
    treatment = 'Splint + Bandage (or Prosthetic Leg if torn and ≥50% blood)';
  } else if (lower === 'lungs') {
    functionText = 'Paired respiratory organs exchanging inhaled O₂ for exhaled CO₂ across millions of microscopic alveoli.';
    damageEffect = 'Damage slows stamina recovery, triggers gasping BPM spikes, and starves brain & muscle of oxygen.';
    corpseStateEffect = 'Collapse post-mortem and fill with pooled hypostatic fluid during Livor Mortis before liquefying.';
    treatment = 'Medkit + Rest + Blood Bag';
  } else if (lower === 'brain') {
    functionText = 'Command organ containing ~86 billion neurons orchestrating consciousness, survival memory, movement, and autonomic life support.';
    damageEffect = 'Severe trauma or hypoxia causes disorientation, panic static, loss of consciousness, or instant death.';
    corpseStateEffect = 'Stops electrical firing within seconds; rapidly softens and liquefies during early Autolysis.';
    treatment = 'Medkit + Blood Bag + Sanity Shelter';
  }

  return {
    index,
    name,
    system,
    systemLabel: sysInfo.label,
    systemEmoji: sysInfo.emoji,
    region,
    vital,
    functionText,
    damageEffect,
    corpseStateEffect,
    treatment,
  };
}

let _cachedParts: readonly AnatomyPartMeta[] | null = null;
let _supplementalCount = 0;

function buildSupplementalPartMeta(
  index: number,
  entry: SupplementalAnatomyEntry,
): AnatomyPartMeta {
  const sysInfo = ANATOMY_SYSTEMS_BY_ID[entry.system];
  const base = buildPartMetaBySystem(index, entry.name, entry.system, entry.region, Boolean(entry.vital));
  return {
    ...base,
    systemLabel: sysInfo.label,
    systemEmoji: sysInfo.emoji,
    functionText: entry.functionText ?? base.functionText,
    damageEffect: entry.damageEffect ?? base.damageEffect,
    corpseStateEffect: entry.corpseStateEffect ?? base.corpseStateEffect,
    treatment: entry.treatment ?? base.treatment,
  };
}

function buildPartMetaBySystem(
  index: number,
  name: string,
  system: AnatomySystemId,
  region: BodyPartId,
  vital: boolean,
): AnatomyPartMeta {
  const raw = buildPartMeta(index, name);
  const sysInfo = ANATOMY_SYSTEMS_BY_ID[system];
  // Re-generate system copy if supplemental entry specifies an explicit system different from index-range fallback
  let functionText = raw.functionText;
  let damageEffect = raw.damageEffect;
  let corpseStateEffect = raw.corpseStateEffect;
  let treatment = raw.treatment;

  if (system !== raw.system) {
    switch (system) {
      case 'skull_bone':
        functionText = `Cranial/facial/dental mineralized structure (${name}) protecting the oral vault, brain, and senses.`;
        damageEffect = `Fractures or impact trigger pain BPM spikes, bleeding, and sensory disruption.`;
        corpseStateEffect = `Endures soft-tissue decay into full Skeletonized Remains (30d+).`;
        treatment = `Bandage + Medkit`;
        break;
      case 'axial_bone':
        functionText = `Axial skeletal/cartilage structure (${name}) reinforcing airway, spine, and thoracic stability.`;
        damageEffect = `Injury impairs breathing stamina, posture, and core protection.`;
        corpseStateEffect = `Resists decomposition well beyond soft organs; mineralized cartilage & bone persist longest.`;
        treatment = `Medkit + Rest near campfire`;
        break;
      case 'appendicular_bone':
        functionText = `Appendicular skeletal lever (${name}) supporting locomotion, grip, and tool use.`;
        damageEffect = `Fractures reduce speed or swing power and spike heart BPM.`;
        corpseStateEffect = `Persists into Skeletonized Remains as dry cortical bone.`;
        treatment = `Splint + Bandage (or Prosthetic Leg if torn)`;
        break;
      case 'suture_joint':
        functionText = `Articular structure or bursa (${name}) reducing friction and cushioning joint movement.`;
        damageEffect = `Inflammation, sprain, or rupture slows sprint speed and causes joint pain.`;
        corpseStateEffect = `Locks during Rigor Mortis (6–36h) and gradually desiccates post-mortem.`;
        treatment = `Splint + Rest + Medkit`;
        break;
      case 'ligament':
        functionText = `Dense fibrous tendon, fascia, or ligament (${name}) anchoring force and stabilizing joints/organs.`;
        damageEffect = `Tearing destabilizes linked bones/muscles and triggers sharp pain & bleeding.`;
        corpseStateEffect = `Stiffens in Rigor Mortis, then breaks down during Putrefaction (3–30d).`;
        treatment = `Splint + Bandage + Stitch Kit (co-op)`;
        break;
      case 'muscle':
        functionText = `Contractile muscle or sphincter (${name}) controlling posture, valves, airway, or cardiac rhythm.`;
        damageEffect = `Strain or tear weakens control, accelerates fatigue, and increases bleeding risk.`;
        corpseStateEffect = `Locks rigid in Rigor Mortis once ATP depletes, then softens during autolysis & putrefaction.`;
        treatment = `Bandage + Medkit + Rest`;
        break;
      case 'brain_cns':
        functionText = `Central nervous system structure (${name}) integrating perception, memory, arousal, and autonomic survival.`;
        damageEffect = `Trauma or hypoxia impairs focus, triggers dread/static, and destabilizes vital reflexes.`;
        corpseStateEffect = `Stops firing within seconds of death; rapidly softens during early Autolysis (36–72h).`;
        treatment = `Medkit + Blood Bag + Campfire Sanity Rest`;
        break;
      case 'organ':
        functionText = `Specialized human organ/cavity/duct structure (${name}) supporting sensing, breathing, digestion, or immunity.`;
        damageEffect = `Injury or dehydration compromises internal balance, stamina, and blood perfusion.`;
        corpseStateEffect = `Ceases function at death; undergoes enzymatic Autolysis and bacterial Putrefaction.`;
        treatment = `Medkit + Purified Water + Food + Blood Bag`;
        break;
      case 'vascular':
        functionText = `Blood vessel or circulatory junction (${name}) maintaining oxygenated blood pressure and organ perfusion.`;
        damageEffect = `Rupture drops blood % rapidly and drives compensatory tachycardia (>180 BPM).`;
        corpseStateEffect = `Pools stagnant blood in dependent tissues (Livor Mortis) before breaking down.`;
        treatment = `Bandage + Blood Bag + Stitch Kit (co-op)`;
        break;
      case 'nerve':
        functionText = `Peripheral/enteric/cardiac conduction nerve (${name}) relaying high-speed bioelectrical impulses.`;
        damageEffect = `Compression or damage slows reflexes, dulls sensation, or destabilizes rhythm.`;
        corpseStateEffect = `Depolarizes permanently at clinical death and dissolves during Autolysis.`;
        treatment = `Splint + Medkit + Stitch Kit (co-op)`;
        break;
      case 'blood_fluid':
        functionText = `Circulating fluid, clotting factor, antibody, or secretion (${name}) supporting immunity, transport, and lubrication.`;
        damageEffect = `Depletion via blood loss or dehydration causes dizziness, passouts, and weak clotting.`;
        corpseStateEffect = `Separates, clots, and pools post-mortem (Livor Mortis) before evaporating/putrefying.`;
        treatment = `Blood Bag + Clean Water + Bandage`;
        break;
      case 'tissue_cell':
        functionText = `Specialized tissue or cellular barrier (${name}) driving regeneration, insulation, and protection.`;
        damageEffect = `Frostbite, burns, or trauma impair barrier integrity and slow healing.`;
        corpseStateEffect = `Self-digests via lysosomes during Autolysis (36–72h).`;
        treatment = `Medkit + Bandage + Campfire warmth`;
        break;
      case 'cellular_genetic':
        functionText = `Genetic or epigenetic machinery (${name}) governing aging, DNA repair, and circadian cell timing.`;
        damageEffect = `Chronic stress, starvation, or toxins accelerate cellular wear and fatigue.`;
        corpseStateEffect = `Fragments rapidly post-mortem as cellular energy collapses.`;
        treatment = `Rest + Food/Water + Medkit`;
        break;
      case 'biochem_pathway':
        functionText = `Physiological signaling axis or biochemical factor (${name}) balancing pressure, heat, stress, and oxygenation.`;
        damageEffect = `Dysregulation triggers erratic BPM, faster sanity drain, and slow recovery.`;
        corpseStateEffect = `Homeostasis collapses at death, giving way to decomposition chemistry.`;
        treatment = `Purified Water + Balanced Food + Campfire Rest`;
        break;
      case 'receptor':
        functionText = `Sensory/homeostatic receptor (${name}) reporting pain, heat, stretch, pressure, or osmolarity.`;
        damageEffect = `Fatigue or trauma distorts sensory feedback and delays survival reflexes.`;
        corpseStateEffect = `Loses membrane potential at death and denatures during Autolysis.`;
        treatment = `Rest + Hydration + Medkit`;
        break;
      case 'nutrient_element':
        functionText = `Essential gas, electrolyte, or buffer (${name}) maintaining cellular respiration and blood pH.`;
        damageEffect = `Depletion triggers hypoxia, cramps, arrhythmias, and rapid exhaustion.`;
        corpseStateEffect = `Exchanged gases cease; fluids drain away post-mortem.`;
        treatment = `Clean Water + Rations + Blood Bag`;
        break;
      case 'microbiome':
        functionText = `Symbiotic microbial community (${name}) supporting digestion, skin barrier, oral balance, and immunity.`;
        damageEffect = `Imbalance weakens energy absorption, gut comfort, and resistance to infection.`;
        corpseStateEffect = `Overgrows unchecked after immune collapse, actively driving Putrefaction (3–30d)!`;
        treatment = `Purified Water + Safe Food + Medkit`;
        break;
      case 'mind_soul':
        functionText = `Human sense, psyche faculty, or metaphysical soul aspect (${name}) shaping awareness, emotion, and identity.`;
        damageEffect = `Fear, darkness, Red Moon, and trauma erode sanity, spiking dread and heart BPM.`;
        corpseStateEffect = `Detaches and departs at clinical death (Soul Departure reaches 100% within 10m).`;
        treatment = `Campfire Light + Shelter + Co-op Teammate Support`;
        break;
    }
  }

  return {
    index,
    name,
    system,
    systemLabel: sysInfo.label,
    systemEmoji: sysInfo.emoji,
    region,
    vital,
    functionText,
    damageEffect,
    corpseStateEffect,
    treatment,
  };
}

export const ORIGINAL_ANATOMY_COUNT = ALL_ANATOMY_PART_NAMES.length;

export function getAllAnatomyParts(): readonly AnatomyPartMeta[] {
  if (!_cachedParts) {
    const list: AnatomyPartMeta[] = ALL_ANATOMY_PART_NAMES.map((name, index) => buildPartMeta(index, name));
    const seen = new Set(list.map((p) => p.name.toLowerCase()));
    let added = 0;
    for (const extra of SUPPLEMENTAL_ANATOMY_PARTS) {
      const key = extra.name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(buildSupplementalPartMeta(list.length, extra));
      added++;
    }
    _supplementalCount = added;
    _cachedParts = list;
  }
  return _cachedParts;
}

export const TOTAL_ANATOMY_COUNT = getAllAnatomyParts().length;
export const SUPPLEMENTAL_ANATOMY_COUNT = _supplementalCount;

export function getAnatomyPartMeta(index: number): AnatomyPartMeta {
  const all = getAllAnatomyParts();
  const safe = Math.max(0, Math.min(all.length - 1, Math.floor(index)));
  return all[safe];
}

export function createInitialCorpseState(): CorpseState {
  return {
    isCorpse: false,
    causeOfDeath: null,
    timeSinceDeathSec: 0,
    ambientTempC: 12,
    stage: 'alive',
    coreTempC: 37.0,
    rigorMortisPct: 0,
    livorMortisPct: 0,
    autolysisPct: 0,
    putrefactionPct: 0,
    skeletonizationPct: 0,
    soulDeparturePct: 0,
  };
}

export function createInitialAnatomyState(): PlayerAnatomyState {
  return {
    totalParts: TOTAL_ANATOMY_COUNT,
    parts: {},
    lastDamagedPartIndex: null,
    corpse: createInitialCorpseState(),
  };
}

export function ensureAnatomyState(raw?: PlayerAnatomyState | null): PlayerAnatomyState {
  if (!raw || typeof raw !== 'object') return createInitialAnatomyState();
  return {
    totalParts: TOTAL_ANATOMY_COUNT,
    parts: raw.parts && typeof raw.parts === 'object' ? { ...raw.parts } : {},
    lastDamagedPartIndex:
      typeof raw.lastDamagedPartIndex === 'number' ? raw.lastDamagedPartIndex : null,
    corpse:
      raw.corpse && typeof raw.corpse === 'object'
        ? { ...createInitialCorpseState(), ...raw.corpse }
        : createInitialCorpseState(),
  };
}

export function getPartRuntimeState(
  anatomy: PlayerAnatomyState,
  index: number,
): AnatomyPartDamage {
  const entry = anatomy.parts[index];
  if (entry) return entry;
  return { hp: 100, status: 'intact' };
}

function setPartEntry(
  anatomy: PlayerAnatomyState,
  index: number,
  hp: number,
  status: AnatomyPartStatus,
  cause?: string,
): void {
  const clampedHp = Math.max(0, Math.min(100, Math.round(hp * 10) / 10));
  if (clampedHp >= 99.5 && status === 'intact') {
    delete anatomy.parts[index];
    return;
  }
  anatomy.parts[index] = cause ? { hp: clampedHp, status, cause } : { hp: clampedHp, status };
}

function inferStatusForDamage(meta: AnatomyPartMeta, hp: number, cause: string): AnatomyPartStatus {
  if (hp <= 0) {
    if (meta.system === 'mind_soul') return 'departed';
    if (meta.system === 'organ' || meta.system === 'brain_cns') return 'failing';
    return 'necrotic';
  }
  if (hp <= 18) {
    if (meta.system === 'appendicular_bone' || meta.system === 'muscle' || meta.system === 'ligament') {
      return 'torn';
    }
    if (meta.system === 'vascular' || meta.system === 'blood_fluid') return 'bleeding';
    return 'failing';
  }
  if (hp <= 55) {
    if (meta.system === 'skull_bone' || meta.system === 'axial_bone' || meta.system === 'appendicular_bone') {
      return 'fractured';
    }
    if (meta.system === 'vascular' || meta.system === 'organ' || meta.system === 'blood_fluid') {
      return 'bleeding';
    }
    return cause.toLowerCase().includes('frost') ? 'stressed' : 'bruised';
  }
  return 'stressed';
}

export function damageSpecificAnatomyPart(
  anatomy: PlayerAnatomyState,
  index: number,
  amount: number,
  cause = 'Trauma',
): AnatomyPartDamage {
  const meta = getAnatomyPartMeta(index);
  const current = getPartRuntimeState(anatomy, index);
  const nextHp = Math.max(0, current.hp - Math.max(0, amount));
  const status = inferStatusForDamage(meta, nextHp, cause);
  setPartEntry(anatomy, index, nextHp, status, cause);
  anatomy.lastDamagedPartIndex = index;
  return getPartRuntimeState(anatomy, index);
}

export function repairSpecificAnatomyPart(
  anatomy: PlayerAnatomyState,
  index: number,
  amount = 100,
): AnatomyPartDamage {
  const current = getPartRuntimeState(anatomy, index);
  const nextHp = Math.min(100, current.hp + Math.max(0, amount));
  const status: AnatomyPartStatus = nextHp >= 99.5 ? 'intact' : nextHp >= 75 ? 'stressed' : 'bruised';
  setPartEntry(anatomy, index, nextHp, status, status === 'intact' ? undefined : current.cause);
  return getPartRuntimeState(anatomy, index);
}

let _indicesByRegion: Record<BodyPartId, number[]> | null = null;
function getIndicesByRegion(): Record<BodyPartId, number[]> {
  if (!_indicesByRegion) {
    const map: Record<BodyPartId, number[]> = {
      head: [],
      torso: [],
      leftArm: [],
      rightArm: [],
      leftLeg: [],
      rightLeg: [],
    };
    for (const part of getAllAnatomyParts()) {
      map[part.region].push(part.index);
    }
    _indicesByRegion = map;
  }
  return _indicesByRegion;
}

export function damageRegionAnatomy(
  anatomy: PlayerAnatomyState,
  region: BodyPartId,
  amount: number,
  cause = 'Blunt Trauma',
  seed = 1,
): number[] {
  const pool = getIndicesByRegion()[region];
  if (pool.length === 0) return [];
  const count = Math.max(6, Math.min(16, Math.round(6 + amount * 0.16)));
  const hitIndices: number[] = [];
  const all = getAllAnatomyParts();
  let hash = Math.abs(Math.floor(seed * 2654435761)) >>> 0;

  for (let i = 0; i < count; i++) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const idx = pool[hash % pool.length];
    const meta = all[idx];
    const current = getPartRuntimeState(anatomy, idx);
    const hitAmt = Math.max(12, Math.min(68, amount * (0.55 + ((hash >>> 8) % 60) / 100)));
    const nextHp = Math.max(0, current.hp - hitAmt);
    const status = inferStatusForDamage(meta, nextHp, cause);
    setPartEntry(anatomy, idx, nextHp, status, cause);
    hitIndices.push(idx);
    anatomy.lastDamagedPartIndex = idx;
  }

  return hitIndices;
}

const _keywordIndexCache = new Map<string, number[]>();

function getKeywordMatchingIndices(needle: string, maxTargets: number): number[] {
  const key = `${needle}:${maxTargets}`;
  const cached = _keywordIndexCache.get(key);
  if (cached) return cached;
  const all = getAllAnatomyParts();
  const hits: number[] = [];
  for (let i = 0; i < all.length && hits.length < maxTargets; i++) {
    if (all[i].name.toLowerCase().includes(needle)) hits.push(i);
  }
  _keywordIndexCache.set(key, hits);
  return hits;
}

export function applySystemStress(
  anatomy: PlayerAnatomyState,
  matcher: AnatomySystemId | readonly string[],
  deltaHp: number,
  cause: string,
  maxTargets = 8,
): void {
  const all = getAllAnatomyParts();
  let touched = 0;
  if (typeof matcher === 'string') {
    for (let i = 0; i < all.length && touched < maxTargets; i++) {
      if (all[i].system === matcher) {
        const cur = getPartRuntimeState(anatomy, i);
        const nextHp = Math.max(5, Math.min(100, cur.hp + deltaHp));
        if (nextHp < 99.5) {
          setPartEntry(anatomy, i, nextHp, inferStatusForDamage(all[i], nextHp, cause), cause);
        } else if (cur.hp < 100) {
          setPartEntry(anatomy, i, 100, 'intact');
        }
        touched++;
      }
    }
    return;
  }

  for (const m of matcher) {
    if (touched >= maxTargets) break;
    const indices = getKeywordMatchingIndices(m.toLowerCase(), maxTargets - touched);
    for (const idx of indices) {
      if (touched >= maxTargets) break;
      const cur = getPartRuntimeState(anatomy, idx);
      const nextHp = Math.max(5, Math.min(100, cur.hp + deltaHp));
      if (nextHp < 99.5) {
        setPartEntry(anatomy, idx, nextHp, inferStatusForDamage(all[idx], nextHp, cause), cause);
      } else if (cur.hp < 100) {
        setPartEntry(anatomy, idx, 100, 'intact');
      }
      touched++;
    }
  }
}

export function repairAnatomyForMedicalTool(
  anatomy: PlayerAnatomyState,
  toolId: MedicalToolId,
  region?: BodyPartId,
): number {
  const all = getAllAnatomyParts();
  let repaired = 0;
  const entries = Object.entries(anatomy.parts);

  for (const [k, dmg] of entries) {
    const idx = Number(k);
    const meta = all[idx];
    if (!meta) continue;
    if (region && meta.region !== region && toolId !== 'medkit' && toolId !== 'blood_bag') continue;
    if (isPostMortemStatus(dmg.status)) continue;

    let heal = 0;
    if (toolId === 'bandage') {
      if (dmg.status === 'bleeding' || meta.system === 'vascular' || meta.system === 'tissue_cell') heal = 55;
    } else if (toolId === 'splint') {
      if (
        meta.system === 'appendicular_bone' ||
        meta.system === 'suture_joint' ||
        meta.system === 'ligament' ||
        dmg.status === 'fractured'
      ) {
        heal = 65;
      }
    } else if (toolId === 'blood_bag') {
      if (meta.system === 'blood_fluid' || meta.system === 'vascular' || meta.system === 'nutrient_element') {
        heal = 70;
      }
    } else if (toolId === 'medkit') {
      heal = 60;
    } else if (toolId === 'heal_dart') {
      heal = 45;
    } else if (toolId === 'stitch_kit') {
      if (dmg.status === 'torn' || dmg.status === 'bleeding' || meta.system === 'muscle' || meta.system === 'ligament' || meta.system === 'nerve') {
        heal = 75;
      }
    } else if (toolId === 'defibrillator') {
      if (meta.system === 'muscle' && meta.name.toLowerCase().includes('myocard')) heal = 90;
      if (meta.name.toLowerCase().includes('heart') || meta.name.toLowerCase().includes('sa node') || meta.name.toLowerCase().includes('av node')) heal = 90;
    } else if (toolId === 'adrenaline') {
      if (meta.system === 'brain_cns' || meta.system === 'biochem_pathway' || meta.system === 'mind_soul') heal = 65;
    } else if (toolId === 'prosthetic_leg') {
      if (meta.region === 'leftLeg' || meta.region === 'rightLeg') heal = 85;
    }

    if (heal > 0) {
      const nextHp = Math.min(100, dmg.hp + heal);
      const nextStatus: AnatomyPartStatus = nextHp >= 95 ? 'intact' : nextHp >= 70 ? 'stressed' : 'bruised';
      setPartEntry(anatomy, idx, nextHp, nextStatus, nextStatus === 'intact' ? undefined : dmg.cause);
      repaired++;
    }
  }
  return repaired;
}

export function computeAnatomyModifiers(anatomy: PlayerAnatomyState): AnatomyModifiers {
  const all = getAllAnatomyParts();
  let legDamageSum = 0;
  let armDamageSum = 0;
  let vitalDamageSum = 0;
  let vascularDamageSum = 0;
  let mindDamageSum = 0;
  let bpmBonus = 0;

  for (const [k, dmg] of Object.entries(anatomy.parts)) {
    const idx = Number(k);
    const meta = all[idx];
    if (!meta || isPostMortemStatus(dmg.status)) continue;
    const loss = Math.max(0, 100 - dmg.hp) / 100;
    if (meta.region === 'leftLeg' || meta.region === 'rightLeg') legDamageSum += loss;
    if (meta.region === 'leftArm' || meta.region === 'rightArm') armDamageSum += loss;
    if (meta.vital) vitalDamageSum += loss;
    if (meta.system === 'vascular' || meta.system === 'blood_fluid') vascularDamageSum += loss;
    if (meta.system === 'mind_soul' || meta.system === 'brain_cns') mindDamageSum += loss;
    if (dmg.status === 'bleeding' || dmg.status === 'fractured' || dmg.status === 'torn') {
      bpmBonus += 0.35;
    }
  }

  return {
    legSpeedMult: Math.max(0.72, 1 - Math.min(0.28, legDamageSum * 0.018)),
    armDamageMult: Math.max(0.7, 1 - Math.min(0.3, armDamageSum * 0.02)),
    staminaRegenMult: Math.max(0.68, 1 - Math.min(0.32, vitalDamageSum * 0.025)),
    bleedRateMult: Math.min(1.65, 1 + Math.min(0.65, vascularDamageSum * 0.04)),
    sanityDrainMult: Math.min(1.6, 1 + Math.min(0.6, mindDamageSum * 0.04)),
    bpmBonus: Math.min(28, bpmBonus),
  };
}

function computeCorpseStage(sec: number): CorpseStage {
  if (sec < 3600) return 'fresh'; // 0-1h
  if (sec < 21600) return 'algor_livor'; // 1-6h
  if (sec < 129600) return 'rigor_mortis'; // 6-36h
  if (sec < 259200) return 'autolysis'; // 36-72h
  if (sec < 2592000) return 'putrefaction'; // 3-30d
  return 'skeletonized'; // 30d+
}

function applyPostMortemPartEffects(anatomy: PlayerAnatomyState): void {
  const c = anatomy.corpse;
  const all = getAllAnatomyParts();
  const stage = c.stage;

  for (let i = 0; i < all.length; i++) {
    const meta = all[i];
    const existing = anatomy.parts[i];

    // Mind & Soul depart immediately at death
    if (meta.system === 'mind_soul') {
      const hp = Math.max(0, 100 - c.soulDeparturePct);
      setPartEntry(anatomy, i, hp, 'departed', c.causeOfDeath ?? 'Clinical Death');
      continue;
    }

    // Hard mineralized tissues survive into skeletonization
    const isBone =
      meta.system === 'skull_bone' ||
      meta.system === 'axial_bone' ||
      meta.system === 'appendicular_bone' ||
      meta.name.toLowerCase().includes('incisor') ||
      meta.name.toLowerCase().includes('molar') ||
      meta.name.toLowerCase().includes('canine') ||
      meta.name.toLowerCase().includes('enamel');

    if (stage === 'skeletonized') {
      if (isBone) {
        setPartEntry(anatomy, i, Math.max(15, 78 - c.skeletonizationPct * 0.45), 'skeletonized', 'Skeletonization');
      } else if (meta.system === 'microbiome') {
        setPartEntry(anatomy, i, 12, 'necrotic', 'Substrate Depleted');
      } else {
        setPartEntry(anatomy, i, 0, 'necrotic', 'Complete Decomposition');
      }
      continue;
    }

    if (stage === 'putrefaction') {
      if (isBone) {
        if (existing) continue;
        setPartEntry(anatomy, i, 88, 'stressed', 'Exposed Mineralized Bone');
      } else if (meta.system === 'microbiome') {
        setPartEntry(anatomy, i, 100, 'stressed', 'Post-Mortem Bloom (Putrefaction)');
      } else if (meta.system === 'organ' || meta.system === 'brain_cns' || meta.system === 'muscle' || meta.system === 'blood_fluid') {
        setPartEntry(anatomy, i, Math.max(4, 55 - c.putrefactionPct * 0.52), 'necrotic', 'Bacterial Putrefaction');
      } else if (meta.system === 'biochem_pathway' || meta.system === 'cellular_genetic' || meta.system === 'receptor') {
        setPartEntry(anatomy, i, Math.max(0, 30 - c.putrefactionPct * 0.3), 'autolyzed', 'Molecular Breakdown');
      }
      continue;
    }

    if (stage === 'autolysis') {
      if (meta.system === 'organ' || meta.system === 'brain_cns' || meta.system === 'tissue_cell' || meta.system === 'cellular_genetic') {
        setPartEntry(anatomy, i, Math.max(15, 72 - c.autolysisPct * 0.55), 'autolyzed', 'Enzymatic Autolysis');
      } else if (meta.system === 'muscle' || meta.system === 'ligament') {
        setPartEntry(anatomy, i, Math.max(35, 82 - c.autolysisPct * 0.4), 'rigor', 'Late Rigor Resolving');
      }
      continue;
    }

    if (stage === 'rigor_mortis') {
      if (meta.system === 'muscle' || meta.system === 'suture_joint' || meta.system === 'ligament') {
        setPartEntry(anatomy, i, Math.max(30, 88 - c.rigorMortisPct * 0.42), 'rigor', 'ATP Depletion — Rigor Mortis');
      } else if (meta.system === 'vascular' || meta.system === 'blood_fluid') {
        setPartEntry(anatomy, i, Math.max(20, 75 - c.livorMortisPct * 0.4), 'livor', 'Gravity Blood Pooling (Livor Mortis)');
      }
      continue;
    }

    if (stage === 'algor_livor') {
      if (meta.system === 'vascular' || meta.system === 'blood_fluid') {
        setPartEntry(anatomy, i, Math.max(40, 85 - c.livorMortisPct * 0.3), 'livor', 'Livor Mortis (Hypostasis)');
      } else if (meta.vital) {
        setPartEntry(anatomy, i, Math.max(0, Math.min(existing?.hp ?? 100, 35)), 'failing', c.causeOfDeath ?? 'Circulatory Arrest');
      }
      continue;
    }

    // fresh stage
    if (meta.vital) {
      setPartEntry(anatomy, i, Math.min(existing?.hp ?? 100, 12), 'failing', c.causeOfDeath ?? 'Clinical Death');
    } else if (meta.name.toLowerCase() === 'atp') {
      setPartEntry(anatomy, i, 5, 'failing', 'Zero Oxygen ATP Depletion');
    }
  }
}

export function updateCorpsePhysiology(
  anatomy: PlayerAnatomyState,
  ambientTempC = 12,
  forcePartsRefresh = true,
): void {
  const c = anatomy.corpse;
  const prevStage = c.stage;
  const prevLivor = c.livorMortisPct;
  const prevRigor = c.rigorMortisPct;
  const prevAuto = c.autolysisPct;
  const prevPutre = c.putrefactionPct;
  const prevSkel = c.skeletonizationPct;
  const prevSoul = c.soulDeparturePct;

  c.ambientTempC = ambientTempC;
  const sec = Math.max(0, c.timeSinceDeathSec);
  const hours = sec / 3600;
  const days = hours / 24;

  // Heat-adjusted decay factor (cold slows decomposition, warm accelerates)
  const tempFactor = Math.max(0.35, Math.min(2.2, 1 + (ambientTempC - 12) * 0.045));
  const effHours = hours * tempFactor;

  // Algor Mortis: Newton's law of cooling toward ambient temp
  c.coreTempC = Math.round((ambientTempC + (37 - ambientTempC) * Math.exp(-hours * 0.115)) * 10) / 10;

  // Livor Mortis: starts ~30m, stabilizes ~10h
  c.livorMortisPct = Math.round(Math.min(100, (effHours / 10) * 100));

  // Rigor Mortis: rises 2–12h, holds 12–24h, resolves 24–48h
  if (effHours < 12) {
    c.rigorMortisPct = Math.round(Math.max(0, Math.min(100, (effHours / 12) * 100)));
  } else if (effHours < 24) {
    c.rigorMortisPct = 100;
  } else {
    c.rigorMortisPct = Math.round(Math.max(0, 100 - ((effHours - 24) / 24) * 100));
  }

  // Autolysis: ramps sharply 12h–72h
  c.autolysisPct = Math.round(Math.max(0, Math.min(100, ((effHours - 12) / 60) * 100)));

  // Putrefaction: ramps 3–30 days
  c.putrefactionPct = Math.round(Math.max(0, Math.min(100, ((days * tempFactor - 1.5) / 24) * 100)));

  // Skeletonization: 20–90+ days
  c.skeletonizationPct = Math.round(Math.max(0, Math.min(100, ((days * tempFactor - 18) / 55) * 100)));

  // Soul departure completes swiftly inside the first 10 minutes
  c.soulDeparturePct = Math.round(Math.max(0, Math.min(100, (sec / 600) * 100)));

  c.stage = computeCorpseStage(sec * tempFactor);

  // Only rewrite all 2,182 part entries when the stage or a rounded post-mortem percentage actually changes
  const changed =
    forcePartsRefresh ||
    c.stage !== prevStage ||
    c.livorMortisPct !== prevLivor ||
    c.rigorMortisPct !== prevRigor ||
    c.autolysisPct !== prevAuto ||
    c.putrefactionPct !== prevPutre ||
    c.skeletonizationPct !== prevSkel ||
    c.soulDeparturePct !== prevSoul;
  if (changed) {
    applyPostMortemPartEffects(anatomy);
  }
}

export function activateCorpseState(
  anatomy: PlayerAnatomyState,
  causeOfDeath: string,
  ambientTempC = 12,
): void {
  anatomy.corpse = {
    ...createInitialCorpseState(),
    isCorpse: true,
    causeOfDeath,
    timeSinceDeathSec: 60,
    ambientTempC,
    stage: 'fresh',
    soulDeparturePct: 100,
  };
  updateCorpsePhysiology(anatomy, ambientTempC, true);
}

export function stepCorpseDecomposition(
  anatomy: PlayerAnatomyState,
  dt: number,
  ambientTempC = 12,
): void {
  if (!anatomy.corpse.isCorpse || dt <= 0) return;
  anatomy.corpse.timeSinceDeathSec += dt;
  updateCorpsePhysiology(anatomy, ambientTempC, false);
}

export function scrubCorpseTime(
  anatomy: PlayerAnatomyState,
  targetSeconds: number,
  ambientTempC = 12,
  causeOfDeath = 'Autopsy Time-Lapse Preview',
): CorpseState {
  if (!anatomy.corpse.isCorpse) {
    anatomy.corpse = {
      ...createInitialCorpseState(),
      isCorpse: true,
      causeOfDeath,
      ambientTempC,
    };
  }
  anatomy.corpse.timeSinceDeathSec = Math.max(0, targetSeconds);
  updateCorpsePhysiology(anatomy, ambientTempC);
  return { ...anatomy.corpse };
}

export function formatCorpseElapsed(sec: number): string {
  if (sec < 60) return `${Math.floor(sec)}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${(sec / 3600).toFixed(1)}h`;
  return `${(sec / 86400).toFixed(1)}d`;
}

export function getAnatomySummary(anatomy: PlayerAnatomyState): AnatomySummary {
  const all = getAllAnatomyParts();
  const byRegion: Record<BodyPartId, number> = {
    head: 0,
    torso: 0,
    leftArm: 0,
    rightArm: 0,
    leftLeg: 0,
    rightLeg: 0,
  };
  const bySystem = ANATOMY_SYSTEMS.reduce(
    (acc, s) => {
      acc[s.id] = 0;
      return acc;
    },
    {} as Record<AnatomySystemId, number>,
  );

  let damagedCount = 0;
  let vitalDamagedCount = 0;
  let postMortemCount = 0;

  for (const [k, dmg] of Object.entries(anatomy.parts)) {
    const idx = Number(k);
    const meta = all[idx];
    if (!meta) continue;
    damagedCount++;
    byRegion[meta.region]++;
    bySystem[meta.system]++;
    if (meta.vital && dmg.hp < 95) vitalDamagedCount++;
    if (isPostMortemStatus(dmg.status)) postMortemCount++;
  }

  return {
    totalParts: all.length,
    damagedCount,
    vitalDamagedCount,
    postMortemCount,
    byRegion,
    bySystem,
  };
}
