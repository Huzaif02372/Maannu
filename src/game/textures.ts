import * as THREE from 'three';
import { EARNOS_LOGO_PATH, WorldTheme } from './types';

export interface TextureBundle {
  logo: THREE.Texture;
  coinFace: THREE.CanvasTexture;
  mysteryBox: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  platformTop: THREE.CanvasTexture;
  platformTopBump: THREE.CanvasTexture;
  platformSide: THREE.CanvasTexture;
  platformSideBump: THREE.CanvasTexture;
  bridgeTop: THREE.CanvasTexture;
  buildingWindow: THREE.CanvasTexture;
  awning: THREE.CanvasTexture;
  skyDome: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  tex: THREE.CanvasTexture,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isLinear = false,
): THREE.CanvasTexture {
  // Bump/roughness/data maps MUST stay in linear color space; albedo maps use sRGB.
  tex.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function drawLogoMarkOntoCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
}

/**
 * HD 1024x512 futuristic night-sky dome with layered cyan/purple nebulas,
 * sharp starfield, and glowing atmospheric horizon band.
 */
function buildSkyDomeTexture(theme: WorldTheme): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.46, theme.skyMid);
  grad.addColorStop(0.76, theme.skyHorizon);
  grad.addColorStop(1, '#030612');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Layered nebula clouds for deep futuristic atmosphere
  const drawNebula = (cx: number, cy: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
  };
  drawNebula(220, 195, 290, 'rgba(0, 229, 255, 0.22)');
  drawNebula(740, 175, 310, 'rgba(168, 85, 247, 0.26)');
  drawNebula(500, 290, 250, 'rgba(56, 189, 248, 0.16)');
  drawNebula(920, 270, 210, 'rgba(232, 121, 249, 0.14)');

  // Faint futuristic moon/horizon arc
  const moonG = ctx.createRadialGradient(540, 278, 6, 540, 278, 72);
  moonG.addColorStop(0, 'rgba(224, 242, 254, 0.42)');
  moonG.addColorStop(0.45, 'rgba(56, 189, 248, 0.18)');
  moonG.addColorStop(1, 'rgba(0, 229, 255, 0)');
  ctx.fillStyle = moonG;
  ctx.fillRect(460, 200, 160, 160);

  // Sharp multi-tier starfield in upper sky
  for (let i = 0; i < 240; i++) {
    const sx = (i * 197 + 43) % 1024;
    const sy = (i * 89 + 19) % 300;
    const sr = i % 19 === 0 ? 2.1 : i % 7 === 0 ? 1.45 : 0.9;
    ctx.fillStyle =
      i % 6 === 0
        ? 'rgba(125,211,252,0.92)'
        : i % 11 === 0
          ? 'rgba(216,180,254,0.88)'
          : 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Horizon atmospheric glow ribbon
  const hz = ctx.createLinearGradient(0, 300, 0, 392);
  hz.addColorStop(0, 'rgba(0,229,255,0)');
  hz.addColorStop(0.45, 'rgba(0,229,255,0.28)');
  hz.addColorStop(0.75, 'rgba(168,85,247,0.18)');
  hz.addColorStop(1, 'rgba(3,6,18,0)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, 300, 1024, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * HD 512x512 brushed dark metallic deck texture with beveled tiles, micro-grain,
 * recessed seams, corner bolts, and glowing cyan circuit ticks.
 */
function buildPlatformTopTextures(
  theme: WorldTheme,
  anisotropy: number,
): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#070d1f';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, 512, 512);

  const cyan = new THREE.Color(theme.glowCyan).getStyle();
  const purple = new THREE.Color(theme.glowPurple).getStyle();
  const tiles = 4;
  const s = 512 / tiles;

  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const ox = x * s;
      const oy = y * s;
      const plateColor = (x + y) % 2 === 0 ? theme.platformTopA : theme.platformTopB;

      // Subtle directional sheen gradient per plate
      const g = ctx.createLinearGradient(ox, oy, ox + s, oy + s);
      g.addColorStop(0, plateColor);
      g.addColorStop(1, '#0b142c');
      ctx.fillStyle = g;
      ctx.fillRect(ox + 3, oy + 3, s - 6, s - 6);

      // Raised plate in bump map
      bctx.fillStyle = '#c8c8c8';
      bctx.fillRect(ox + 4, oy + 4, s - 8, s - 8);
      bctx.fillStyle = '#dcdcdc';
      bctx.fillRect(ox + 12, oy + 12, s - 24, s - 24);

      // Brushed metallic micro-lines
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      for (let l = 10; l < s - 10; l += 8) {
        ctx.fillRect(ox + 6, oy + l, s - 12, 1);
      }

      // Crisp chamfered inner bezel
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(ox + 6, oy + 6, s - 12, s - 12);

      // Inner recessed frame
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = 3;
      ctx.strokeRect(ox + 18, oy + 18, s - 36, s - 36);
      bctx.strokeStyle = '#606060';
      bctx.lineWidth = 4;
      bctx.strokeRect(ox + 18, oy + 18, s - 36, s - 36);

      // Corner rivets
      const corners = [
        [ox + 12, oy + 12],
        [ox + s - 12, oy + 12],
        [ox + 12, oy + s - 12],
        [ox + s - 12, oy + s - 12],
      ];
      for (const [rx, ry] of corners) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.beginPath();
        ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
        ctx.fill();
        bctx.fillStyle = '#ffffff';
        bctx.beginPath();
        bctx.arc(rx, ry, 3, 0, Math.PI * 2);
        bctx.fill();
      }

      // Neon circuit ticks
      ctx.fillStyle = (x + y) % 2 === 0 ? cyan : purple;
      ctx.globalAlpha = 0.62;
      ctx.fillRect(ox + 10, oy + 10, 14, 3);
      ctx.fillRect(ox + 10, oy + 10, 3, 14);
      ctx.fillRect(ox + s - 24, oy + s - 13, 14, 3);
      ctx.globalAlpha = 1;
    }
  }

  return {
    color: finalizeTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1, false),
    bump: finalizeTexture(new THREE.CanvasTexture(bc), anisotropy, 1, 1, true),
  };
}

/**
 * HD 512x512 armored futuristic hull side panel texture + matched bump map.
 */
function buildPlatformSideTextures(
  theme: WorldTheme,
  anisotropy: number,
): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  const base = new THREE.Color(theme.platformSide);
  const light = base.clone().offsetHSL(0, 0, 0.09).getStyle();
  const dark = base.clone().offsetHSL(0, 0, -0.07).getStyle();
  const neonA = new THREE.Color(theme.glowCyan).getStyle();
  const neonB = new THREE.Color(theme.glowPurple).getStyle();

  ctx.fillStyle = base.getStyle();
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 512, 512);

  const cols = 4;
  const cw = 512 / cols;
  for (let x = 0; x < cols; x++) {
    const ox = x * cw;
    const plateGrad = ctx.createLinearGradient(ox, 74, ox, 438);
    plateGrad.addColorStop(0, light);
    plateGrad.addColorStop(0.5, base.getStyle());
    plateGrad.addColorStop(1, dark);
    ctx.fillStyle = plateGrad;
    ctx.fillRect(ox + 8, 76, cw - 16, 360);

    bctx.fillStyle = '#d0d0d0';
    bctx.fillRect(ox + 8, 76, cw - 16, 360);

    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.strokeRect(ox + 8, 76, cw - 16, 360);

    // Subtle specular seam highlight
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(ox + 12, 82, cw - 24, 6);

    // Recessed cooling vents
    for (let v = 0; v < 4; v++) {
      const vy = 196 + v * 28;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
      ctx.fillRect(ox + 26, vy, cw - 52, 13);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(ox + 28, vy + 9, cw - 56, 2);
      bctx.fillStyle = '#181818';
      bctx.fillRect(ox + 26, vy, cw - 52, 13);
    }

    // Small glowing vertical status strip
    ctx.fillStyle = x % 2 === 0 ? neonA : neonB;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(ox + cw / 2 - 3, 120, 6, 48);
    ctx.globalAlpha = 1;
  }

  // Dual glowing top & bottom energy rails with white core highlight
  ctx.fillStyle = neonA;
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.fillRect(0, 11, 512, 9);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(0, 42, 512, 10);

  ctx.fillStyle = neonB;
  ctx.fillRect(0, 470, 512, 42);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(0, 484, 512, 7);

  bctx.fillStyle = '#f0f0f0';
  bctx.fillRect(0, 0, 512, 42);
  bctx.fillRect(0, 470, 512, 42);

  return {
    color: finalizeTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1, false),
    bump: finalizeTexture(new THREE.CanvasTexture(bc), anisotropy, 1, 1, true),
  };
}

/**
 * HD 512x512 futuristic cyber steel bridge grating with glowing cyan center runner.
 */
function buildBridgeTopTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#090f20';
  ctx.fillRect(0, 0, 512, 512);
  const slats = 8;
  const sh = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const sy = i * sh;
    ctx.fillStyle = i % 2 === 0 ? '#1e293b' : '#152036';
    ctx.fillRect(8, sy + 5, 496, sh - 10);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, sy + 5, 496, sh - 10);
    // Tread grip ticks
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let gx = 28; gx < 484; gx += 32) {
      ctx.fillRect(gx, sy + sh / 2 - 3, 14, 6);
    }
  }
  // Glowing cyan center runner stripe
  ctx.fillStyle = 'rgba(0, 229, 255, 0.62)';
  ctx.fillRect(236, 0, 40, 512);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(250, 0, 12, 512);
  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1);
}

/**
 * HD 256x512 futuristic dark-glass skyscraper window facade for instanced skyline towers.
 */
function buildBuildingWindowTexture(theme: WorldTheme, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#101b38');
  grad.addColorStop(0.65, '#091024');
  grad.addColorStop(1, '#040712');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  const cyan = new THREE.Color(theme.glowCyan).getStyle();
  const purple = new THREE.Color(theme.glowPurple).getStyle();

  const cols = 8;
  const rows = 24;
  const cw = 256 / cols;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let x = 0; x < cols; x++) {
      const seed = (r * 31 + x * 17 + r * x * 7) % 19;
      if (seed < 4) {
        ctx.fillStyle = cyan;
        ctx.globalAlpha = seed === 0 ? 0.85 : 0.42;
      } else if (seed < 7) {
        ctx.fillStyle = purple;
        ctx.globalAlpha = seed === 4 ? 0.82 : 0.36;
      } else if (seed === 11) {
        ctx.fillStyle = '#e0f2fe';
        ctx.globalAlpha = 0.55;
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.globalAlpha = 0.72;
      }
      ctx.fillRect(x * cw + 5, r * rh + 4, cw - 10, rh - 8);
    }
  }
  ctx.globalAlpha = 1;

  // Vertical architectural mullions
  ctx.fillStyle = '#050a18';
  for (let x = 0; x <= cols; x++) {
    ctx.fillRect(x * cw - 1, 0, 2, 512);
  }
  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1);
}

function buildAwningTexture(theme: WorldTheme, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const c1 = new THREE.Color(theme.glowCyan).getStyle();
  const c2 = '#0f172a';
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(i * 64, 0, 64, 256);
  }
  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1);
}

function buildContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0,229,255,0.48)');
  grad.addColorStop(0.42, 'rgba(4,8,20,0.68)');
  grad.addColorStop(1, 'rgba(4,8,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function paintCoinFace(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
): void {
  const grad = ctx.createRadialGradient(256, 256, 36, 256, 256, 256);
  grad.addColorStop(0, '#fff7bf');
  grad.addColorStop(0.58, '#fbbf24');
  grad.addColorStop(0.88, '#d97706');
  grad.addColorStop(1, '#92400e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Machined radial rim notches
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 234, 256 + Math.sin(a) * 234);
    ctx.lineTo(256 + Math.cos(a) * 246, 256 + Math.sin(a) * 246);
    ctx.stroke();
  }

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 218, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 196, 0, Math.PI * 2);
  ctx.stroke();

  // Exact unmodified EarnOS logo centered inside pure black medallion
  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 256, 174, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#000000';
  ctx.fillRect(82, 82, 348, 348);
  if (logoImg) {
    drawLogoMarkOntoCanvas(ctx, logoImg, 96, 96, 320, 320);
  }
  ctx.restore();
}

function paintMysteryBox(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
): void {
  // HD anodized dark titanium cube with dual neon cyan/purple rails & corner brackets
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#233048');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#23194d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed metal micro-sheen
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 16; y < 496; y += 8) {
    ctx.fillRect(16, y, 480, 1);
  }

  ctx.strokeStyle = '#00e5ff';
  ctx.lineWidth = 26;
  ctx.strokeRect(16, 16, 480, 480);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 480, 480);

  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 12;
  ctx.strokeRect(48, 48, 416, 416);

  // Glowing corner LED rivets
  const bolts = [
    [68, 68],
    [444, 68],
    [68, 444],
    [444, 444],
  ];
  for (const [bx, by] of bolts) {
    const glow = ctx.createRadialGradient(bx, by, 2, bx, by, 20);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.45, '#00e5ff');
    glow.addColorStop(1, 'rgba(0,229,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, by, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Exact unmodified EarnOS logo centered inside pure black square
  ctx.fillStyle = '#000000';
  ctx.fillRect(92, 92, 328, 328);
  if (logoImg) {
    drawLogoMarkOntoCanvas(ctx, logoImg, 96, 96, 320, 320);
  }
}

export function createTextureBundle(
  theme: WorldTheme,
  maxAnisotropy: number,
  sharedLogoImg: HTMLImageElement,
): TextureBundle {
  const anisotropy = Math.max(1, maxAnisotropy);

  const logoTex = new THREE.Texture(sharedLogoImg);
  logoTex.colorSpace = THREE.SRGBColorSpace;
  logoTex.anisotropy = anisotropy;
  if (sharedLogoImg.complete && sharedLogoImg.naturalWidth > 0) {
    logoTex.needsUpdate = true;
  }

  const [coinCanvas, coinCtx] = makeCanvas(512, 512);
  paintCoinFace(coinCtx, sharedLogoImg.complete ? sharedLogoImg : null);
  const coinFace = finalizeTexture(new THREE.CanvasTexture(coinCanvas), anisotropy);

  const [boxCanvas, boxCtx] = makeCanvas(512, 512);
  paintMysteryBox(boxCtx, sharedLogoImg.complete ? sharedLogoImg : null);
  const mysteryBox = finalizeTexture(new THREE.CanvasTexture(boxCanvas), anisotropy);

  const contactShadow = buildContactShadowTexture();
  const topPair = buildPlatformTopTextures(theme, anisotropy);
  const sidePair = buildPlatformSideTextures(theme, anisotropy);
  const bridgeTop = buildBridgeTopTexture(anisotropy);
  const buildingWindow = buildBuildingWindowTexture(theme, anisotropy);
  const awning = buildAwningTexture(theme, anisotropy);
  const skyDome = buildSkyDomeTexture(theme);

  if (!sharedLogoImg.complete || sharedLogoImg.naturalWidth === 0) {
    const prevOnLoad = sharedLogoImg.onload;
    sharedLogoImg.onload = (ev) => {
      if (typeof prevOnLoad === 'function') prevOnLoad.call(sharedLogoImg, ev);
      logoTex.needsUpdate = true;
      paintCoinFace(coinCtx, sharedLogoImg);
      coinFace.needsUpdate = true;
      paintMysteryBox(boxCtx, sharedLogoImg);
      mysteryBox.needsUpdate = true;
    };
  }

  return {
    logo: logoTex,
    coinFace,
    mysteryBox,
    contactShadow,
    platformTop: topPair.color,
    platformTopBump: topPair.bump,
    platformSide: sidePair.color,
    platformSideBump: sidePair.bump,
    bridgeTop,
    buildingWindow,
    awning,
    skyDome,
    dispose: () => {
      logoTex.dispose();
      coinFace.dispose();
      mysteryBox.dispose();
      contactShadow.dispose();
      topPair.color.dispose();
      topPair.bump.dispose();
      sidePair.color.dispose();
      sidePair.bump.dispose();
      bridgeTop.dispose();
      buildingWindow.dispose();
      awning.dispose();
      skyDome.dispose();
    },
  };
}

let cachedLogoImage: HTMLImageElement | null = null;
export function getSharedEarnOSLogoImage(): HTMLImageElement {
  if (!cachedLogoImage) {
    cachedLogoImage = new Image();
    cachedLogoImage.crossOrigin = 'anonymous';
    cachedLogoImage.src = EARNOS_LOGO_PATH;
  }
  return cachedLogoImage;
}
