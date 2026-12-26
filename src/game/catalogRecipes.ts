import { MATERIALS_BY_CATEGORY } from './catalogMaterials';
import {
  MASS_BLUEPRINT_GROUPS,
  mapMedicalNounToTool,
  pickFoodEmoji,
  pickMedicalEmoji,
} from './catalogRecipeData';
import type { CraftRecipe, MaterialCategory, MedicalToolId, RecipeCategory, RecipeIngredient, StructureKind } from './types';

export const TARGET_TOTAL_RECIPES = 50_000;

function pickMat(category: MaterialCategory, idx: number): string {
  const arr = MATERIALS_BY_CATEGORY[category];
  return arr[idx % arr.length].id;
}

function dedupeIngredients(raw: RecipeIngredient[]): RecipeIngredient[] {
  const map = new Map<string, number>();
  for (const ing of raw) {
    map.set(ing.materialId, (map.get(ing.materialId) ?? 0) + ing.count);
  }
  return Array.from(map.entries()).map(([materialId, count]) => ({ materialId, count }));
}

function buildRecipesCatalog(): { list: CraftRecipe[]; starterIds: string[] } {
  const list: CraftRecipe[] = [];

  // Handcrafted Tier-1 starter essentials right at the top (accessible quickly with starter/nearby forest materials!)
  list.push(
    {
      id: 'rec_starter_bunny_spear',
      name: 'Timber Bunny Spear',
      category: 'weapon',
      tier: 1,
      emoji: '🗡️',
      description: 'Light wooden spear built for hunting fast forest bunnies & fending off hounds.',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 2 },
        { materialId: pickMat('stone', 0), count: 1 },
      ],
      weaponDamage: 2,
      weaponRange: 3.4,
    },
    {
      id: 'rec_starter_wood_wall',
      name: 'Timber Log Wall',
      category: 'wall',
      tier: 1,
      emoji: '🧱',
      description: 'Solid 3D pine barricade that blocks Watchers and Crawlers. Stackable onto 2nd+ floors!',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 3 },
        { materialId: pickMat('wood', 1), count: 1 },
      ],
      placeableKind: 'wall',
    },
    {
      id: 'rec_starter_wood_floor',
      name: 'Timber 2nd+ Floor Deck',
      category: 'wall',
      tier: 1,
      emoji: '🪵',
      description: 'Walkable 3.4m x 3.4m upper floor / ceiling slab. Use +FLOOR [X] / -FLOOR [Z] to build 2nd, 3rd & higher stories!',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 3 },
        { materialId: pickMat('wood', 1), count: 1 },
      ],
      placeableKind: 'floor',
    },
    {
      id: 'rec_starter_wood_stairs',
      name: 'Timber Multi-Floor Stairs',
      category: 'wall',
      tier: 1,
      emoji: '🪜',
      description: 'Sturdy 3D staircase rising +3.0m to your 2nd floor, 3rd floor, or rooftop lookout.',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 3 },
        { materialId: pickMat('stone', 0), count: 1 },
      ],
      placeableKind: 'stairs',
    },
    {
      id: 'rec_starter_stone_pillar',
      name: 'Support Column Pillar',
      category: 'wall',
      tier: 1,
      emoji: '🏛️',
      description: '3.0m tall load-bearing timber & stone pillar for multi-story cabins and elevated decks.',
      ingredients: [
        { materialId: pickMat('wood', 1), count: 2 },
        { materialId: pickMat('stone', 0), count: 1 },
      ],
      placeableKind: 'pillar',
    },
    {
      id: 'rec_starter_generator',
      name: 'Portable Camp Generator',
      category: 'power',
      tier: 1,
      emoji: '🔋',
      description: 'Fuel-powered generator supporting up to 8 wired lights across multiple floors. Connect with Power Wire!',
      ingredients: [
        { materialId: pickMat('metal', 0), count: 2 },
        { materialId: pickMat('tech', 0), count: 1 },
        { materialId: pickMat('wood', 0), count: 1 },
      ],
      placeableKind: 'generator',
    },
    {
      id: 'rec_heavy_generator',
      name: 'Industrial Diesel Generator',
      category: 'power',
      tier: 3,
      emoji: '⚡',
      description: 'Heavy-duty compound generator powering up to 20 lights across your multi-story fortress.',
      ingredients: [
        { materialId: pickMat('metal', 4), count: 3 },
        { materialId: pickMat('tech', 5), count: 2 },
        { materialId: pickMat('stone', 2), count: 1 },
      ],
      placeableKind: 'generator',
    },
    {
      id: 'rec_light_floodlight',
      name: 'Tripod Work Floodlight',
      category: 'power',
      tier: 1,
      emoji: '💡',
      description: 'Placeable twin-head floodlight. Run a Copper Power Wire to a Generator to blast away darkness!',
      ingredients: [
        { materialId: pickMat('metal', 0), count: 1 },
        { materialId: pickMat('tech', 0), count: 1 },
      ],
      placeableKind: 'light',
      lightColorHex: 0xfff3c4,
    },
    {
      id: 'rec_light_ceiling_lamp',
      name: 'Base Hang-Lamp Fixture',
      category: 'power',
      tier: 1,
      emoji: '🏮',
      description: 'Warm indoor electric lamp for cabins & 2nd/3rd floors. Connect via Copper Power Wire to a Generator.',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 1 },
        { materialId: pickMat('tech', 0), count: 1 },
      ],
      placeableKind: 'light',
      lightColorHex: 0xfde68a,
    },
    {
      id: 'rec_light_street_pole',
      name: 'Tall Yard Floodlight Pole',
      category: 'power',
      tier: 2,
      emoji: '🔦',
      description: '3.6m tall perimeter floodlight mast. Wire to a Generator or daisy-chain from another lit fixture.',
      ingredients: [
        { materialId: pickMat('metal', 1), count: 2 },
        { materialId: pickMat('tech', 1), count: 1 },
      ],
      placeableKind: 'light',
      lightColorHex: 0xbae6fd,
    },
    {
      id: 'rec_power_wire',
      name: 'Copper Power Wire (x3)',
      category: 'power',
      tier: 1,
      emoji: '🔌',
      description: 'Insulated 3D cable (+3 per craft). Press [G] / Wire button or [E] on a Light, then link to a Generator!',
      ingredients: [
        { materialId: pickMat('metal', 0), count: 1 },
        { materialId: pickMat('tech', 0), count: 1 },
      ],
      isWireTool: true,
      craftYield: 3,
    },
    {
      id: 'rec_starter_storage_chest',
      name: 'Survivor Supply Chest',
      category: 'chest',
      tier: 1,
      emoji: '🧰',
      description: 'Placeable storage chest to stash materials and crafted gear.',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 3 },
        { materialId: pickMat('metal', 0), count: 1 },
      ],
      placeableKind: 'chest',
    },
    {
      id: 'rec_starter_river_fountain',
      name: 'River Water Fountain',
      category: 'water',
      tier: 1,
      emoji: '⛲',
      description: 'Connects to the forest river! Attach a Water Purifier or drinking deals damage.',
      ingredients: [
        { materialId: pickMat('stone', 0), count: 2 },
        { materialId: pickMat('water', 0), count: 1 },
        { materialId: pickMat('wood', 0), count: 1 },
      ],
      placeableKind: 'fountain',
    },
    {
      id: 'rec_starter_water_purifier',
      name: 'Charcoal Water Purifier',
      category: 'water',
      tier: 1,
      emoji: '💧',
      description: 'Purifies any connected River Water Fountain so water heals instead of hurting you.',
      ingredients: [
        { materialId: pickMat('water', 0), count: 1 },
        { materialId: pickMat('botanical', 0), count: 1 },
        { materialId: pickMat('stone', 0), count: 1 },
      ],
      placeableKind: 'purifier',
      isPurifier: true,
    },
    {
      id: 'rec_starter_roast_bunny',
      name: 'Roasted Bunny Skewer',
      category: 'food',
      tier: 1,
      emoji: '🍖',
      description: 'Cooked forest meat that restores +45 Hunger, +15 Energy, and +1 HP.',
      ingredients: [
        { materialId: pickMat('animal', 0), count: 1 },
        { materialId: pickMat('wood', 0), count: 1 },
      ],
      healHp: 1,
      restoreHunger: 45,
      restoreEnergy: 15,
      restoreSanity: 8,
    },
    {
      id: 'rec_starter_torch_post',
      name: 'Resin Torch Post',
      category: 'torch',
      tier: 1,
      emoji: '🔥',
      description: 'Placeable glowing torch post that pushes back darkness and restores sanity.',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 2 },
        { materialId: pickMat('botanical', 1), count: 1 },
      ],
      placeableKind: 'torch',
    },
    {
      id: 'rec_starter_bunny_snare',
      name: 'Hemp Bunny Snare',
      category: 'trap',
      tier: 1,
      emoji: '🪤',
      description: 'Placeable snare trap that slows lunging hounds and catches nearby wildlife.',
      ingredients: [
        { materialId: pickMat('wood', 1), count: 1 },
        { materialId: pickMat('fabric', 0), count: 1 },
      ],
      placeableKind: 'trap',
    },
    {
      id: 'rec_starter_chrome_computer',
      name: 'Google Chrome Field Terminal',
      category: 'tool',
      tier: 1,
      emoji: '💻',
      description: 'Craftable 3D computer workstation connected to Google Chrome & Windows 10 inside the game.',
      ingredients: [
        { materialId: pickMat('tech', 0), count: 1 },
        { materialId: pickMat('metal', 0), count: 2 },
        { materialId: pickMat('wood', 0), count: 1 },
      ],
      placeableKind: 'computer',
      setupTier: 'budget',
    },
    {
      id: 'rec_pc_cardboard_crt',
      name: 'Cardboard Box & Broken CRT Setup',
      category: 'tool',
      tier: 1,
      emoji: '📦',
      description: 'Dirt-poor 1998 setup: soggy cardboard desk, flickering beige CRT monitor, and a 56k dial-up modem.',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 1 },
        { materialId: pickMat('tech', 0), count: 1 },
      ],
      placeableKind: 'computer',
      setupTier: 'poor',
    },
    {
      id: 'rec_pc_milk_crate_netbook',
      name: 'Milk-Crate Cracked Netbook Setup',
      category: 'tool',
      tier: 1,
      emoji: '🪫',
      description: 'Poor survivor setup balanced on plastic milk crates with a 10-inch cracked netbook & duct-taped mouse.',
      ingredients: [
        { materialId: pickMat('fabric', 0), count: 1 },
        { materialId: pickMat('tech', 1), count: 1 },
      ],
      placeableKind: 'computer',
      setupTier: 'poor',
    },
    {
      id: 'rec_pc_office_cube',
      name: '2007 Beige Office Cube PC',
      category: 'tool',
      tier: 2,
      emoji: '🖥️',
      description: 'Low-budget cubicle desk with square 4:3 office LCD monitor and clunky beige tower.',
      ingredients: [
        { materialId: pickMat('wood', 1), count: 2 },
        { materialId: pickMat('metal', 0), count: 1 },
        { materialId: pickMat('tech', 2), count: 1 },
      ],
      placeableKind: 'computer',
      setupTier: 'budget',
    },
    {
      id: 'rec_pc_dual_rgb_gamer',
      name: 'Dual-Monitor RGB Gamer Desk',
      category: 'tool',
      tier: 2,
      emoji: '🎮',
      description: 'Mid-range neon gaming battlestation with dual curved displays, RGB lighting, and tempered glass PC.',
      ingredients: [
        { materialId: pickMat('wood', 2), count: 2 },
        { materialId: pickMat('metal', 3), count: 2 },
        { materialId: pickMat('tech', 4), count: 2 },
      ],
      placeableKind: 'computer',
      setupTier: 'mid',
    },
    {
      id: 'rec_pc_cybercafe_triple',
      name: 'Triple-Screen Cybercafe Rig',
      category: 'tool',
      tier: 3,
      emoji: '⚡',
      description: 'High-end esports triple-display cockpit with liquid-cooled tower and racing chair.',
      ingredients: [
        { materialId: pickMat('metal', 6), count: 2 },
        { materialId: pickMat('tech', 8), count: 2 },
        { materialId: pickMat('stone', 4), count: 1 },
      ],
      placeableKind: 'computer',
      setupTier: 'mid',
    },
    {
      id: 'rec_pc_streamer_studio',
      name: 'Pro Streamer Podcast Battlestation',
      category: 'tool',
      tier: 3,
      emoji: '🎙️',
      description: 'Full creator studio setup with 49" ultrawide + vertical chat screen, ring light, and studio boom mic.',
      ingredients: [
        { materialId: pickMat('tech', 10), count: 3 },
        { materialId: pickMat('metal', 7), count: 2 },
        { materialId: pickMat('fabric', 4), count: 1 },
      ],
      placeableKind: 'computer',
      setupTier: 'mid',
    },
    {
      id: 'rec_pc_executive_glass',
      name: 'Executive Tempered-Glass Battlestation',
      category: 'tool',
      tier: 3,
      emoji: '💼',
      description: 'Rich mogul workstation crafted from brushed titanium and obsidian glass with triple 4K OLEDs.',
      ingredients: [
        { materialId: pickMat('metal', 10), count: 3 },
        { materialId: pickMat('tech', 12), count: 3 },
        { materialId: pickMat('stone', 5), count: 1 },
      ],
      placeableKind: 'computer',
      setupTier: 'rich',
    },
    {
      id: 'rec_pc_gold_ultrawide',
      name: '24K Gold-Trimmed Triple Ultrawide Rig',
      category: 'tool',
      tier: 4,
      emoji: '👑',
      description: 'Filthy-rich luxury setup: marble desk inlaid with 24K gold, three curved 8K panels, and solid-gold chassis.',
      ingredients: [
        { materialId: pickMat('metal', 12), count: 3 },
        { materialId: pickMat('tech', 15), count: 3 },
        { materialId: pickMat('stone', 9), count: 2 },
      ],
      placeableKind: 'computer',
      setupTier: 'filthy_rich',
    },
    {
      id: 'rec_pc_diamond_quantum',
      name: 'Diamond-Plated Quantum Workstation',
      category: 'tool',
      tier: 4,
      emoji: '💎',
      description: 'Billionaire crystalline quantum rig with 4 floating holographic screens and cryo-diamond core.',
      ingredients: [
        { materialId: pickMat('tech', 18), count: 4 },
        { materialId: pickMat('metal', 18), count: 3 },
        { materialId: pickMat('occult', 6), count: 2 },
      ],
      placeableKind: 'computer',
      setupTier: 'filthy_rich',
    },
    {
      id: 'rec_pc_orbital_trillionaire',
      name: 'Zero-G Trillionaire Holo-Cockpit',
      category: 'tool',
      tier: 4,
      emoji: '🚀',
      description: 'Absurdly filthy-rich 360° holographic command pod with levitating throne and subspace satellite uplink.',
      ingredients: [
        { materialId: pickMat('tech', 24), count: 5 },
        { materialId: pickMat('metal', 24), count: 3 },
        { materialId: pickMat('occult', 12), count: 3 },
      ],
      placeableKind: 'computer',
      setupTier: 'filthy_rich',
    },
    {
      id: 'rec_chrome_keyboard',
      name: 'Tactile Field Keyboard',
      category: 'tool',
      tier: 1,
      emoji: '⌨️',
      description: 'Craftable QWERTY keyboard. Plugs into the Chrome Field Terminal so you can type live searches & URLs.',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 1 },
        { materialId: pickMat('metal', 0), count: 1 },
        { materialId: pickMat('fabric', 0), count: 1 },
      ],
    },
    {
      id: 'rec_chrome_mouse',
      name: 'Optical Field Mouse',
      category: 'tool',
      tier: 1,
      emoji: '🖱️',
      description: 'Craftable optical mouse. Plugs into the Chrome Field Terminal so you can click links, tabs & buttons.',
      ingredients: [
        { materialId: pickMat('stone', 0), count: 1 },
        { materialId: pickMat('tech', 0), count: 1 },
        { materialId: pickMat('fabric', 0), count: 1 },
      ],
    },
    {
      id: 'rec_med_bandage',
      name: 'Bandage',
      category: 'medical',
      tier: 1,
      emoji: '🩹',
      description: 'Stops bleeding on any injured body part. Realistic self-use & co-op.',
      ingredients: [
        { materialId: pickMat('fabric', 0), count: 2 },
        { materialId: pickMat('botanical', 0), count: 1 },
      ],
      medicalTool: 'bandage',
      selfUsable: true,
    },
    {
      id: 'rec_med_splint',
      name: 'Splint',
      category: 'medical',
      tier: 1,
      emoji: '🦴',
      description: 'Fixes broken bones in arms and legs. Realistic self-use & co-op.',
      ingredients: [
        { materialId: pickMat('wood', 1), count: 2 },
        { materialId: pickMat('fabric', 0), count: 1 },
      ],
      medicalTool: 'splint',
      selfUsable: true,
    },
    {
      id: 'rec_med_blood_bag',
      name: 'Blood Bag',
      category: 'medical',
      tier: 2,
      emoji: '🩸',
      description: 'Restores +38% blood before reviving or attaching limbs. Usable on self & teammates.',
      ingredients: [
        { materialId: pickMat('water', 0), count: 1 },
        { materialId: pickMat('botanical', 1), count: 2 },
        { materialId: pickMat('tech', 0), count: 1 },
      ],
      medicalTool: 'blood_bag',
      selfUsable: true,
    },
    {
      id: 'rec_med_medkit',
      name: 'Medkit',
      category: 'medical',
      tier: 2,
      emoji: '🧰',
      description: 'Restores overall health (+3 HP, +25% blood, halts bleeding) & helps bring back players.',
      ingredients: [
        { materialId: pickMat('fabric', 0), count: 2 },
        { materialId: pickMat('botanical', 0), count: 2 },
        { materialId: pickMat('metal', 0), count: 1 },
      ],
      medicalTool: 'medkit',
      selfUsable: true,
    },
    {
      id: 'rec_med_prosthetic_leg',
      name: 'Prosthetic Limb / Leg',
      category: 'medical',
      tier: 3,
      emoji: '🦾',
      description: 'Replaces a missing or destroyed leg once player has >=50% blood. Usable on self & teammates.',
      ingredients: [
        { materialId: pickMat('metal', 0), count: 2 },
        { materialId: pickMat('tech', 0), count: 1 },
        { materialId: pickMat('fabric', 0), count: 1 },
      ],
      medicalTool: 'prosthetic_leg',
      selfUsable: true,
    },
    {
      id: 'rec_med_defibrillator',
      name: 'Defibrillator',
      category: 'medical',
      tier: 3,
      emoji: '⚡',
      description: 'Restarts a stopped heart & revives downed players. Teammate-only (cannot shock own stopped heart IRL).',
      ingredients: [
        { materialId: pickMat('tech', 0), count: 2 },
        { materialId: pickMat('metal', 0), count: 2 },
      ],
      medicalTool: 'defibrillator',
      selfUsable: false,
    },
    {
      id: 'rec_med_heal_dart',
      name: 'Heal Dart',
      category: 'medical',
      tier: 2,
      emoji: '🎯',
      description: 'Shoots a ranged dart that heals targets at a distance (ranged co-op / field dart).',
      ingredients: [
        { materialId: pickMat('wood', 1), count: 1 },
        { materialId: pickMat('botanical', 1), count: 2 },
        { materialId: pickMat('metal', 0), count: 1 },
      ],
      medicalTool: 'heal_dart',
      selfUsable: false,
    },
    {
      id: 'rec_med_adrenaline',
      name: 'Adrenaline',
      category: 'medical',
      tier: 2,
      emoji: '💉',
      description: 'Wakes up knocked-out players after giving them blood (>=45% blood). Teammate-only.',
      ingredients: [
        { materialId: pickMat('botanical', 0), count: 2 },
        { materialId: pickMat('water', 0), count: 1 },
        { materialId: pickMat('tech', 0), count: 1 },
      ],
      medicalTool: 'adrenaline',
      selfUsable: false,
    },
    {
      id: 'rec_med_stitch_kit',
      name: 'Stitch Kit',
      category: 'medical',
      tier: 2,
      emoji: '🪡',
      description: 'Reattaches torn body parts when placed close to an injured teammate (cannot self-suture severed limb IRL).',
      ingredients: [
        { materialId: pickMat('fabric', 0), count: 2 },
        { materialId: pickMat('metal', 0), count: 1 },
      ],
      medicalTool: 'stitch_kit',
      selfUsable: false,
    },
  );

  const starterCount = list.length;
  const starterIds = list.map((r) => r.id);
  const groupTotals = MASS_BLUEPRINT_GROUPS.reduce((acc, g) => acc + g.count, 0);
  // Adjust last group count so total recipes === exactly 50,000
  const delta = TARGET_TOTAL_RECIPES - (starterCount + groupTotals);

  for (let gIdx = 0; gIdx < MASS_BLUEPRINT_GROUPS.length; gIdx++) {
    const grp = MASS_BLUEPRINT_GROUPS[gIdx];
    const targetCount = gIdx === MASS_BLUEPRINT_GROUPS.length - 1 ? grp.count + delta : grp.count;
    const pLen = grp.prefixes.length;
    const mLen = grp.modifiers.length;
    const nLen = grp.nouns.length;
    const comboTotal = pLen * mLen * nLen;

    for (let i = 0; i < targetCount; i++) {
      const prefix = grp.prefixes[i % pLen];
      const mod = grp.modifiers[Math.floor(i / pLen) % mLen];
      const noun = grp.nouns[Math.floor(i / (pLen * mLen)) % nLen];
      const tier = ((i % 4) + 1) as 1 | 2 | 3 | 4;
      const serial = i + 1;
      const edition = i >= comboTotal ? ` #${Math.floor(i / comboTotal) + 1}` : '';
      const name = `${prefix} ${mod} ${noun}${edition}`;
      const id = `rec_${grp.category}_${serial}`;

      const [c0, c1, c2] = grp.matCats;
      const rawIngs: RecipeIngredient[] = [
        { materialId: pickMat(c0, i * 2), count: Math.max(1, tier) },
        { materialId: pickMat(c1, i * 3 + 1), count: 1 + (i % 2) },
      ];
      if (c2 && (tier >= 2 || i % 2 === 1)) {
        rawIngs.push({ materialId: pickMat(c2, i * 5 + 2), count: 1 });
      }
      const ingredients = dedupeIngredients(rawIngs);

      let placeableKind = grp.placeableKind;
      let isPurifier = grp.isPurifier;
      let emoji = grp.emoji;
      let weaponDamage: number | undefined;
      let weaponRange: number | undefined;
      let healHp: number | undefined;
      let restoreHunger: number | undefined;
      let restoreThirst: number | undefined;
      let restoreEnergy: number | undefined;
      let restoreSanity: number | undefined;
      let batteryBoost: number | undefined;
      let speedBoostSec: number | undefined;
      let isWireTool = false;
      let craftYield: number | undefined;
      let lightColorHex: number | undefined;
      let medicalTool: MedicalToolId | undefined;
      let selfUsable: boolean | undefined;

      if (grp.category === 'water') {
        if (noun.includes('Purifier') || noun.includes('Filter') || noun.includes('Desalinator')) {
          placeableKind = 'purifier';
          isPurifier = true;
          emoji = '💧';
        } else {
          placeableKind = 'fountain';
          emoji = '⛲';
        }
      } else if (grp.category === 'wall') {
        if (noun.includes('Floor') || noun.includes('Deck') || noun.includes('Slab')) {
          placeableKind = 'floor';
          emoji = '🪵';
        } else if (noun.includes('Stairs')) {
          placeableKind = 'stairs';
          emoji = '🪜';
        } else if (noun.includes('Pillar')) {
          placeableKind = 'pillar';
          emoji = '🏛️';
        } else {
          placeableKind = 'wall';
          emoji = '🧱';
        }
      } else if (grp.category === 'power') {
        if (noun.includes('Generator')) {
          placeableKind = 'generator';
          emoji = '⚡';
        } else if (noun.includes('Wire')) {
          isWireTool = true;
          craftYield = 2 + (tier >= 3 ? 2 : 0);
          emoji = '🔌';
        } else {
          placeableKind = 'light';
          emoji = '💡';
          lightColorHex = tier >= 3 ? 0xbae6fd : 0xfff3c4;
        }
      } else if (grp.category === 'weapon') {
        const ranged = noun.includes('Bow') || noun.includes('Slingshot') || noun.includes('Crossbow') || noun.includes('Harpoon');
        weaponDamage = tier + (ranged ? 1 : 2);
        weaponRange = ranged ? 7.5 + tier * 0.8 : 3.2 + tier * 0.35;
      } else if (grp.category === 'food') {
        emoji = pickFoodEmoji(noun);
        const isDrink = noun.includes('Tea') || noun.includes('Espresso') || noun.includes('Brew') || noun.includes('Smoothie');
        const isSoup = noun.includes('Broth') || noun.includes('Soup') || noun.includes('Stew') || noun.includes('Ramen') || noun.includes('Curry');
        if (isDrink) {
          restoreThirst = 32 + tier * 12;
          restoreEnergy = 20 + tier * 8;
          restoreSanity = 8 + tier * 4;
          if (tier >= 3) healHp = 1;
        } else if (isSoup) {
          restoreThirst = 22 + tier * 8;
          restoreHunger = 24 + tier * 10;
          restoreSanity = 10 + tier * 4;
          if (tier >= 2) healHp = 1;
        } else {
          restoreHunger = 26 + tier * 13;
          restoreEnergy = 12 + tier * 6;
          if (tier >= 2) healHp = tier >= 4 ? 2 : 1;
          if (tier >= 3) restoreSanity = 6 + tier * 3;
        }
      } else if (grp.category === 'medical') {
        emoji = pickMedicalEmoji(noun);
        const mapped = mapMedicalNounToTool(noun);
        medicalTool = mapped.medicalTool;
        selfUsable = mapped.selfUsable;
        healHp = mapped.medicalTool === 'medkit' ? 2 + tier : Math.max(1, Math.ceil(tier / 2));
        if (mapped.medicalTool === 'blood_bag') restoreThirst = 12 + tier * 4;
        if (mapped.medicalTool === 'adrenaline' || noun.includes('Electrolyte')) restoreEnergy = 20 + tier * 8;
        restoreSanity = 4 + tier * 3;
      } else if (grp.category === 'gear') {
        restoreSanity = 18 + tier * 5;
        restoreEnergy = 20 + tier * 6;
        if (noun.includes('Boots') || noun.includes('Gaiters')) speedBoostSec = 8 + tier * 2;
      } else if (grp.category === 'tool') {
        batteryBoost = 35 + tier * 15;
        restoreEnergy = 15;
      } else if (grp.category === 'torch' && (noun.includes('Bonfire') || noun.includes('Campfire'))) {
        placeableKind = 'campfire';
      }

      list.push({
        id,
        name,
        category: grp.category,
        tier,
        ingredients,
        emoji,
        description: buildRecipeDescription(grp.category, tier, noun, isPurifier, placeableKind, isWireTool, medicalTool),
        placeableKind,
        weaponDamage,
        weaponRange,
        healHp,
        restoreHunger,
        restoreThirst,
        restoreEnergy,
        restoreSanity,
        batteryBoost,
        speedBoostSec,
        isPurifier,
        isWireTool,
        craftYield,
        lightColorHex,
        medicalTool,
        selfUsable,
      });
    }
  }

  return { list, starterIds };
}

function buildRecipeDescription(
  cat: RecipeCategory,
  tier: number,
  noun: string,
  isPurifier?: boolean,
  placeableKind?: StructureKind,
  isWireTool?: boolean,
  medicalTool?: MedicalToolId,
): string {
  if (cat === 'water') {
    return isPurifier
      ? `T${tier} purifier module — cleanses poisoned river water.`
      : `T${tier} ${noun.toLowerCase()} — draws running water near the river.`;
  }
  if (cat === 'wall') {
    if (placeableKind === 'floor') return `T${tier} walkable floor/ceiling deck for multi-story builds.`;
    if (placeableKind === 'stairs') return `T${tier} staircase (+3m climb) linking upper floors.`;
    if (placeableKind === 'pillar') return `T${tier} support column for elevated cabins.`;
    return `T${tier} fortification blocking pursuing forest horrors.`;
  }
  if (cat === 'power') {
    if (isWireTool) return `T${tier} insulated wire — links lights to generators.`;
    if (placeableKind === 'generator') return `T${tier} generator powering up to ${tier >= 3 ? 20 : 8} wired lights.`;
    return `T${tier} electric light — wire to a generator to light rooms.`;
  }
  if (cat === 'medical') {
    if (medicalTool === 'splint') return `T${tier} orthopedic support — stabilizes fractures & restores mobility.`;
    if (medicalTool === 'blood_bag') return `T${tier} transfusion supply — restores blood volume & vitals.`;
    if (medicalTool === 'defibrillator') return `T${tier} cardiac pads/unit — restarts stopped hearts (co-op).`;
    if (medicalTool === 'adrenaline') return `T${tier} stimulant — wakes knocked-out teammates.`;
    if (medicalTool === 'stitch_kit') return `T${tier} surgical closure — repairs deep lacerations & tears.`;
    if (medicalTool === 'prosthetic_leg') return `T${tier} replacement prosthetic — restores destroyed limbs.`;
    if (medicalTool === 'medkit') return `T${tier} comprehensive trauma & recovery supply.`;
    return `T${tier} sterile dressing — halts bleeding & protects tissue.`;
  }
  if (cat === 'chest') return `T${tier} lockable chest for storing materials and gear.`;
  if (cat === 'weapon') return `T${tier} hunting weapon effective against wildlife & lurkers.`;
  if (cat === 'food') return `T${tier} ${noun.toLowerCase()} restoring hunger, energy, and morale.`;
  if (cat === 'trap') return `T${tier} ground trap that snares prey and slows hounds.`;
  if (cat === 'torch') return `T${tier} night-ward light pushing darkness back from camp.`;
  if (cat === 'gear') return `T${tier} survival gear boosting endurance and sanity.`;
  return `T${tier} field tool recharging batteries and equipment.`;
}

const built = buildRecipesCatalog();
export const RECIPES_CATALOG: CraftRecipe[] = built.list;
export const STARTER_RECIPE_IDS: readonly string[] = built.starterIds;

export const RECIPES_BY_ID: Map<string, CraftRecipe> = new Map(
  RECIPES_CATALOG.map((r) => [r.id, r]),
);

// Precomputed lowercase search haystack aligned by index with RECIPES_CATALOG for sub-5ms 50k search.
export const RECIPE_SEARCH_INDEX: string[] = RECIPES_CATALOG.map(
  (r) => `${r.name} ${r.description} ${r.category} ${r.medicalTool ?? ''} t${r.tier}`.toLowerCase(),
);
