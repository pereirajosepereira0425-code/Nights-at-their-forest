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
    count: 115,
    adjectives: ['Crude', 'Flint-Tipped', 'Sharpened', 'Hunter', 'Barbed', 'Ironwood', 'Forged', 'Silvered', 'Bloodmoon', 'Obsidian', 'Static-Edge', 'Reinforced', 'Shadow', 'Serrated', 'Tungsten', 'Brimstone', 'Wraith'],
    nouns: ['Hunting Spear', 'Skinning Knife', 'Field Hatchet', 'Recurve Bow', 'Slingshot', 'Machete', 'Harpoon', 'Crossbow'],
    matCats: ['wood', 'stone', 'animal'],
  },
  {
    category: 'wall',
    emoji: '🧱',
    count: 120,
    adjectives: ['Timber', 'Spiked', 'Palisade', 'Stone-Core', 'Iron-Braced', 'Cabin', 'Fortified', 'Warded', 'Heavy', 'Log', 'Plank', 'Basalt', 'Watchtower', 'Reinforced', 'Steel-Plated', 'Masonry', 'Bunker'],
    nouns: ['Defensive Wall', 'Upper Floor Deck', 'Multi-Floor Stairs', 'Support Pillar', 'Barricade', 'Stockade', 'Bastion Wall', 'Rampart'],
    matCats: ['wood', 'stone', 'metal'],
    placeableKind: 'wall',
  },
  {
    category: 'chest',
    emoji: '🧰',
    count: 85,
    adjectives: ['Pine', 'Oak', 'Padlocked', 'Ironbound', 'Cabin', 'Ranger', 'Reinforced', 'Camo', 'Heavy', 'Watertight', 'Steel', 'Field', 'Hidden'],
    nouns: ['Supply Chest', 'Hunt Locker', 'Gear Trunk', 'Stash Crate', 'Vault Chest', 'Ammo Box', 'Cache Case'],
    matCats: ['wood', 'metal', 'fabric'],
    placeableKind: 'chest',
  },
  {
    category: 'water',
    emoji: '⛲',
    count: 100,
    adjectives: ['Stone', 'River-Fed', 'Bamboo', 'Copper-Piped', 'Gravity', 'Slate', 'Charcoal', 'Ceramic', 'Relay', 'Cistern', 'UV-Mesh', 'Artesian', 'Mineral', 'Distilled', 'Solar'],
    nouns: ['Water Fountain', 'River Pump', 'Water Purifier', 'Filter Cartridge', 'Spring Trough', 'Siphon Well', 'Hydro Purifier', 'Cleanse Basin'],
    matCats: ['water', 'stone', 'tech'],
  },
  {
    category: 'food',
    emoji: '🍖',
    count: 135,
    adjectives: ['Roasted', 'Smoked', 'Herbal', 'Campfire', 'Spiced', 'Honey-Glazed', 'Forest', 'Hunter', 'Charred', 'Warm', 'Salted', 'Savory', 'Cured', 'Night-Stew', 'Golden', 'Trail', 'Peppered', 'Woodland', 'Braised', 'Wild'],
    nouns: ['Bunny Roast', 'Jerky Strips', 'Herb Broth', 'Fungi Skewer', 'Ration Pack', 'Bone Soup', 'Trail Biscuit', 'Venison Stew'],
    matCats: ['animal', 'botanical', 'fungi'],
  },
  {
    category: 'trap',
    emoji: '🪤',
    count: 90,
    adjectives: ['Snare', 'Spring', 'Bear', 'Wire', 'Pit', 'Spiked', 'Tripwire', 'Thorn', 'Acoustic', 'Shock', 'Razor', 'Weighted', 'Snap'],
    nouns: ['Bunny Snare', 'Hound Trap', 'Jaw Trap', 'Flare Rig', 'Spike Snare', 'Deadfall', 'Caltrop Mat', 'Alarm Wire'],
    matCats: ['fabric', 'metal', 'wood'],
    placeableKind: 'trap',
  },
  {
    category: 'torch',
    emoji: '🔥',
    count: 90,
    adjectives: ['Resin', 'Signal', 'Guard', 'Iron', 'Brazier', 'Campfire', 'Warded', 'Beacon', 'Sulfur', 'Lantern', 'Eclipse', 'Amber', 'Hollow'],
    nouns: ['Torch Post', 'Sconce', 'Bonfire Pit', 'Night Beacon', 'Flare Stand', 'Oil Lamp', 'Brazier Post', 'Ward Flame'],
    matCats: ['wood', 'botanical', 'occult'],
    placeableKind: 'torch',
  },
  {
    category: 'power',
    emoji: '⚡',
    count: 65,
    adjectives: ['Portable', 'Diesel', 'Halogen', 'Flood', 'Copper', 'Industrial', 'Surge', 'Arc', 'LED', 'Bunker', 'Studio', 'Heavy-Duty'],
    nouns: ['Floodlight', 'Yard Light Pole', 'Ceiling Lamp', 'Power Generator', 'Wire Spool', 'Halogen Lamp'],
    matCats: ['tech', 'metal', 'stone'],
  },
  {
    category: 'gear',
    emoji: '🎒',
    count: 85,
    adjectives: ['Padded', 'Fur-Lined', 'Leather', 'Insulated', 'Ranger', 'Shadow', 'Copper-Mesh', 'Quilted', 'Tactical', 'Kevlar', 'Woolen', 'Waxed', 'Thermal'],
    nouns: ['Hoodie Armor', 'Pelt Cloak', 'Travel Boots', 'Charm Talisman', 'Field Pack', 'Trench Coat', 'Gaiters'],
    matCats: ['animal', 'fabric', 'occult'],
  },
  {
    category: 'tool',
    emoji: '🔧',
    count: 85,
    adjectives: ['Field', 'Improvised', 'Copper', 'Dynamo', 'Heavy', 'Precision', 'Ranger', 'Battery', 'Salvaged', 'Optic', 'Solar', 'Micro', 'Rugged'],
    nouns: ['Recharge Cell', 'Hand Crank', 'Pickaxe', 'Snare Kit', 'Compass Mod', 'Multitool', 'Signal Tuner'],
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
  const groupTotals = BLUEPRINT_GROUPS.reduce((acc, g) => acc + g.count, 0);
  // Adjust last group count so total recipes === exactly 1000
  const delta = 1000 - (starterCount + groupTotals);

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

      if (grp.category === 'water') {
        if (noun.includes('Purifier') || noun.includes('Filter')) {
          placeableKind = 'purifier';
          isPurifier = true;
          emoji = '💧';
        } else {
          placeableKind = 'fountain';
          emoji = '⛲';
        }
      } else if (grp.category === 'wall') {
        if (noun.includes('Floor')) {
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
        description: buildRecipeDescription(grp.category, tier, noun, isPurifier, placeableKind, isWireTool),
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
  placeableKind?: StructureKind,
  isWireTool?: boolean,
): string {
  if (cat === 'water') {
    return isPurifier
      ? `Tier ${tier} purifier module — attach to any river fountain to cleanse waterborne poison.`
      : `Tier ${tier} ${noun.toLowerCase()} — place near the river to draw running water.`;
  }
  if (cat === 'wall') {
    if (placeableKind === 'floor') return `Tier ${tier} walkable floor / ceiling deck for 2-floor and taller buildings.`;
    if (placeableKind === 'stairs') return `Tier ${tier} multi-story staircase (+3m climb) connecting upper floors.`;
    if (placeableKind === 'pillar') return `Tier ${tier} load-bearing vertical column for 2+ story cabins.`;
    return `Tier ${tier} structural fortification that blocks pursuing forest horrors.`;
  }
  if (cat === 'power') {
    if (isWireTool) return `Tier ${tier} insulated power wire — connects placed lights to your crafted generators.`;
    if (placeableKind === 'generator') return `Tier ${tier} camp generator powering up to ${tier >= 3 ? 20 : 8} wired lights.`;
    return `Tier ${tier} electric light fixture — wire to a generator to illuminate rooms and repel horrors.`;
  }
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
