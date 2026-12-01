import type { MaterialCategory, MaterialDef } from './types';

interface CategorySpec {
  category: MaterialCategory;
  emoji: string;
  color: string;
  prefixes: string[];
  bases: string[];
}

const CATEGORY_SPECS: CategorySpec[] = [
  {
    category: 'wood',
    emoji: '🪵',
    color: '#b45309',
    prefixes: ['Pine', 'Cedar', 'Blackwood', 'Birch', 'Charred', 'Silver', 'Ironbark', 'Mossy', 'Petrified', 'Elder', 'Redwood', 'Spruce', 'Ashwood', 'Hemlock', 'Blightwood'],
    bases: ['Log', 'Branch', 'Heartwood'],
  },
  {
    category: 'stone',
    emoji: '🪨',
    color: '#94a3b8',
    prefixes: ['Granite', 'Flint', 'Basalt', 'Quartz', 'Slate', 'Obsidian', 'Limestone', 'Shale', 'Riverstone', 'Moonstone', 'Pumice', 'Sandstone', 'Marble', 'Onyx', 'Brimstone'],
    bases: ['Shard', 'Slab', 'Gravel'],
  },
  {
    category: 'metal',
    emoji: '⚙️',
    color: '#60a5fa',
    prefixes: ['Scrap', 'Rusted', 'Bog-Iron', 'Copper', 'Tin', 'Steel', 'Galvanized', 'Cobalt', 'Titanium', 'Forged', 'Bronze', 'Tungsten', 'Nickel', 'Brass', 'Mithril'],
    bases: ['Ingot', 'Bolt', 'Plate'],
  },
  {
    category: 'botanical',
    emoji: '🌿',
    color: '#4ade80',
    prefixes: ['Wild', 'Pine', 'Bitter', 'Silverleaf', 'Sunroot', 'Shadowmoss', 'Thorn', 'Sage', 'Fern', 'Yarrow', 'Nettle', 'Hemlock-Herb', 'Moonpetal', 'Clover', 'Bramble'],
    bases: ['Leaf', 'Resin', 'Fiber'],
  },
  {
    category: 'fungi',
    emoji: '🍄',
    color: '#2dd4bf',
    prefixes: ['Glowcap', 'Bloodcap', 'Spore', 'Nightshade', 'Ghostgill', 'Ambercap', 'Cinder', 'Rotbark', 'Puffball', 'Frostcap', 'Duskcap', 'Venomgill', 'Lichen', 'Toadstool', 'Voidspore'],
    bases: ['Cap', 'Mycelium', 'Extract'],
  },
  {
    category: 'animal',
    emoji: '🐇',
    color: '#fca5a5',
    prefixes: ['Bunny', 'Forest-Fox', 'Wood-Stag', 'Crow', 'Boar', 'Wolf', 'Owl', 'Badger', 'Hare', 'Elk', 'Lynx', 'Bear', 'Raven', 'Moose', 'Wolverine'],
    bases: ['Pelt', 'Bone', 'Sinew'],
  },
  {
    category: 'water',
    emoji: '💧',
    color: '#38bdf8',
    prefixes: ['Spring', 'Silt', 'Glacial', 'Charcoal-Filtered', 'Dew', 'Creek', 'Mineral', 'Cistern', 'Clear', 'River', 'Rain', 'Well', 'Brine', 'Distilled', 'Artesian'],
    bases: ['Clay', 'Sand', 'Droplet'],
  },
  {
    category: 'fabric',
    emoji: '🧵',
    color: '#fde047',
    prefixes: ['Burlap', 'Canvas', 'Hemp', 'Wool', 'Waxed', 'Tanned', 'Braided', 'Tarred', 'Patched', 'Stitched', 'Linen', 'Flannel', 'Kevlar-Weave', 'Felt', 'Suede'],
    bases: ['Cloth', 'Rope', 'Strap'],
  },
  {
    category: 'occult',
    emoji: '🕯️',
    color: '#c084fc',
    prefixes: ['Watcher', 'Guest-666', 'Cursed', 'Hollow', 'Graveyard', 'Ritual', 'Hexed', 'Static', 'Ashen', 'Bloodmoon', 'Phantom', 'Runed', 'Wraith', 'Banshee', 'Eclipse'],
    bases: ['Sigil', 'Wax', 'Dust'],
  },
  {
    category: 'tech',
    emoji: '🔋',
    color: '#22d3ee',
    prefixes: ['Radio', 'Copper-Coil', 'Carbon', 'Battery', 'Sensor', 'Fuse', 'Valve', 'Pump', 'Solar', 'Relay', 'Microchip', 'Capacitor', 'Optic', 'Transistor', 'Dynamo'],
    bases: ['Cell', 'Wire', 'Circuit'],
  },
];

function buildMaterialsCatalog(): MaterialDef[] {
  const list: MaterialDef[] = [];
  for (const spec of CATEGORY_SPECS) {
    for (let pIdx = 0; pIdx < spec.prefixes.length; pIdx++) {
      const prefix = spec.prefixes[pIdx];
      for (let bIdx = 0; bIdx < spec.bases.length; bIdx++) {
        const base = spec.bases[bIdx];
        const tier = (pIdx < 3 ? 1 : pIdx < 6 ? 2 : pIdx < 10 ? 3 : 4) as 1 | 2 | 3 | 4;
        const id = `mat_${spec.category}_${prefix.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${base.toLowerCase()}`;
        list.push({
          id,
          name: `${prefix} ${base}`,
          category: spec.category,
          tier,
          color: spec.color,
          emoji: spec.emoji,
          description: `Tier ${tier} ${spec.category} survival material harvested in Pinewood Sector 4.`,
        });
      }
    }
  }
  return list;
}

export const MATERIALS_CATALOG: MaterialDef[] = buildMaterialsCatalog();

export const MATERIALS_BY_ID: Map<string, MaterialDef> = new Map(
  MATERIALS_CATALOG.map((m) => [m.id, m]),
);

export const MATERIALS_BY_CATEGORY: Record<MaterialCategory, MaterialDef[]> = {
  wood: MATERIALS_CATALOG.filter((m) => m.category === 'wood'),
  stone: MATERIALS_CATALOG.filter((m) => m.category === 'stone'),
  metal: MATERIALS_CATALOG.filter((m) => m.category === 'metal'),
  botanical: MATERIALS_CATALOG.filter((m) => m.category === 'botanical'),
  fungi: MATERIALS_CATALOG.filter((m) => m.category === 'fungi'),
  animal: MATERIALS_CATALOG.filter((m) => m.category === 'animal'),
  water: MATERIALS_CATALOG.filter((m) => m.category === 'water'),
  fabric: MATERIALS_CATALOG.filter((m) => m.category === 'fabric'),
  occult: MATERIALS_CATALOG.filter((m) => m.category === 'occult'),
  tech: MATERIALS_CATALOG.filter((m) => m.category === 'tech'),
};
