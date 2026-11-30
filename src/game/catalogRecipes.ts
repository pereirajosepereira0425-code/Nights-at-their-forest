import { MATERIALS_BY_CATEGORY } from './catalogMaterials';
import type { CraftRecipe, MaterialCategory, RecipeCategory, RecipeIngredient, StructureKind } from './types';

function pickMat(category: MaterialCategory, idx: number): string {
  const arr = MATERIALS_BY_CATEGORY[category];
  return arr[idx % arr.length].id;
}

interface RecipeBlueprintGroup {
  category: RecipeCategory;
  emoji: string;
  count: number;
  adjectives: string[];
  nouns: string[];
  matCats: [MaterialCategory, MaterialCategory, MaterialCategory?];
  placeableKind?: StructureKind;
  isPurifier?: boolean;
}

const BLUEPRINT_GROUPS: RecipeBlueprintGroup[] = [
  {
    category: 'weapon',
    emoji: '🗡️',
    count: 65,
    adjectives: ['Crude', 'Flint-Tipped', 'Sharpened', 'Hunter', 'Barbed', 'Ironwood', 'Forged', 'Silvered', 'Bloodmoon', 'Obsidian', 'Static-Edge', 'Reinforced', 'Shadow'],
    nouns: ['Hunting Spear', 'Skinning Knife', 'Field Hatchet', 'Recurve Bow', 'Slingshot'],
    matCats: ['wood', 'stone', 'animal'],
  },
  {
    category: 'wall',
    emoji: '🧱',
    count: 65,
    adjectives: ['Timber', 'Spiked', 'Palisade', 'Stone-Core', 'Iron-Braced', 'Cabin', 'Fortified', 'Warded', 'Heavy', 'Log', 'Plank', 'Basalt', 'Watchtower'],
    nouns: ['Defensive Wall', 'Barricade', 'Gate Frame', 'Stockade', 'Bastion Wall'],
    matCats: ['wood', 'stone', 'metal'],
    placeableKind: 'wall',
  },
  {
    category: 'chest',
    emoji: '🧰',
    count: 45,
    adjectives: ['Pine', 'Oak', 'Padlocked', 'Ironbound', 'Cabin', 'Ranger', 'Reinforced', 'Camo', 'Heavy'],
    nouns: ['Supply Chest', 'Hunt Locker', 'Gear Trunk', 'Stash Crate', 'Vault Chest'],
    matCats: ['wood', 'metal', 'fabric'],
    placeableKind: 'chest',
  },
  {
    category: 'water',
    emoji: '⛲',
    count: 55,
    adjectives: ['Stone', 'River-Fed', 'Bamboo', 'Copper-Piped', 'Gravity', 'Slate', 'Charcoal', 'Ceramic', 'Relay', 'Cistern', 'UV-Mesh'],
    nouns: ['Water Fountain', 'River Pump', 'Water Purifier', 'Filter Cartridge', 'Spring Trough'],
    matCats: ['water', 'stone', 'tech'],
  },
  {
    category: 'food',
    emoji: '🍖',
    count: 80,
    adjectives: ['Roasted', 'Smoked', 'Herbal', 'Campfire', 'Spiced', 'Honey-Glazed', 'Forest', 'Hunter', 'Charred', 'Warm', 'Salted', 'Savory', 'Cured', 'Night-Stew', 'Golden', 'Trail'],
    nouns: ['Bunny Roast', 'Jerky Strips', 'Herb Broth', 'Fungi Skewer', 'Ration Pack'],
    matCats: ['animal', 'botanical', 'fungi'],
  },
  {
    category: 'trap',
    emoji: '🪤',
    count: 50,
    adjectives: ['Snare', 'Spring', 'Bear', 'Wire', 'Pit', 'Spiked', 'Tripwire', 'Thorn', 'Acoustic', 'Shock'],
    nouns: ['Bunny Snare', 'Hound Trap', 'Jaw Trap', 'Flare Rig', 'Spike Snare'],
    matCats: ['fabric', 'metal', 'wood'],
    placeableKind: 'trap',
  },
  {
    category: 'torch',
    emoji: '🔥',
    count: 50,
    adjectives: ['Resin', 'Signal', 'Guard', 'Iron', 'Brazier', 'Campfire', 'Warded', 'Beacon', 'Sulfur', 'Lantern'],
    nouns: ['Torch Post', 'Sconce', 'Bonfire Pit', 'Night Beacon', 'Flare Stand'],
    matCats: ['wood', 'botanical', 'occult'],
    placeableKind: 'torch',
  },
  {
    category: 'gear',
    emoji: '🎒',
    count: 45,
    adjectives: ['Padded', 'Fur-Lined', 'Leather', 'Insulated', 'Ranger', 'Shadow', 'Copper-Mesh', 'Quilted', 'Tactical'],
    nouns: ['Hoodie Armor', 'Pelt Cloak', 'Travel Boots', 'Charm Talisman', 'Field Pack'],
    matCats: ['animal', 'fabric', 'occult'],
  },
  {
    category: 'tool',
    emoji: '🔧',
    count: 45,
    adjectives: ['Field', 'Improvised', 'Copper', 'Dynamo', 'Heavy', 'Precision', 'Ranger', 'Battery', 'Salvaged'],
    nouns: ['Recharge Cell', 'Hand Crank', 'Pickaxe', 'Snare Kit', 'Compass Mod'],
    matCats: ['tech', 'metal', 'stone'],
  },
];

function dedupeIngredients(raw: RecipeIngredient[]): RecipeIngredient[] {
  const map = new Map<string, number>();
  for (const ing of raw) {
    map.set(ing.materialId, (map.get(ing.materialId) ?? 0) + ing.count);
  }
  return Array.from(map.entries()).map(([materialId, count]) => ({ materialId, count }));
}

function buildRecipesCatalog(): CraftRecipe[] {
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
      description: 'Solid 3D pine barricade that blocks Watchers and Crawlers.',
      ingredients: [
        { materialId: pickMat('wood', 0), count: 3 },
        { materialId: pickMat('wood', 1), count: 1 },
      ],
      placeableKind: 'wall',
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
      description: 'Craftable 3D computer workstation connected to Google Chrome for live browsing & search inside the game.',
      ingredients: [
        { materialId: pickMat('tech', 0), count: 1 },
        { materialId: pickMat('metal', 0), count: 2 },
        { materialId: pickMat('wood', 0), count: 1 },
      ],
      placeableKind: 'computer',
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
  const groupTotals = BLUEPRINT_GROUPS.reduce((acc, g) => acc + g.count, 0);
  // Adjust last group count so total recipes === exactly 500
  const delta = 500 - (starterCount + groupTotals);

  for (let gIdx = 0; gIdx < BLUEPRINT_GROUPS.length; gIdx++) {
    const grp = BLUEPRINT_GROUPS[gIdx];
    const targetCount = gIdx === BLUEPRINT_GROUPS.length - 1 ? grp.count + delta : grp.count;

    for (let i = 0; i < targetCount; i++) {
      const adj = grp.adjectives[i % grp.adjectives.length];
      const noun = grp.nouns[Math.floor(i / grp.adjectives.length) % grp.nouns.length];
      const tier = ((i % 4) + 1) as 1 | 2 | 3 | 4;
      const serial = i + 1;
      const suffix = i >= grp.adjectives.length * grp.nouns.length ? ` Mk-${serial}` : '';
      const name = `${adj} ${noun}${suffix}`;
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

      // Determine exact functional behavior per category & noun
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

      if (grp.category === 'water') {
        if (noun.includes('Purifier') || noun.includes('Filter')) {
          placeableKind = 'purifier';
          isPurifier = true;
          emoji = '💧';
        } else {
          placeableKind = 'fountain';
          emoji = '⛲';
        }
      } else if (grp.category === 'weapon') {
        const ranged = noun.includes('Bow') || noun.includes('Slingshot');
        weaponDamage = tier + (ranged ? 1 : 2);
        weaponRange = ranged ? 7.5 + tier * 0.8 : 3.2 + tier * 0.35;
      } else if (grp.category === 'food') {
        if (noun.includes('Broth')) {
          restoreThirst = 25 + tier * 10;
          restoreHunger = 18 + tier * 5;
          restoreSanity = 10 + tier * 4;
        } else {
          restoreHunger = 28 + tier * 12;
          restoreEnergy = 12 + tier * 5;
          if (tier >= 2) healHp = 1;
        }
      } else if (grp.category === 'gear') {
        restoreSanity = 18 + tier * 5;
        restoreEnergy = 20 + tier * 6;
        if (noun.includes('Boots')) speedBoostSec = 8 + tier * 2;
      } else if (grp.category === 'tool') {
        batteryBoost = 35 + tier * 15;
        restoreEnergy = 15;
      } else if (grp.category === 'torch' && noun.includes('Bonfire')) {
        placeableKind = 'campfire';
      }

      list.push({
        id,
        name,
        category: grp.category,
        tier,
        ingredients,
        emoji,
        description: buildRecipeDescription(grp.category, tier, noun, isPurifier),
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
      });
    }
  }

  return list;
}

function buildRecipeDescription(
  cat: RecipeCategory,
  tier: number,
  noun: string,
  isPurifier?: boolean,
): string {
  if (cat === 'water') {
    return isPurifier
      ? `Tier ${tier} purifier module — attach to any river fountain to cleanse waterborne poison.`
      : `Tier ${tier} ${noun.toLowerCase()} — place near the river to draw running water.`;
  }
  if (cat === 'wall') return `Tier ${tier} structural fortification that blocks pursuing forest horrors.`;
  if (cat === 'chest') return `Tier ${tier} lockable chest holding survival materials and crafted gear.`;
  if (cat === 'weapon') return `Tier ${tier} hunting weapon effective against bunnies, wildlife, and lurkers.`;
  if (cat === 'food') return `Tier ${tier} camp provision restoring vitality, hunger, and sanity.`;
  if (cat === 'trap') return `Tier ${tier} ground trap that snares passing prey and enemies.`;
  if (cat === 'torch') return `Tier ${tier} night-ward light pushing darkness back from your camp.`;
  if (cat === 'gear') return `Tier ${tier} survival equipment boosting endurance and steadying nerves.`;
  return `Tier ${tier} field gadget recharging batteries and camp tools.`;
}

export const RECIPES_CATALOG: CraftRecipe[] = buildRecipesCatalog();

export const RECIPES_BY_ID: Map<string, CraftRecipe> = new Map(
  RECIPES_CATALOG.map((r) => [r.id, r]),
);
