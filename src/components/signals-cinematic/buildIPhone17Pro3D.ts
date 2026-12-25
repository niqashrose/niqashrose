import * as THREE from 'three';
import type { LuxuryMaterialPack } from './pbrMaterialLibrary';

export interface IPhone17Pro3DRig {
  root: THREE.Group;
  screenMesh: THREE.Mesh;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Apple-commercial-grade physical 3D iPhone 17 Pro built from beveled ExtrudeGeometry
 * brushed gold-titanium unibody chassis, dark inner bezel, live sapphire OLED display,
 * machined side buttons, and raised rear triple sapphire camera module with concentric
 * anodized gold rings.
 */
export function buildIPhone17Pro3D(
  mats: LuxuryMaterialPack,
  screenTexture: THREE.CanvasTexture,
): IPhone17Pro3DRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const W = 1.48;
  const H = 3.04;
  const D = 0.145;
  const R = 0.23;

  // 1. Machined brushed gold-titanium unibody frame with chamfered bevels
  const chassisShape = makeRoundedRectShape(W, H, R);
  const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
    depth: D,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 4,
    curveSegments: 24,
  });
  chassisGeo.translate(0, 0, -D * 0.5);
  geometries.push(chassisGeo);
  const chassis = new THREE.Mesh(chassisGeo, mats.brushedGold);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  root.add(chassis);

  // 2. Front obsidian inner bezel
  const bezelShape = makeRoundedRectShape(W - 0.055, H - 0.055, R - 0.025);
  const bezelGeo = new THREE.ShapeGeometry(bezelShape, 24);
  geometries.push(bezelGeo);
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.22, metalness: 0.3 });
  materials.push(bezelMat);
  const bezel = new THREE.Mesh(bezelGeo, bezelMat);
  bezel.position.z = D * 0.5 + 0.0225;
  root.add(bezel);

  // 3. Active OLED Trade With Rose live app screen
  const screenShape = makeRoundedRectShape(W - 0.12, H - 0.12, R - 0.05);
  const screenGeo = new THREE.ShapeGeometry(screenShape, 24);
  // Normalize UVs [0..1] cleanly across the rounded OLED face
  const sPos = screenGeo.attributes.position as THREE.BufferAttribute;
  const sUv = screenGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    sUv.setXY(
      i,
      (sPos.getX(i) + (W - 0.12) * 0.5) / (W - 0.12),
      (sPos.getY(i) + (H - 0.12) * 0.5) / (H - 0.12),
    );
  }
  geometries.push(screenGeo);

  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTexture,
    toneMapped: false,
  });
  materials.push(screenMat);
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = D * 0.5 + 0.0245;
  root.add(screenMesh);

  // 4. Physical Rear Satin Dark-Titanium Glass Plate
  const backGeo = new THREE.ShapeGeometry(bezelShape, 24);
  geometries.push(backGeo);
  const backPlate = new THREE.Mesh(backGeo, mats.phoneBackGlass);
  backPlate.rotation.y = Math.PI;
  backPlate.position.z = -(D * 0.5 + 0.0225);
  root.add(backPlate);

  // 5. Raised Triple Sapphire Camera Plateau on the rear
  const camPlateauShape = makeRoundedRectShape(0.66, 0.68, 0.15);
  const camPlateauGeo = new THREE.ExtrudeGeometry(camPlateauShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  geometries.push(camPlateauGeo);
  const camPlateau = new THREE.Mesh(camPlateauGeo, mats.phoneBackGlass);
  camPlateau.rotation.y = Math.PI;
  camPlateau.position.set(0.32, 1.06, -(D * 0.5 + 0.022));
  root.add(camPlateau);

  const ringGeo = new THREE.TorusGeometry(0.125, 0.018, 16, 36);
  const lensGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.026, 28);
  lensGeo.rotateX(Math.PI / 2);
  geometries.push(ringGeo, lensGeo);

  [
    [0.46, 1.21],
    [0.46, 0.91],
    [0.18, 1.06],
  ].forEach(([lx, ly]) => {
    const ring = new THREE.Mesh(ringGeo, mats.brushedGold);
    ring.position.set(lx, ly, -(D * 0.5 + 0.082));
    root.add(ring);

    const lens = new THREE.Mesh(lensGeo, mats.phoneLensGlass);
    lens.position.set(lx, ly, -(D * 0.5 + 0.074));
    root.add(lens);
  });

  // Flash diffuser & LiDAR sensor
  const flashGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.015, 18);
  flashGeo.rotateX(Math.PI / 2);
  geometries.push(flashGeo);
  const flashMat = new THREE.MeshStandardMaterial({ color: 0xf4ead2, emissive: 0x3b311d, roughness: 0.2 });
  materials.push(flashMat);
  const flash = new THREE.Mesh(flashGeo, flashMat);
  flash.position.set(0.18, 1.26, -(D * 0.5 + 0.076));
  root.add(flash);

  const lidar = new THREE.Mesh(flashGeo, mats.darkVisor);
  lidar.position.set(0.18, 0.86, -(D * 0.5 + 0.076));
  root.add(lidar);

  // 6. Machined Titanium Physical Side Buttons
  const mkBtn = (w: number, h: number, d: number, x: number, y: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    geometries.push(g);
    const b = new THREE.Mesh(g, mats.brushedGold);
    b.position.set(x, y, 0);
    root.add(b);
  };
  mkBtn(0.025, 0.14, 0.055, -(W * 0.5 + 0.02), 0.72); // Action button
  mkBtn(0.025, 0.28, 0.055, -(W * 0.5 + 0.02), 0.42); // Volume up
  mkBtn(0.025, 0.28, 0.055, -(W * 0.5 + 0.02), 0.06); // Volume down
  mkBtn(0.025, 0.40, 0.055, W * 0.5 + 0.02, 0.34); // Power button
  mkBtn(0.022, 0.24, 0.048, W * 0.5 + 0.018, -0.58); // Camera control

  // Bottom brushed-gold USB-C recess detail
  const usbGeo = new THREE.BoxGeometry(0.19, 0.018, 0.05);
  geometries.push(usbGeo);
  const usb = new THREE.Mesh(usbGeo, mats.darkVisor);
  usb.position.set(0, -(H * 0.5 + 0.022), 0);
  root.add(usb);

  return {
    root,
    screenMesh,
    geometries,
    materials,
  };
}
