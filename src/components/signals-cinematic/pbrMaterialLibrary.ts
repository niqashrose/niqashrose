import * as THREE from 'three';

export interface LuxuryMaterialPack {
  textures: THREE.Texture[];
  materials: THREE.Material[];
  obsidianFloor: THREE.MeshPhysicalMaterial;
  obsidianArch: THREE.MeshStandardMaterial;
  brushedGold: THREE.MeshPhysicalMaterial;
  brushedTitanium: THREE.MeshPhysicalMaterial;
  carbonArmor: THREE.MeshStandardMaterial;
  darkVisor: THREE.MeshPhysicalMaterial;
  emeraldEmissive: THREE.MeshStandardMaterial;
  goldEmissive: THREE.MeshStandardMaterial;
  eagleDarkFeather: THREE.MeshStandardMaterial;
  eagleGoldenNape: THREE.MeshStandardMaterial;
  eagleFlightFeather: THREE.MeshStandardMaterial;
  eagleBeak: THREE.MeshPhysicalMaterial;
  eagleCere: THREE.MeshStandardMaterial;
  eagleTalon: THREE.MeshStandardMaterial;
  eagleEyeIris: THREE.MeshPhysicalMaterial;
  eagleEyelid: THREE.MeshStandardMaterial;
  phoneBackGlass: THREE.MeshPhysicalMaterial;
  phoneLensGlass: THREE.MeshPhysicalMaterial;
  hologramGlass: THREE.MeshPhysicalMaterial;
  dustSpriteTex: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function configureTex(tex: THREE.CanvasTexture, isColor: boolean, maxAniso: number, repeatX = 1, repeatY = 1) {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

/** Procedurally paints layered realistic golden eagle feather barbs & rachis shafts. */
function buildFeatherMaps(
  baseHex: string,
  tipHex: string,
  shaftHex: string,
  maxAniso: number,
  isGolden = false,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [ac, actx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle overlapping scalloped feather rows
  const rows = isGolden ? 10 : 8;
  const cols = isGolden ? 8 : 6;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  for (let r = -1; r <= rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const cx = c * colW + offset;
      const cy = r * rowH;

      // Soft feather body gradient
      const g = actx.createRadialGradient(cx, cy + rowH * 0.35, 2, cx, cy + rowH * 0.72, colW * 0.72);
      g.addColorStop(0, baseHex);
      g.addColorStop(0.68, baseHex);
      g.addColorStop(1, tipHex);
      actx.fillStyle = g;

      actx.beginPath();
      actx.ellipse(cx, cy + rowH * 0.52, colW * 0.56, rowH * 0.85, 0, 0, Math.PI * 2);
      actx.fill();

      // Bump ridge
      const bg = bctx.createLinearGradient(cx - colW * 0.5, cy, cx + colW * 0.5, cy);
      bg.addColorStop(0, '#383838');
      bg.addColorStop(0.5, '#d4d4d4');
      bg.addColorStop(1, '#383838');
      bctx.fillStyle = bg;
      bctx.beginPath();
      bctx.ellipse(cx, cy + rowH * 0.52, colW * 0.52, rowH * 0.8, 0, 0, Math.PI * 2);
      bctx.fill();

      // Fine angled feather barbs
      actx.strokeStyle = isGolden ? 'rgba(245, 200, 108, 0.22)' : 'rgba(130, 96, 56, 0.2)';
      actx.lineWidth = 1;
      for (let k = 0; k < 6; k++) {
        const yy = cy + k * (rowH / 6);
        actx.beginPath();
        actx.moveTo(cx, yy);
        actx.lineTo(cx - colW * 0.42, yy + rowH * 0.24);
        actx.moveTo(cx, yy);
        actx.lineTo(cx + colW * 0.42, yy + rowH * 0.24);
        actx.stroke();
      }

      // Central rachis shaft
      actx.strokeStyle = shaftHex;
      actx.lineWidth = 1.6;
      actx.beginPath();
      actx.moveTo(cx, cy);
      actx.lineTo(cx, cy + rowH * 1.1);
      actx.stroke();
    }
  }

  return {
    map: configureTex(new THREE.CanvasTexture(ac), true, maxAniso, 1.5, 1.5),
    bumpMap: configureTex(new THREE.CanvasTexture(bc), false, maxAniso, 1.5, 1.5),
  };
}

/** Directional brushed metal grain for titanium & gold chassis bevels. */
function buildBrushedMetalMap(maxAniso: number): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const [ac, actx] = makeCanvas(512, 512);
  const [rc, rctx] = makeCanvas(512, 512);

  actx.fillStyle = '#cfcfcf';
  actx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#404040';
  rctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const lum = 192 + Math.round((Math.sin(y * 0.45) * 0.5 + (Math.random() - 0.5)) * 26);
    actx.fillStyle = `rgb(${lum},${lum},${lum})`;
    actx.fillRect(0, y, 512, 1);

    const rLum = 44 + Math.round(Math.random() * 44);
    rctx.fillStyle = `rgb(${rLum},${rLum},${rLum})`;
    rctx.fillRect(0, y, 512, 1);
  }

  return {
    map: configureTex(new THREE.CanvasTexture(ac), true, maxAniso, 1, 2),
    roughnessMap: configureTex(new THREE.CanvasTexture(rc), false, maxAniso, 1, 2),
  };
}

/** Subtle architectural obsidian floor map with concentric fine brushed-gold inlay rings. */
function buildObsidianFloorMaps(maxAniso: number): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const [ac, actx] = makeCanvas(1024, 1024);
  const [rc, rctx] = makeCanvas(1024, 1024);

  const grad = actx.createRadialGradient(512, 512, 40, 512, 512, 520);
  grad.addColorStop(0, '#091411');
  grad.addColorStop(0.55, '#050a09');
  grad.addColorStop(1, '#020405');
  actx.fillStyle = grad;
  actx.fillRect(0, 0, 1024, 1024);

  // Subtle concentric gold inlay hairlines
  actx.strokeStyle = 'rgba(212, 175, 55, 0.24)';
  actx.lineWidth = 2;
  [165, 290, 415].forEach((radius) => {
    actx.beginPath();
    actx.arc(512, 512, radius, 0, Math.PI * 2);
    actx.stroke();
  });

  // Subtle emerald outer glow ring
  actx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
  actx.lineWidth = 3;
  actx.beginPath();
  actx.arc(512, 512, 225, 0, Math.PI * 2);
  actx.stroke();

  // Micro architectural roughness variation
  rctx.fillStyle = '#262626';
  rctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const w = 16 + Math.random() * 90;
    const v = 22 + Math.round(Math.random() * 44);
    rctx.fillStyle = `rgb(${v},${v},${v})`;
    rctx.fillRect(x, y, w, 2);
  }

  const map = new THREE.CanvasTexture(ac);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAniso);
  map.needsUpdate = true;

  const rMap = new THREE.CanvasTexture(rc);
  rMap.colorSpace = THREE.NoColorSpace;
  rMap.anisotropy = Math.min(8, maxAniso);
  rMap.needsUpdate = true;

  return { map, roughnessMap: rMap };
}

function buildDustSprite(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(160,255,220,0.65)');
  g.addColorStop(1, 'rgba(16,185,129,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a cohesive studio-grade PBR material pack with zero external network
 * textures: brushed gold-titanium, satin carbon-ceramic, obsidian monoliths,
 * golden eagle layered plumage maps, optical amber eyes, and sapphire glass.
 */
export function createLuxuryMaterialPack(maxAniso: number, isSoftwareGl: boolean): LuxuryMaterialPack {
  const darkFeather = buildFeatherMaps('#261a11', '#4c341d', '#140c07', maxAniso, false);
  const goldNape = buildFeatherMaps('#5e3d18', '#b88232', '#3b240c', maxAniso, true);
  const flightFeather = buildFeatherMaps('#1e150e', '#3e2c1a', '#0f0a06', maxAniso, false);
  const brushed = buildBrushedMetalMap(maxAniso);
  const floorMaps = buildObsidianFloorMaps(maxAniso);
  const dustSpriteTex = buildDustSprite();

  const textures: THREE.Texture[] = [
    darkFeather.map,
    darkFeather.bumpMap,
    goldNape.map,
    goldNape.bumpMap,
    flightFeather.map,
    flightFeather.bumpMap,
    brushed.map,
    brushed.roughnessMap,
    floorMaps.map,
    floorMaps.roughnessMap,
    dustSpriteTex,
  ];

  const obsidianFloor = new THREE.MeshPhysicalMaterial({
    map: floorMaps.map,
    roughnessMap: floorMaps.roughnessMap,
    metalness: 0.35,
    roughness: 0.16,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.15,
  });

  const obsidianArch = new THREE.MeshStandardMaterial({
    color: 0x0a1110,
    roughness: 0.42,
    metalness: 0.28,
    envMapIntensity: 0.9,
  });

  const brushedGold = new THREE.MeshPhysicalMaterial({
    color: 0xd8b45c,
    map: brushed.map,
    roughnessMap: brushed.roughnessMap,
    metalness: 0.96,
    roughness: 0.19,
    anisotropy: isSoftwareGl ? 0 : 0.82,
    anisotropyRotation: 0.15,
    clearcoat: 0.25,
    envMapIntensity: 1.45,
  });

  const brushedTitanium = new THREE.MeshPhysicalMaterial({
    color: 0xc2c9cf,
    map: brushed.map,
    roughnessMap: brushed.roughnessMap,
    metalness: 0.94,
    roughness: 0.21,
    anisotropy: isSoftwareGl ? 0 : 0.72,
    envMapIntensity: 1.4,
  });

  const carbonArmor = new THREE.MeshStandardMaterial({
    color: 0x161c1d,
    metalness: 0.48,
    roughness: 0.36,
    envMapIntensity: 1.1,
  });

  const darkVisor = new THREE.MeshPhysicalMaterial({
    color: 0x050b0c,
    metalness: 0.82,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.65,
  });

  const emeraldEmissive = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.85,
    roughness: 0.25,
    metalness: 0.1,
  });

  const goldEmissive = new THREE.MeshStandardMaterial({
    color: 0xf5d77f,
    emissive: 0xd4af37,
    emissiveIntensity: 1.1,
    roughness: 0.25,
    metalness: 0.4,
  });

  const eagleDarkFeather = new THREE.MeshStandardMaterial({
    map: darkFeather.map,
    bumpMap: darkFeather.bumpMap,
    bumpScale: 0.045,
    roughness: 0.74,
    metalness: 0.08,
    envMapIntensity: 0.75,
  });

  const eagleGoldenNape = new THREE.MeshStandardMaterial({
    map: goldNape.map,
    bumpMap: goldNape.bumpMap,
    bumpScale: 0.04,
    roughness: 0.62,
    metalness: 0.14,
    envMapIntensity: 0.95,
  });

  const eagleFlightFeather = new THREE.MeshStandardMaterial({
    map: flightFeather.map,
    bumpMap: flightFeather.bumpMap,
    bumpScale: 0.038,
    roughness: 0.68,
    metalness: 0.1,
    side: THREE.DoubleSide,
    envMapIntensity: 0.8,
  });

  const eagleBeak = new THREE.MeshPhysicalMaterial({
    color: 0x2c2b28,
    roughness: 0.28,
    metalness: 0.15,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });

  const eagleCere = new THREE.MeshStandardMaterial({
    color: 0xd2a43c,
    roughness: 0.52,
    metalness: 0.06,
  });

  const eagleTalon = new THREE.MeshStandardMaterial({
    color: 0xc29336,
    roughness: 0.58,
    metalness: 0.08,
  });

  const eagleEyeIris = new THREE.MeshPhysicalMaterial({
    color: 0xd9961f,
    emissive: 0x452702,
    emissiveIntensity: 0.35,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });

  const eagleEyelid = new THREE.MeshStandardMaterial({
    color: 0x2a1e13,
    roughness: 0.8,
    metalness: 0.05,
  });

  const phoneBackGlass = new THREE.MeshPhysicalMaterial({
    color: 0x16140f,
    metalness: 0.22,
    roughness: 0.28,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.25,
  });

  const phoneLensGlass = new THREE.MeshPhysicalMaterial({
    color: 0x061b17,
    metalness: 0.65,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.8,
  });

  const hologramGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0d2822,
    metalness: 0.1,
    roughness: 0.08,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const materials: THREE.Material[] = [
    obsidianFloor,
    obsidianArch,
    brushedGold,
    brushedTitanium,
    carbonArmor,
    darkVisor,
    emeraldEmissive,
    goldEmissive,
    eagleDarkFeather,
    eagleGoldenNape,
    eagleFlightFeather,
    eagleBeak,
    eagleCere,
    eagleTalon,
    eagleEyeIris,
    eagleEyelid,
    phoneBackGlass,
    phoneLensGlass,
    hologramGlass,
  ];

  return {
    textures,
    materials,
    obsidianFloor,
    obsidianArch,
    brushedGold,
    brushedTitanium,
    carbonArmor,
    darkVisor,
    emeraldEmissive,
    goldEmissive,
    eagleDarkFeather,
    eagleGoldenNape,
    eagleFlightFeather,
    eagleBeak,
    eagleCere,
    eagleTalon,
    eagleEyeIris,
    eagleEyelid,
    phoneBackGlass,
    phoneLensGlass,
    hologramGlass,
    dustSpriteTex,
  };
}
