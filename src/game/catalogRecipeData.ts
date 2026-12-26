import type { MaterialCategory, RecipeCategory, StructureKind } from './types';

export interface BlueprintGroupConfig {
  category: RecipeCategory;
  emoji: string;
  count: number;
  prefixes: string[];
  modifiers: string[];
  nouns: string[];
  matCats: [MaterialCategory, MaterialCategory, MaterialCategory?];
  placeableKind?: StructureKind;
  isPurifier?: boolean;
}

/**
 * Rich 3-axis combinatorial blueprint pools producing exactly 50,000 distinct,
 * natural-sounding craftable recipes (including 14,000 foods and 10,000 medical items).
 *
 * Counts below are added to the handcrafted starter recipes inside catalogRecipes.ts:
 *   starter counts: weapon(1), wall(4), chest(1), water(2), food(1), trap(1),
 *                   torch(1), power(6), gear(0), tool(14), medical(9) = 40 starters.
 *   Target category totals:
 *     food:    14,000 (1 + 13,999)
 *     medical: 10,000 (9 +  9,991)
 *     weapon:   4,000 (1 +  3,999)
 *     wall:     4,000 (4 +  3,996)
 *     water:    3,500 (2 +  3,498)
 *     power:    2,500 (6 +  2,494)
 *     trap:     2,500 (1 +  2,499)
 *     chest:    2,000 (1 +  1,999)
 *     torch:    2,000 (1 +  1,999)
 *     gear:     2,750 (0 +  2,750)
 *     tool:     2,750 (14 + 2,736)
 *   Total: 50,000 exact!
 */
export const MASS_BLUEPRINT_GROUPS: BlueprintGroupConfig[] = [
  {
    category: 'food',
    emoji: '🍖',
    count: 13999,
    prefixes: [
      'Roasted', 'Smoked', 'Grilled', 'Braised', 'Campfire', 'Wood-Fired', 'Slow-Cooked',
      'Pan-Seared', 'Baked', 'Steamed', 'Stir-Fried', 'Charred', 'Honey-Glazed', 'Crispy',
      'Spiced', 'Savory', 'Creamy', 'Golden', 'Stuffed', 'Wild-Harvest', 'Home-Style',
      'Artisan', 'Peppered', 'Hearty', 'Chilled',
    ],
    modifiers: [
      'Garlic-Herb', 'Maple', 'Smoky Hickory', 'Lemon-Thyme', 'Wild Berry', 'Truffle',
      'Chili-Lime', 'Ginger-Soy', 'Rosemary', 'Black-Pepper', 'Honey-Mustard', 'Mushroom',
      'Forest-Sage', 'Cheddar', 'Butter-Basted', 'Coconut-Curry', 'Teriyaki', 'Barbecue',
      'Alpine', 'Camp-Ration', 'Sesame', 'Cinnamon', 'Herb-Crusted', 'Saffron',
    ],
    nouns: [
      'Venison Steak', 'Bunny Roast', 'Jerky Strips', 'Herb Broth', 'Fungi Skewer',
      'Ration Pack', 'Bone Soup', 'Trail Biscuit', 'Hearty Stew', 'Ramen Bowl',
      'Flatbread Wrap', 'Pot Pie', 'Taco Plate', 'Burger Patty', 'Sandwich Melt',
      'Rice Bowl', 'Pasta Dish', 'Curry Bowl', 'Grilled Kebab', 'Salmon Fillet',
      'Dumpling Pack', 'Pancake Stack', 'Oatmeal Porridge', 'Berry Cobbler',
      'Nut Granola', 'Herbal Tea', 'Espresso Brew', 'Electrolyte Smoothie',
    ],
    matCats: ['animal', 'botanical', 'fungi'],
  },
  {
    category: 'medical',
    emoji: '🩺',
    count: 9991,
    prefixes: [
      'Sterile', 'Field-Grade', 'Emergency', 'Hospital-Grade', 'Tactical', 'Surgical',
      'Trauma', 'Antiseptic', 'Cryo-Sealed', 'Rapid-Acting', 'Reinforced', 'Portable',
      'Clinical', 'Pediatric', 'High-Potency', 'Biocompatible', 'Compression', 'Vacuum-Sealed',
      'Combat', 'Hydrogel', 'Micro-Dosed', 'Dual-Stage',
    ],
    modifiers: [
      'Hemostatic', 'Antibiotic', 'Pain-Relief', 'Coagulating', 'Saline-Buffered', 'Electrolyte',
      'Anti-Inflammatory', 'Burn-Cooling', 'Antifungal', 'Antiviral', 'Antivenom', 'Cardiac',
      'Respiratory', 'Neuro-Calm', 'Bone-Setting', 'Tissue-Repair', 'Hypoallergenic', 'Herbal',
      'Oxygenated', 'Thermal-Shield',
    ],
    nouns: [
      'Trauma Bandage', 'Gauze Roll', 'Tourniquet Strap', 'Wound Dressing', 'Splint Brace',
      'Orthopedic Cast', 'Blood Plasma Bag', 'IV Saline Drip', 'Field Medkit', 'Suture Kit',
      'Surgical Stapler', 'Adrenaline Injector', 'Antibiotic Vial', 'Painkiller Tablets',
      'Burn Gel Pack', 'Antiseptic Wash', 'Herbal Poultice', 'Prosthetic Joint',
      'Defibrillator Pads', 'Airway Tube', 'Oxygen Canister', 'Diagnostic Scanner',
      'Chest Seal Patch', 'Cold Compress', 'Eye Rinse Bottle', 'Recovery Serum',
    ],
    matCats: ['fabric', 'botanical', 'tech'],
  },
  {
    category: 'weapon',
    emoji: '🗡️',
    count: 3999,
    prefixes: [
      'Crude', 'Flint-Tipped', 'Sharpened', 'Hunter', 'Barbed', 'Ironwood', 'Forged',
      'Silvered', 'Bloodmoon', 'Obsidian', 'Static-Edge', 'Reinforced', 'Shadow',
      'Serrated', 'Tungsten', 'Brimstone',
    ],
    modifiers: [
      'Lightweight', 'Balanced', 'Heavy', 'Tempered', 'Runed', 'Scoped', 'Quick-Draw',
      'Carbon', 'Bone-Grip', 'Copper-Wrapped', 'Frost-Edged', 'Ashwood', 'Steel-Core',
      'Tactical', 'Precision', 'Warden',
    ],
    nouns: [
      'Hunting Spear', 'Skinning Knife', 'Field Hatchet', 'Recurve Bow', 'Slingshot',
      'Machete', 'Harpoon', 'Crossbow', 'Tomahawk', 'Cleaver', 'War Club', 'Pike',
      'Bolo Blade', 'Kukri', 'Halberd', 'Hunting Dagger',
    ],
    matCats: ['wood', 'stone', 'animal'],
  },
  {
    category: 'wall',
    emoji: '🧱',
    count: 3996,
    prefixes: [
      'Timber', 'Spiked', 'Palisade', 'Stone-Core', 'Iron-Braced', 'Cabin', 'Fortified',
      'Warded', 'Heavy', 'Log', 'Plank', 'Basalt', 'Watchtower', 'Reinforced', 'Steel-Plated',
      'Bunker',
    ],
    modifiers: [
      'Oak', 'Pine', 'Cedar', 'Granite', 'Slate', 'Riveted', 'Insulated', 'Weatherproof',
      'Mortared', 'Cross-Braced', 'Double-Thick', 'Modular', 'Anchored', 'Ironwood',
      'Concrete', 'Composite',
    ],
    nouns: [
      'Defensive Wall', 'Upper Floor Deck', 'Multi-Floor Stairs', 'Support Pillar',
      'Barricade', 'Stockade', 'Bastion Wall', 'Rampart', 'Parapet Wall', 'Cabin Floor',
      'Loft Deck', 'Spiral Stairs', 'Load Pillar', 'Gate Wall', 'Foundation Slab',
      'Guard Partition',
    ],
    matCats: ['wood', 'stone', 'metal'],
    placeableKind: 'wall',
  },
  {
    category: 'water',
    emoji: '⛲',
    count: 3498,
    prefixes: [
      'Stone', 'River-Fed', 'Bamboo', 'Copper-Piped', 'Gravity', 'Slate', 'Charcoal',
      'Ceramic', 'Relay', 'Cistern', 'UV-Mesh', 'Artesian', 'Mineral', 'Distilled', 'Solar',
    ],
    modifiers: [
      'Dual-Stage', 'Carbon', 'Quartz', 'Bio-Sand', 'Pressurized', 'Insulated', 'Flow-Metered',
      'Clear-Stream', 'Mountain', 'Silver-Ion', 'Fine-Mesh', 'Thermal', 'Reinforced',
      'Micro-Pore', 'High-Flow', 'Pure-Spring',
    ],
    nouns: [
      'Water Fountain', 'River Pump', 'Water Purifier', 'Filter Cartridge', 'Spring Trough',
      'Siphon Well', 'Hydro Purifier', 'Cleanse Basin', 'Canteen Filter', 'Dew Collector',
      'Rain Barrel', 'Desalinator', 'Boiler Filter', 'Aqua Condenser', 'Spring Tap',
    ],
    matCats: ['water', 'stone', 'tech'],
  },
  {
    category: 'power',
    emoji: '⚡',
    count: 2494,
    prefixes: [
      'Portable', 'Diesel', 'Halogen', 'Flood', 'Copper', 'Industrial', 'Surge',
      'Arc', 'LED', 'Bunker', 'Studio', 'Heavy-Duty', 'Solar', 'Compact',
    ],
    modifiers: [
      'High-Output', 'Low-Noise', 'Shielded', 'Weather-Sealed', 'Dual-Voltage', 'Braided',
      'Grounded', 'High-Lumen', 'Warm-Beam', 'Cool-White', 'Long-Range', 'Reinforced',
      'Silent-Run', 'Heavy-Gauge',
    ],
    nouns: [
      'Floodlight', 'Yard Light Pole', 'Ceiling Lamp', 'Power Generator', 'Wire Spool',
      'Halogen Lamp', 'Work Beacon', 'Area Spotlight', 'Fuel Generator', 'Conduit Wire',
      'Wall Sconce', 'Perimeter Lamp', 'Relay Lamp',
    ],
    matCats: ['tech', 'metal', 'stone'],
  },
  {
    category: 'trap',
    emoji: '🪤',
    count: 2499,
    prefixes: [
      'Snare', 'Spring', 'Bear', 'Wire', 'Pit', 'Spiked', 'Tripwire', 'Thorn',
      'Acoustic', 'Shock', 'Razor', 'Weighted', 'Snap', 'Camo',
    ],
    modifiers: [
      'Iron-Jaw', 'Tension', 'Serrated', 'Concealed', 'Silent', 'Heavy-Coil', 'Barbed',
      'Dual-Catch', 'Quick-Set', 'Alarmed', 'Forest', 'Reinforced', 'Trigger', 'Steel-Cable',
    ],
    nouns: [
      'Bunny Snare', 'Hound Trap', 'Jaw Trap', 'Flare Rig', 'Spike Snare', 'Deadfall',
      'Caltrop Mat', 'Alarm Wire', 'Net Trap', 'Claw Clamp', 'Snare Loop', 'Choke Wire',
      'Pit Grate',
    ],
    matCats: ['fabric', 'metal', 'wood'],
    placeableKind: 'trap',
  },
  {
    category: 'chest',
    emoji: '🧰',
    count: 1999,
    prefixes: [
      'Pine', 'Oak', 'Padlocked', 'Ironbound', 'Cabin', 'Ranger', 'Reinforced', 'Camo',
      'Heavy', 'Watertight', 'Steel', 'Field', 'Hidden',
    ],
    modifiers: [
      'Bolted', 'Double-Lock', 'Weatherproof', 'Lined', 'Fire-Safe', 'Compact', 'Wide',
      'Corner-Braced', 'Rustproof', 'Deep', 'Partitioned', 'Sealed', 'Anchored',
    ],
    nouns: [
      'Supply Chest', 'Hunt Locker', 'Gear Trunk', 'Stash Crate', 'Vault Chest',
      'Ammo Box', 'Cache Case', 'Footlocker', 'Ration Crate', 'Tool Chest', 'Med Locker',
      'Cargo Box',
    ],
    matCats: ['wood', 'metal', 'fabric'],
    placeableKind: 'chest',
  },
  {
    category: 'torch',
    emoji: '🔥',
    count: 1999,
    prefixes: [
      'Resin', 'Signal', 'Guard', 'Iron', 'Brazier', 'Campfire', 'Warded', 'Beacon',
      'Sulfur', 'Lantern', 'Eclipse', 'Amber', 'Hollow',
    ],
    modifiers: [
      'Long-Burn', 'Windproof', 'Smokeless', 'Tall-Stake', 'Oil-Soaked', 'Pine-Pitch',
      'Spiked', 'Copper-Cap', 'Scented', 'Radiant', 'Safe-Ring', 'Tripod', 'Heavy',
    ],
    nouns: [
      'Torch Post', 'Sconce', 'Bonfire Pit', 'Night Beacon', 'Flare Stand', 'Oil Lamp',
      'Brazier Post', 'Ward Flame', 'Campfire Ring', 'Signal Torch', 'Path Lantern',
      'Fire Bowl',
    ],
    matCats: ['wood', 'botanical', 'occult'],
    placeableKind: 'torch',
  },
  {
    category: 'gear',
    emoji: '🎒',
    count: 2750,
    prefixes: [
      'Padded', 'Fur-Lined', 'Leather', 'Insulated', 'Ranger', 'Shadow', 'Copper-Mesh',
      'Quilted', 'Tactical', 'Kevlar', 'Woolen', 'Waxed', 'Thermal', 'Reinforced',
    ],
    modifiers: [
      'Waterproof', 'Breathable', 'Alpine', 'Stealth', 'Heavy-Duty', 'Layered', 'Field',
      'Lightweight', 'Stitched', 'Armored', 'Windbreak', 'Camo', 'Arctic', 'Expedition',
    ],
    nouns: [
      'Hoodie Armor', 'Pelt Cloak', 'Travel Boots', 'Charm Talisman', 'Field Pack',
      'Trench Coat', 'Gaiters', 'Rucksack', 'Thermal Vest', 'Utility Belt', 'Glove Pair',
      'Snow Jacket', 'Scout Hood', 'Shin Guards', 'Knee Pads',
    ],
    matCats: ['animal', 'fabric', 'occult'],
  },
  {
    category: 'tool',
    emoji: '🔧',
    count: 2736,
    prefixes: [
      'Field', 'Improvised', 'Copper', 'Dynamo', 'Heavy', 'Precision', 'Ranger',
      'Battery', 'Salvaged', 'Optic', 'Solar', 'Micro', 'Rugged', 'Industrial',
    ],
    modifiers: [
      'Calibrated', 'Weatherproof', 'Multi-Head', 'Compact', 'Insulated', 'Digital',
      'High-Torque', 'Folding', 'Magnetic', 'Rechargeable', 'Dual-Cell', 'Laser',
      'Reinforced', 'Portable',
    ],
    nouns: [
      'Recharge Cell', 'Hand Crank', 'Pickaxe', 'Snare Kit', 'Compass Mod', 'Multitool',
      'Signal Tuner', 'Pry Bar', 'Wrench Set', 'Saw Blade', 'Wire Cutter', 'Radio Unit',
      'Headlamp Rig', 'GPS Module', 'Battery Bank',
    ],
    matCats: ['tech', 'metal', 'stone'],
  },
];

export function pickFoodEmoji(noun: string): string {
  const n = noun.toLowerCase();
  if (n.includes('soup') || n.includes('broth') || n.includes('stew') || n.includes('ramen') || n.includes('curry')) return '🍲';
  if (n.includes('tea') || n.includes('espresso') || n.includes('brew')) return '☕';
  if (n.includes('smoothie')) return '🥤';
  if (n.includes('steak') || n.includes('roast') || n.includes('jerky')) return '🥩';
  if (n.includes('salmon')) return '🐟';
  if (n.includes('taco')) return '🌮';
  if (n.includes('burger')) return '🍔';
  if (n.includes('sandwich') || n.includes('wrap')) return '🥪';
  if (n.includes('pie') || n.includes('cobbler')) return '🥧';
  if (n.includes('pancake')) return '🥞';
  if (n.includes('pasta')) return '🍝';
  if (n.includes('rice')) return '🍚';
  if (n.includes('dumpling')) return '🥟';
  if (n.includes('skewer') || n.includes('kebab')) return '🍢';
  if (n.includes('biscuit') || n.includes('granola') || n.includes('oatmeal')) return '🥣';
  return '🍖';
}

export function pickMedicalEmoji(noun: string): string {
  const n = noun.toLowerCase();
  if (n.includes('bandage') || n.includes('gauze') || n.includes('dressing') || n.includes('patch') || n.includes('tourniquet')) return '🩹';
  if (n.includes('splint') || n.includes('cast') || n.includes('brace')) return '🦴';
  if (n.includes('blood') || n.includes('plasma') || n.includes('iv')) return '🩸';
  if (n.includes('medkit')) return '🧰';
  if (n.includes('suture') || n.includes('stapler')) return '🪡';
  if (n.includes('adrenaline') || n.includes('serum') || n.includes('vial')) return '💉';
  if (n.includes('tablet')) return '💊';
  if (n.includes('prosthetic')) return '🦾';
  if (n.includes('defibrillator')) return '⚡';
  if (n.includes('poultice')) return '🌿';
  if (n.includes('cold') || n.includes('burn')) return '🧊';
  if (n.includes('oxygen') || n.includes('airway')) return '🫁';
  if (n.includes('diagnostic')) return '🩺';
  return '⚕️';
}

export function mapMedicalNounToTool(noun: string): {
  medicalTool: 'bandage' | 'splint' | 'blood_bag' | 'defibrillator' | 'heal_dart' | 'adrenaline' | 'medkit' | 'stitch_kit' | 'prosthetic_leg';
  selfUsable: boolean;
} {
  const n = noun.toLowerCase();
  if (n.includes('splint') || n.includes('cast') || n.includes('brace')) {
    return { medicalTool: 'splint', selfUsable: true };
  }
  if (n.includes('blood') || n.includes('plasma') || n.includes('iv')) {
    return { medicalTool: 'blood_bag', selfUsable: true };
  }
  if (n.includes('defibrillator')) {
    return { medicalTool: 'defibrillator', selfUsable: false };
  }
  if (n.includes('adrenaline')) {
    return { medicalTool: 'adrenaline', selfUsable: false };
  }
  if (n.includes('suture') || n.includes('stapler')) {
    return { medicalTool: 'stitch_kit', selfUsable: false };
  }
  if (n.includes('prosthetic')) {
    return { medicalTool: 'prosthetic_leg', selfUsable: true };
  }
  if (n.includes('medkit') || n.includes('recovery') || n.includes('antibiotic') || n.includes('serum') || n.includes('oxygen') || n.includes('diagnostic')) {
    return { medicalTool: 'medkit', selfUsable: true };
  }
  return { medicalTool: 'bandage', selfUsable: true };
}
