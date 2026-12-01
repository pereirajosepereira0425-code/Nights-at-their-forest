import type { ComputerSetupTier } from './types';

export interface PcSetupProfile {
  recipeId: string;
  tier: ComputerSetupTier;
  badge: string;
  title: string;
  cpu: string;
  ram: string;
  gpu: string;
  storage: string;
  network: string;
  display: string;
  accentHex: string;
  deskStyle: 'cardboard' | 'crate' | 'wood' | 'office' | 'gamer' | 'streamer' | 'luxury_gold' | 'diamond' | 'cockpit';
  isCrt?: boolean;
  monitorCount: number;
}

export const DEAD_TIMBER_APP_URL =
  'https://ai.studio/apps/45b38a1e-2da3-43b3-b944-f64206ea706b?fullscreenApplet=true';

export const PC_SETUP_PROFILES: Record<string, PcSetupProfile> = {
  rec_pc_cardboard_crt: {
    recipeId: 'rec_pc_cardboard_crt',
    tier: 'poor',
    badge: '💸 DIRT POOR',
    title: 'Cardboard Box & Broken CRT',
    cpu: 'Pentium II 266MHz (Overheating)',
    ram: '128 MB SDRAM',
    gpu: '3dfx Voodoo2 (4 MB)',
    storage: '4 GB Clicking HDD',
    network: '56k Dial-Up Modem',
    display: '14" Flickering Beige CRT',
    accentHex: '#d97706',
    deskStyle: 'cardboard',
    isCrt: true,
    monitorCount: 1,
  },
  rec_pc_milk_crate_netbook: {
    recipeId: 'rec_pc_milk_crate_netbook',
    tier: 'poor',
    badge: '💸 POOR SETUP',
    title: 'Milk-Crate Cracked Netbook',
    cpu: 'Intel Atom N270 1.6GHz',
    ram: '512 MB DDR2',
    gpu: 'Integrated Potato GMA 950',
    storage: '16 GB SD Card',
    network: '1-Bar Neighbor Wi-Fi',
    display: '10" Cracked Netbook LCD',
    accentHex: '#ea580c',
    deskStyle: 'crate',
    isCrt: true,
    monitorCount: 1,
  },
  rec_starter_chrome_computer: {
    recipeId: 'rec_starter_chrome_computer',
    tier: 'budget',
    badge: '🪵 SURVIVOR RIG',
    title: 'Google Chrome Field Terminal',
    cpu: 'Pinewood Field Core i3',
    ram: '8 GB DDR4',
    gpu: 'Forest-Cooled Integrated UHD',
    storage: '256 GB Camp SSD',
    network: 'Ranger Dish 25 Mbps',
    display: '21" Slate Field Monitor',
    accentHex: '#38bdf8',
    deskStyle: 'wood',
    monitorCount: 1,
  },
  rec_pc_office_cube: {
    recipeId: 'rec_pc_office_cube',
    tier: 'budget',
    badge: '🗄️ BUDGET OFFICE',
    title: '2007 Beige Office Cube PC',
    cpu: 'Core 2 Duo E6600 2.4GHz',
    ram: '4 GB DDR2',
    gpu: 'Office Quadro NVS',
    storage: '160 GB Office HDD',
    network: 'Ethernet Cat-5',
    display: '19" 4:3 Office LCD',
    accentHex: '#94a3b8',
    deskStyle: 'office',
    monitorCount: 1,
  },
  rec_pc_dual_rgb_gamer: {
    recipeId: 'rec_pc_dual_rgb_gamer',
    tier: 'mid',
    badge: '🎮 MID-RANGE GAMER',
    title: 'Dual-Monitor RGB Gamer Desk',
    cpu: 'Ryzen 7 7800X3D',
    ram: '32 GB DDR5 RGB',
    gpu: 'GeForce RTX 4070 Super',
    storage: '2 TB NVMe SSD',
    network: 'Pinewood 1 Gbps Fiber',
    display: 'Dual 27" 165Hz Curved OLED',
    accentHex: '#a855f7',
    deskStyle: 'gamer',
    monitorCount: 2,
  },
  rec_pc_cybercafe_triple: {
    recipeId: 'rec_pc_cybercafe_triple',
    tier: 'mid',
    badge: '⚡ HIGH-END PRO',
    title: 'Triple-Screen Cybercafe Rig',
    cpu: 'Core i9-14900K Liquid',
    ram: '64 GB DDR5 6400MHz',
    gpu: 'GeForce RTX 4080 Super',
    storage: '4 TB Gen4 NVMe',
    network: '2.5 Gbps Low-Ping Link',
    display: 'Triple 32" 240Hz Surround',
    accentHex: '#22d3ee',
    deskStyle: 'gamer',
    monitorCount: 3,
  },
  rec_pc_streamer_studio: {
    recipeId: 'rec_pc_streamer_studio',
    tier: 'mid',
    badge: '🎙️ PRO STREAMER',
    title: 'Pro Streamer Podcast Battlestation',
    cpu: 'Threadripper Pro 32-Core',
    ram: '96 GB DDR5 Studio',
    gpu: 'Dual RTX 4090 Studio',
    storage: '8 TB RAID NVMe',
    network: '5 Gbps Dedicated Uplink',
    display: '49" Ultrawide + Vertical Chat',
    accentHex: '#ec4899',
    deskStyle: 'streamer',
    monitorCount: 3,
  },
  rec_pc_executive_glass: {
    recipeId: 'rec_pc_executive_glass',
    tier: 'rich',
    badge: '💼 RICH MOGUL',
    title: 'Executive Tempered-Glass Battlestation',
    cpu: 'Core Ultra 9 Extreme',
    ram: '128 GB ECC DDR5',
    gpu: 'GeForce RTX 5090 Founders',
    storage: '16 TB Gen5 NVMe',
    network: '10 Gbps Private Satellite',
    display: 'Triple 4K OLED Glass Wall',
    accentHex: '#34d399',
    deskStyle: 'luxury_gold',
    monitorCount: 3,
  },
  rec_pc_gold_ultrawide: {
    recipeId: 'rec_pc_gold_ultrawide',
    tier: 'filthy_rich',
    badge: '👑 FILTHY RICH',
    title: '24K Gold-Trimmed Triple Ultrawide Rig',
    cpu: 'Gold-IHS Xeon 64-Core Custom',
    ram: '256 GB 24K Gold-Plated DDR5',
    gpu: 'Dual Gold-Shroud RTX 5090 Ti',
    storage: '32 TB Enterprise Optane',
    network: '40 Gbps Private Orbital Fiber',
    display: '3x 57" 8K Curved Gold OLED',
    accentHex: '#facc15',
    deskStyle: 'luxury_gold',
    monitorCount: 3,
  },
  rec_pc_diamond_quantum: {
    recipeId: 'rec_pc_diamond_quantum',
    tier: 'filthy_rich',
    badge: '💎 BILLIONAIRE',
    title: 'Diamond-Plated Quantum Workstation',
    cpu: 'Cryo-Diamond Quantum Core (1024 Qubits)',
    ram: '1 TB Holographic Optical RAM',
    gpu: 'Quad Diamond-Cooled Tensor RTX',
    storage: '1 PB Crystal Matrix Array',
    network: '100 Gbps Laser Satellite',
    display: 'Panoramic 12K Crystal Holo-Arc',
    accentHex: '#67e8f9',
    deskStyle: 'diamond',
    monitorCount: 4,
  },
  rec_pc_orbital_trillionaire: {
    recipeId: 'rec_pc_orbital_trillionaire',
    tier: 'filthy_rich',
    badge: '🚀 TRILLIONAIRE',
    title: 'Zero-G Trillionaire Holo-Cockpit',
    cpu: 'Matrioshka Orbital Supercluster',
    ram: '16 TB Zero-Latency Quantum Pool',
    gpu: 'Infinite Photonic Ray-Engine',
    storage: 'Unlimited Cloud Vault',
    network: '1 Tbps Subspace Relay',
    display: '360° Zero-G Holo-Dome Pod',
    accentHex: '#f472b6',
    deskStyle: 'cockpit',
    monitorCount: 4,
  },
};

export function getPcSetupProfile(recipeId?: string | null): PcSetupProfile {
  if (recipeId && PC_SETUP_PROFILES[recipeId]) {
    return PC_SETUP_PROFILES[recipeId];
  }
  return PC_SETUP_PROFILES.rec_starter_chrome_computer;
}
