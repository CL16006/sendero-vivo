import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export interface ProceduralTextures {
  groundDetail: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  carvedStone: THREE.CanvasTexture;
  basaltStone: THREE.CanvasTexture;
  monarchWing: THREE.CanvasTexture;
  solarPanel: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  softGlow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Ground detail albedo texture (organic grass/soil/pebble variation)
  const [groundCanvas, gCtx] = makeCanvas(512, 512);
  gCtx.fillStyle = '#dcdcdc';
  gCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 182 + Math.floor(Math.random() * 68);
    gCtx.fillStyle = `rgb(${v}, ${v}, ${v})`;
    gCtx.fillRect(x, y, 2 + (i % 2), 2 + (i % 3));
  }
  const groundDetail = new THREE.CanvasTexture(groundCanvas);
  groundDetail.wrapS = THREE.RepeatWrapping;
  groundDetail.wrapT = THREE.RepeatWrapping;
  groundDetail.repeat.set(54, 54);
  groundDetail.colorSpace = THREE.SRGBColorSpace;
  groundDetail.anisotropy = maxAnisotropy;

  // 1b. Ground bump map (linear data space)
  const [bumpCanvas, bmCtx] = makeCanvas(256, 256);
  bmCtx.fillStyle = '#808080';
  bmCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 90 + Math.floor(Math.random() * 90);
    bmCtx.fillStyle = `rgb(${v},${v},${v})`;
    bmCtx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const groundBump = new THREE.CanvasTexture(bumpCanvas);
  groundBump.wrapS = THREE.RepeatWrapping;
  groundBump.wrapT = THREE.RepeatWrapping;
  groundBump.repeat.set(54, 54);

  // 2. Bark texture
  const [barkCanvas, bCtx] = makeCanvas(128, 256);
  bCtx.fillStyle = '#5c4033';
  bCtx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 256;
    const h = 16 + Math.random() * 48;
    bCtx.fillStyle = i % 2 === 0 ? '#3f281e' : '#755342';
    bCtx.fillRect(x, y, 2 + Math.random() * 3, h);
  }
  const bark = new THREE.CanvasTexture(barkCanvas);
  bark.wrapS = THREE.RepeatWrapping;
  bark.wrapT = THREE.RepeatWrapping;
  bark.colorSpace = THREE.SRGBColorSpace;
  bark.anisotropy = maxAnisotropy;

  // 3. Wood plank texture
  const [woodCanvas, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#8b5e3c';
  wCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 6; row++) {
    const y = row * (256 / 6);
    wCtx.fillStyle = row % 2 === 0 ? '#8c603e' : '#7d5435';
    wCtx.fillRect(0, y, 256, 256 / 6 - 3);
    wCtx.fillStyle = '#4a2f1b';
    wCtx.fillRect(0, y + 256 / 6 - 3, 256, 3);
    for (let g = 0; g < 22; g++) {
      wCtx.fillStyle = 'rgba(55, 32, 16, 0.24)';
      wCtx.fillRect(0, y + 4 + Math.random() * 34, 256, 1.5);
    }
  }
  const woodPlank = new THREE.CanvasTexture(woodCanvas);
  woodPlank.wrapS = THREE.RepeatWrapping;
  woodPlank.wrapT = THREE.RepeatWrapping;
  woodPlank.colorSpace = THREE.SRGBColorSpace;
  woodPlank.anisotropy = maxAnisotropy;

  // 4. Carved mossy stone texture
  const [stoneCanvas, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#6f7772';
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 4;
    sCtx.fillStyle = i % 5 === 0 ? 'rgba(65, 110, 72, 0.34)' : 'rgba(40, 44, 42, 0.24)';
    sCtx.beginPath();
    sCtx.arc(x, y, r, 0, Math.PI * 2);
    sCtx.fill();
  }
  sCtx.strokeStyle = 'rgba(46, 212, 191, 0.35)';
  sCtx.lineWidth = 3;
  sCtx.strokeRect(42, 42, 172, 172);
  sCtx.beginPath();
  sCtx.arc(128, 128, 46, 0, Math.PI * 2);
  sCtx.stroke();
  const carvedStone = new THREE.CanvasTexture(stoneCanvas);
  carvedStone.colorSpace = THREE.SRGBColorSpace;
  carvedStone.anisotropy = maxAnisotropy;

  // 4b. Basalt volcanic rock texture
  const [basaltCanvas, baCtx] = makeCanvas(256, 256);
  baCtx.fillStyle = '#38383e';
  baCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    baCtx.fillStyle = i % 3 === 0 ? 'rgba(90, 75, 72, 0.25)' : 'rgba(20, 20, 24, 0.35)';
    baCtx.fillRect(x, y, 3, 5);
  }
  const basaltStone = new THREE.CanvasTexture(basaltCanvas);
  basaltStone.colorSpace = THREE.SRGBColorSpace;
  basaltStone.anisotropy = maxAnisotropy;

  // 5. Monarch Butterfly Wing Texture
  const [wingCanvas, mCtx] = makeCanvas(256, 256);
  mCtx.clearRect(0, 0, 256, 256);
  mCtx.fillStyle = '#18181b';
  mCtx.beginPath();
  mCtx.moveTo(10, 128);
  mCtx.bezierCurveTo(60, 18, 220, 15, 244, 96);
  mCtx.bezierCurveTo(232, 170, 180, 232, 80, 225);
  mCtx.closePath();
  mCtx.fill();
  mCtx.fillStyle = '#f97316';
  const cells = [
    [45, 95, 70, 32],
    [120, 75, 75, 36],
    [60, 145, 85, 38],
    [135, 138, 65, 34],
  ];
  for (const [cx, cy, rx, ry] of cells) {
    mCtx.beginPath();
    mCtx.ellipse(cx, cy, rx * 0.5, ry * 0.5, -0.2, 0, Math.PI * 2);
    mCtx.fill();
  }
  mCtx.fillStyle = '#fefce8';
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const sx = 190 + Math.sin(t * Math.PI) * 38;
    const sy = 44 + t * 148;
    mCtx.beginPath();
    mCtx.arc(sx, sy, 5, 0, Math.PI * 2);
    mCtx.fill();
  }
  const monarchWing = new THREE.CanvasTexture(wingCanvas);
  monarchWing.colorSpace = THREE.SRGBColorSpace;
  monarchWing.anisotropy = maxAnisotropy;

  // 6. Solar Panel Grid Texture
  const [solarCanvas, pCtx] = makeCanvas(128, 128);
  pCtx.fillStyle = '#0f2744';
  pCtx.fillRect(0, 0, 128, 128);
  pCtx.strokeStyle = '#60a5fa';
  pCtx.lineWidth = 2;
  for (let i = 0; i <= 128; i += 32) {
    pCtx.beginPath();
    pCtx.moveTo(i, 0);
    pCtx.lineTo(i, 128);
    pCtx.stroke();
    pCtx.beginPath();
    pCtx.moveTo(0, i);
    pCtx.lineTo(128, i);
    pCtx.stroke();
  }
  const solarPanel = new THREE.CanvasTexture(solarCanvas);
  solarPanel.colorSpace = THREE.SRGBColorSpace;
  solarPanel.anisotropy = maxAnisotropy;

  // 7. Contact Shadow Radial Texture
  const [shadowCanvas, shCtx] = makeCanvas(128, 128);
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 8. Soft Particle Glow Sprite
  const [glowCanvas, glCtx] = makeCanvas(64, 64);
  const glGrad = glCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  glGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  glGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.45)');
  glGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 64, 64);
  const softGlow = new THREE.CanvasTexture(glowCanvas);

  return {
    groundDetail,
    groundBump,
    bark,
    woodPlank,
    carvedStone,
    basaltStone,
    monarchWing,
    solarPanel,
    contactShadow,
    softGlow,
    dispose: () => {
      groundDetail.dispose();
      groundBump.dispose();
      bark.dispose();
      woodPlank.dispose();
      carvedStone.dispose();
      basaltStone.dispose();
      monarchWing.dispose();
      solarPanel.dispose();
      contactShadow.dispose();
      softGlow.dispose();
    },
  };
}
