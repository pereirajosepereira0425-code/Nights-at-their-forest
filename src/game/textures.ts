import * as THREE from 'three';

export interface WorldTextures {
  studsColor: THREE.CanvasTexture;
  studsBump: THREE.CanvasTexture;
  plankColor: THREE.CanvasTexture;
  plankBump: THREE.CanvasTexture;
  barkColor: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  groundColor: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  metalColor: THREE.CanvasTexture;
  stoneColor: THREE.CanvasTexture;
  pageNote: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  fernSprite: THREE.CanvasTexture;
  mushroomSprite: THREE.CanvasTexture;
  eyesSprite: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureColorTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
  nearest = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  if (nearest) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
  }
  tex.needsUpdate = true;
  return tex;
}

function configureDataTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createWorldTextures(maxAnisotropy = 4): WorldTextures {
  // 1. Classic 2009-2012 Roblox Studs (256x256, 4x4 studs)
  const [studC, studCtx] = makeCanvas(256, 256);
  const [studB, studBCtx] = makeCanvas(256, 256);
  studCtx.fillStyle = '#cfcfcf';
  studCtx.fillRect(0, 0, 256, 256);
  studBCtx.fillStyle = '#707070';
  studBCtx.fillRect(0, 0, 256, 256);

  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const cx = gx * 64 + 32;
      const cy = gy * 64 + 32;
      // Outer stud bevel shadow
      studCtx.strokeStyle = 'rgba(0,0,0,0.28)';
      studCtx.lineWidth = 3;
      studCtx.beginPath();
      studCtx.arc(cx, cy, 18, 0, Math.PI * 2);
      studCtx.stroke();
      // Stud top surface
      studCtx.fillStyle = '#dcdcdc';
      studCtx.beginPath();
      studCtx.arc(cx, cy, 16, 0, Math.PI * 2);
      studCtx.fill();
      // Top highlight
      studCtx.strokeStyle = 'rgba(255,255,255,0.45)';
      studCtx.lineWidth = 2;
      studCtx.beginPath();
      studCtx.arc(cx - 2, cy - 2, 13, Math.PI * 0.9, Math.PI * 1.85);
      studCtx.stroke();
      // Classic subtle grime speck
      studCtx.fillStyle = 'rgba(25,28,32,0.08)';
      studCtx.fillRect(gx * 64 + 4, gy * 64 + 4, 56, 2);

      // Bump map stud elevation
      studBCtx.fillStyle = '#dedede';
      studBCtx.beginPath();
      studBCtx.arc(cx, cy, 17, 0, Math.PI * 2);
      studBCtx.fill();
    }
  }

  // 2. Retro Roblox Wood Planks
  const [plankC, plankCtx] = makeCanvas(256, 256);
  const [plankB, plankBCtx] = makeCanvas(256, 256);
  plankCtx.fillStyle = '#5c3f29';
  plankCtx.fillRect(0, 0, 256, 256);
  plankBCtx.fillStyle = '#909090';
  plankBCtx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    const tone = 82 + ((row * 19) % 24);
    plankCtx.fillStyle = `rgb(${tone + 12}, ${Math.round(tone * 0.7)}, ${Math.round(tone * 0.45)})`;
    plankCtx.fillRect(0, y + 2, 256, 60);
    // Grain streaks
    for (let s = 0; s < 14; s++) {
      plankCtx.fillStyle = s % 2 === 0 ? 'rgba(25,14,8,0.22)' : 'rgba(180,140,100,0.08)';
      const gy = y + 6 + ((s * 17) % 52);
      plankCtx.fillRect((s * 37) % 180, gy, 70 + (s % 40), 2);
      plankBCtx.fillStyle = s % 2 === 0 ? '#686868' : '#a8a8a8';
      plankBCtx.fillRect((s * 37) % 180, gy, 70 + (s % 40), 2);
    }
    // Plank gap + nail heads
    plankCtx.fillStyle = '#1b110b';
    plankCtx.fillRect(0, y, 256, 3);
    plankBCtx.fillStyle = '#202020';
    plankBCtx.fillRect(0, y, 256, 3);
    const seamX = ((row * 97 + 44) % 200) + 28;
    plankCtx.fillRect(seamX, y, 3, 64);
    plankBCtx.fillRect(seamX, y, 3, 64);
    plankCtx.fillStyle = '#26292e';
    plankCtx.fillRect(seamX - 10, y + 12, 4, 4);
    plankCtx.fillRect(seamX + 10, y + 48, 4, 4);
  }

  // 3. Pine Bark
  const [barkC, barkCtx] = makeCanvas(256, 256);
  const [barkB, barkBCtx] = makeCanvas(256, 256);
  barkCtx.fillStyle = '#3c291d';
  barkCtx.fillRect(0, 0, 256, 256);
  barkBCtx.fillStyle = '#707070';
  barkBCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 64; i++) {
    const x = (i * 23) % 256;
    const y = (i * 41) % 256;
    const w = 6 + (i % 9);
    const h = 36 + (i % 64);
    barkCtx.fillStyle = i % 3 === 0 ? '#24170f' : i % 3 === 1 ? '#4d3626' : '#312218';
    barkCtx.fillRect(x, y, w, h);
    barkBCtx.fillStyle = i % 3 === 0 ? '#303030' : '#b8b8b8';
    barkBCtx.fillRect(x, y, w, h);
  }

  // 4. Forest Floor (Mossy Grass + Dirt + Classic Subtle Roblox Stud Grid)
  const [groundC, groundCtx] = makeCanvas(256, 256);
  const [groundB, groundBCtx] = makeCanvas(256, 256);
  groundCtx.fillStyle = '#23301e';
  groundCtx.fillRect(0, 0, 256, 256);
  groundBCtx.fillStyle = '#7c7c7c';
  groundBCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    const sz = 4 + (i % 10);
    groundCtx.fillStyle =
      i % 4 === 0 ? '#1b2617' : i % 4 === 1 ? '#2d3b22' : i % 4 === 2 ? '#342c20' : '#25331d';
    groundCtx.fillRect(x, y, sz, sz);
    groundBCtx.fillStyle = i % 2 === 0 ? '#5e5e5e' : '#9c9c9c';
    groundBCtx.fillRect(x, y, sz, sz);
  }
  // Faint classic Roblox ground studs
  for (let gx = 0; gx < 8; gx++) {
    for (let gy = 0; gy < 8; gy++) {
      groundCtx.strokeStyle = 'rgba(0,0,0,0.14)';
      groundCtx.lineWidth = 1.5;
      groundCtx.beginPath();
      groundCtx.arc(gx * 32 + 16, gy * 32 + 16, 7, 0, Math.PI * 2);
      groundCtx.stroke();
    }
  }

  // 5. Corrugated Rusted Metal
  const [metalC, metalCtx] = makeCanvas(256, 256);
  metalCtx.fillStyle = '#4e555c';
  metalCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    metalCtx.fillStyle = '#3b4046';
    metalCtx.fillRect(x, 0, 8, 256);
    metalCtx.fillStyle = '#68717a';
    metalCtx.fillRect(x + 8, 0, 4, 256);
  }
  for (let r = 0; r < 24; r++) {
    metalCtx.fillStyle = 'rgba(115, 52, 24, 0.38)';
    metalCtx.fillRect((r * 53) % 230, (r * 79) % 230, 18 + (r % 26), 12 + (r % 20));
  }

  // 6. Mossy Stone / Cobble
  const [stoneC, stoneCtx] = makeCanvas(256, 256);
  stoneCtx.fillStyle = '#3b4044';
  stoneCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    const x = (i * 47) % 240;
    const y = (i * 61) % 240;
    stoneCtx.fillStyle = i % 3 === 0 ? '#50565c' : i % 3 === 1 ? '#2d3136' : '#31422c';
    stoneCtx.fillRect(x, y, 28 + (i % 20), 20 + (i % 16));
    stoneCtx.strokeStyle = '#1c1f22';
    stoneCtx.lineWidth = 2;
    stoneCtx.strokeRect(x, y, 28 + (i % 20), 20 + (i % 16));
  }

  // 7. Scrawled Horror Page Note
  const [pageC, pageCtx] = makeCanvas(256, 320);
  pageCtx.fillStyle = '#e5dcc5';
  pageCtx.fillRect(0, 0, 256, 320);
  pageCtx.fillStyle = 'rgba(90, 62, 34, 0.16)';
  pageCtx.fillRect(0, 0, 256, 320);
  // Torn corner & tape
  pageCtx.fillStyle = '#cfc3a6';
  pageCtx.fillRect(92, 6, 72, 20);
  // Scrawled ink lines + red warning circle
  pageCtx.strokeStyle = '#1a1715';
  pageCtx.lineWidth = 5;
  for (let l = 0; l < 6; l++) {
    pageCtx.beginPath();
    pageCtx.moveTo(28, 62 + l * 34);
    pageCtx.lineTo(222 - (l % 3) * 28, 66 + l * 34);
    pageCtx.stroke();
  }
  pageCtx.strokeStyle = '#991b1b';
  pageCtx.lineWidth = 7;
  pageCtx.beginPath();
  pageCtx.arc(128, 175, 58, 0, Math.PI * 2);
  pageCtx.stroke();
  pageCtx.beginPath();
  pageCtx.moveTo(86, 132);
  pageCtx.lineTo(170, 218);
  pageCtx.moveTo(170, 132);
  pageCtx.lineTo(86, 218);
  pageCtx.stroke();

  // 8. Soft Radial Contact Shadow
  const [shadC, shadCtx] = makeCanvas(128, 128);
  const grad = shadCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.72)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  shadCtx.fillStyle = grad;
  shadCtx.fillRect(0, 0, 128, 128);

  // 9. Retro 2D Forest Fern Billboard Sprite
  const [fernC, fernCtx] = makeCanvas(128, 128);
  fernCtx.clearRect(0, 0, 128, 128);
  for (let frond = -2; frond <= 2; frond++) {
    fernCtx.strokeStyle = frond % 2 === 0 ? '#2b4725' : '#3a5d2f';
    fernCtx.lineWidth = 7;
    fernCtx.beginPath();
    fernCtx.moveTo(64, 124);
    fernCtx.quadraticCurveTo(64 + frond * 18, 64, 64 + frond * 26, 22 + Math.abs(frond) * 10);
    fernCtx.stroke();
    for (let leaf = 0; leaf < 6; leaf++) {
      const t = 0.25 + leaf * 0.13;
      const lx = 64 + frond * 24 * t;
      const ly = 120 - t * 92;
      fernCtx.fillStyle = '#335329';
      fernCtx.fillRect(lx - 10, ly - 3, 20, 6);
    }
  }

  // 10. Retro Bioluminescent Mushroom Sprite
  const [mushC, mushCtx] = makeCanvas(128, 128);
  mushCtx.clearRect(0, 0, 128, 128);
  const stems = [
    { x: 46, h: 48, r: 22 },
    { x: 78, h: 66, r: 28 },
  ];
  for (const s of stems) {
    mushCtx.fillStyle = '#cbd5e1';
    mushCtx.fillRect(s.x - 5, 122 - s.h, 10, s.h);
    mushCtx.fillStyle = '#2dd4bf';
    mushCtx.beginPath();
    mushCtx.arc(s.x, 122 - s.h, s.r, Math.PI, 0);
    mushCtx.fill();
    mushCtx.fillStyle = '#99f6e4';
    mushCtx.fillRect(s.x - 9, 122 - s.h - 12, 6, 6);
    mushCtx.fillRect(s.x + 4, 122 - s.h - 8, 5, 5);
  }

  // 11. Creepy Glowing Watcher Eyes Sprite (peering out of the fog)
  const [eyesC, eyesCtx] = makeCanvas(128, 64);
  eyesCtx.clearRect(0, 0, 128, 64);
  eyesCtx.fillStyle = '#ef4444';
  eyesCtx.fillRect(26, 24, 22, 12);
  eyesCtx.fillRect(80, 24, 22, 12);
  eyesCtx.fillStyle = '#fecaca';
  eyesCtx.fillRect(32, 27, 8, 6);
  eyesCtx.fillRect(86, 27, 8, 6);

  const contactShadow = new THREE.CanvasTexture(shadC);
  contactShadow.needsUpdate = true;

  return {
    studsColor: configureColorTex(studC, 1, 1, maxAnisotropy, true),
    studsBump: configureDataTex(studB, 1, 1, maxAnisotropy),
    plankColor: configureColorTex(plankC, 2, 2, maxAnisotropy),
    plankBump: configureDataTex(plankB, 2, 2, maxAnisotropy),
    barkColor: configureColorTex(barkC, 1, 2, maxAnisotropy),
    barkBump: configureDataTex(barkB, 1, 2, maxAnisotropy),
    groundColor: configureColorTex(groundC, 28, 28, maxAnisotropy, true),
    groundBump: configureDataTex(groundB, 28, 28, maxAnisotropy),
    metalColor: configureColorTex(metalC, 2, 2, maxAnisotropy),
    stoneColor: configureColorTex(stoneC, 2, 2, maxAnisotropy),
    pageNote: configureColorTex(pageC, 1, 1, maxAnisotropy),
    contactShadow,
    fernSprite: configureColorTex(fernC, 1, 1, maxAnisotropy, true),
    mushroomSprite: configureColorTex(mushC, 1, 1, maxAnisotropy, true),
    eyesSprite: configureColorTex(eyesC, 1, 1, maxAnisotropy, true),
  };
}
