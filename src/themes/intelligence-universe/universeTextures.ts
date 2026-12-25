import * as THREE from 'three';

export interface UniverseTextureSet {
  carbonFloorMap: THREE.CanvasTexture;
  carbonFloorRoughness: THREE.CanvasTexture;
  brushedMetalBump: THREE.CanvasTexture;
  circuitEmissive: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates all procedural PBR textures in memory (zero external requests, zero 404s).
 * Color/albedo textures use SRGBColorSpace; roughness/bump data maps stay linear.
 */
export function createUniverseTextures(maxAniso: number): UniverseTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAniso || 1));

  // 1. Carbon architectural floor tile with fine grid & subtle chamfer lines (SRGB)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d')!;
  fCtx.fillStyle = '#07080D';
  fCtx.fillRect(0, 0, 512, 512);

  // Micro twill texture
  for (let y = 0; y < 512; y += 8) {
    for (let x = 0; x < 512; x += 8) {
      const shade = ((x + y) / 8) % 2 === 0 ? 11 : 15;
      fCtx.fillStyle = `rgb(${shade},${shade + 1},${shade + 4})`;
      fCtx.fillRect(x, y, 7, 7);
    }
  }
  // Hairline architectural tile seams
  fCtx.strokeStyle = 'rgba(255, 222, 26, 0.08)';
  fCtx.lineWidth = 2;
  fCtx.strokeRect(1, 1, 510, 510);
  fCtx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  fCtx.lineWidth = 1;
  for (let i = 128; i < 512; i += 128) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, 512);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(512, i);
    fCtx.stroke();
  }

  const carbonFloorMap = new THREE.CanvasTexture(floorCanvas);
  carbonFloorMap.colorSpace = THREE.SRGBColorSpace;
  carbonFloorMap.wrapS = THREE.RepeatWrapping;
  carbonFloorMap.wrapT = THREE.RepeatWrapping;
  carbonFloorMap.repeat.set(28, 44);
  carbonFloorMap.anisotropy = aniso;

  // 2. Carbon floor roughness map (linear)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#585858';
  rCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const v = ((x + y) / 8) % 2 === 0 ? 74 : 108;
      rCtx.fillStyle = `rgb(${v},${v},${v})`;
      rCtx.fillRect(x, y, 7, 7);
    }
  }
  rCtx.strokeStyle = '#c8c8c8';
  rCtx.lineWidth = 2;
  rCtx.strokeRect(1, 1, 254, 254);

  const carbonFloorRoughness = new THREE.CanvasTexture(roughCanvas);
  carbonFloorRoughness.wrapS = THREE.RepeatWrapping;
  carbonFloorRoughness.wrapT = THREE.RepeatWrapping;
  carbonFloorRoughness.repeat.set(28, 44);
  carbonFloorRoughness.anisotropy = aniso;

  // 3. Brushed titanium bump map (linear)
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  const mCtx = metalCanvas.getContext('2d')!;
  mCtx.fillStyle = '#808080';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 100 + ((y * 53) % 56);
    mCtx.fillStyle = `rgb(${v},${v},${v})`;
    mCtx.fillRect(0, y, 256, 1);
  }
  const brushedMetalBump = new THREE.CanvasTexture(metalCanvas);
  brushedMetalBump.wrapS = THREE.RepeatWrapping;
  brushedMetalBump.wrapT = THREE.RepeatWrapping;
  brushedMetalBump.repeat.set(2, 2);
  brushedMetalBump.anisotropy = aniso;

  // 4. Neural/compute blade circuit emissive strip (SRGB)
  const circCanvas = document.createElement('canvas');
  circCanvas.width = 256;
  circCanvas.height = 512;
  const cCtx = circCanvas.getContext('2d')!;
  cCtx.fillStyle = '#000000';
  cCtx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 16; i++) {
    const x = 16 + i * 15;
    const isGold = i % 5 === 0;
    const isCyan = i % 3 === 0;
    cCtx.strokeStyle = isGold ? '#FFDE1A' : isCyan ? '#38BDF8' : '#334155';
    cCtx.lineWidth = isGold ? 2.2 : 1.3;
    cCtx.beginPath();
    cCtx.moveTo(x, 0);
    const yMid = 120 + ((i * 73) % 240);
    cCtx.lineTo(x, yMid);
    cCtx.lineTo(x + (i % 2 === 0 ? 8 : -8), yMid + 26);
    cCtx.lineTo(x + (i % 2 === 0 ? 8 : -8), 512);
    cCtx.stroke();

    cCtx.fillStyle = isGold ? '#FFE966' : '#7DD3FC';
    cCtx.fillRect(x - 2, yMid - 4, 4, 4);
  }
  // Subtle horizontal busbars
  for (let y = 48; y < 512; y += 64) {
    cCtx.fillStyle = 'rgba(255, 222, 26, 0.25)';
    cCtx.fillRect(0, y, 256, 2);
  }

  const circuitEmissive = new THREE.CanvasTexture(circCanvas);
  circuitEmissive.colorSpace = THREE.SRGBColorSpace;
  circuitEmissive.anisotropy = aniso;

  // 5. Soft radial contact shadow (SRGB alpha)
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 256;
  shCanvas.height = 256;
  const sCtx = shCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 256);

  const contactShadowMap = new THREE.CanvasTexture(shCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  return {
    carbonFloorMap,
    carbonFloorRoughness,
    brushedMetalBump,
    circuitEmissive,
    contactShadowMap,
    dispose: () => {
      carbonFloorMap.dispose();
      carbonFloorRoughness.dispose();
      brushedMetalBump.dispose();
      circuitEmissive.dispose();
      contactShadowMap.dispose();
    },
  };
}
