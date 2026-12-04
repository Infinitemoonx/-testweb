import type { CardItem } from '../types/card';
import type { DeveloperProfile, GlyphData, ImageRecord, PcbSceneData } from '../types/pcb';
import { DevCardRenderer } from './DevCardRenderer';
import { SupporterCardRenderer } from './SupporterCardRenderer';
import { tracePathOnCanvas, type PointMapper } from './geometryUtils';

const PX_PER_MM = 22; // 85mm x 54mm -> 1870 x 1188 px
const DEG2RAD = Math.PI / 180;

/** 所有卡片统一采用的深蓝（#143c66）+ 白色配色 */
export const UNIFIED_PCB_PALETTE = {
  maskColor: '#143c66',
  maskOverCopperColor: '#1e4e80',
  copperStart: '#ffffff',
  copperMid: '#f2f6fa',
  copperEnd: '#ffffff',
  silkColor: '#e8f0f8',
} as const;

interface FaceMasks {
  copper: HTMLCanvasElement;
  maskOpening: HTMLCanvasElement;
  silk: HTMLCanvasElement;
  holes: HTMLCanvasElement;
}

let sceneDataPromise: Promise<PcbSceneData> | null = null;
let baseTopCache: { data: PcbSceneData; texW: number; texH: number; masks: FaceMasks } | null = null;
let cachedBackUrl: string | null = null;
let backUrlPromise: Promise<string> | null = null;
const frontUrlCache = new Map<string, string>();
const devRenderer = new DevCardRenderer();
const supporterRenderer = new SupporterCardRenderer();

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function cloneMasks(src: FaceMasks, w: number, h: number): FaceMasks {
  const copy = (c: HTMLCanvasElement) => {
    const dst = createCanvas(w, h);
    dst.getContext('2d')!.drawImage(c, 0, 0);
    return dst;
  };
  return {
    copper: copy(src.copper),
    maskOpening: copy(src.maskOpening),
    silk: copy(src.silk),
    holes: src.holes,
  };
}

async function loadPcbSceneData(): Promise<PcbSceneData> {
  if (!sceneDataPromise) {
    sceneDataPromise = fetch('./data/pcb-scene.json').then((res) => {
      if (!res.ok) throw new Error(`Failed to load pcb-scene.json (${res.status})`);
      return res.json() as Promise<PcbSceneData>;
    });
  }
  return sceneDataPromise;
}

function makeMapper(data: PcbSceneData, side: 'top' | 'bottom'): PointMapper {
  const hw = data.board.width * 0.5;
  const hh = data.board.height * 0.5;
  if (side === 'top') {
    return (x, y) => [(x + hw) * PX_PER_MM, (hh - y) * PX_PER_MM];
  }
  // CSS rotateY(180deg) mirrors horizontally when flipping card around Y axis
  return (x, y) => [(hw - x) * PX_PER_MM, (hh - y) * PX_PER_MM];
}

function drawImageRecord(
  ctx: CanvasRenderingContext2D,
  im: ImageRecord,
  mapPt: PointMapper
): void {
  const [minX, minY, maxX, maxY] = im.bounds;
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const isBottomLayer = im.layer === 2 || im.layer === 4 || im.layer === 6;
  const rotRad = (im.rot || 0) * DEG2RAD;
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);

  const imageMapper: PointMapper = (px, py) => {
    const lx = ((px - minX) / spanX) * im.w * (isBottomLayer ? -1 : 1);
    const ly = -((maxY - py) / spanY) * im.h;
    const wx = im.x + lx * cos - ly * sin;
    const wy = im.y + lx * sin + ly * cos;
    return mapPt(wx, wy);
  };

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (const subpath of im.paths) {
    tracePathOnCanvas(ctx, subpath, imageMapper, true);
  }
  ctx.fill('evenodd');
  ctx.restore();
}

function drawGlyph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rotDeg: number,
  layer: number,
  glyph: GlyphData,
  mapPt: PointMapper
): void {
  const isBottomLayer = layer === 2 || layer === 4 || layer === 6;
  const rad = (rotDeg || 0) * DEG2RAD;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const glyphMapper: PointMapper = (gx, gy) => {
    const lx = gx * glyph.scale * (isBottomLayer ? -1 : 1);
    const ly = gy * glyph.scale;
    const wx = x + lx * cos - ly * sin;
    const wy = y + lx * sin + ly * cos;
    return mapPt(wx, wy);
  };

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (const subpath of glyph.paths) {
    tracePathOnCanvas(ctx, subpath, glyphMapper, true);
  }
  ctx.fill('evenodd');
  ctx.restore();
}

function drawAsciiText(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  sizeMm: number,
  rotDeg: number,
  side: 'top' | 'bottom',
  mapPt: PointMapper
): void {
  const lines = text.split('\n');
  const fontSizePx = sizeMm * PX_PER_MM * 1.12;
  const lineHeightMm = sizeMm * 1.2;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${fontSizePx.toFixed(1)}px "JetBrains Mono", "Consolas", "Microsoft YaHei", monospace`;
  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'left';

  for (let idx = 0; idx < lines.length; idx++) {
    const lineY = y + (lines.length - 1 - idx) * lineHeightMm;
    const [cx, cy] = mapPt(x, lineY);
    ctx.save();
    ctx.translate(cx, cy);
    if (rotDeg) {
      const angleSign = side === 'top' ? -1 : 1;
      ctx.rotate(angleSign * rotDeg * DEG2RAD);
    }
    ctx.fillText(lines[idx], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * 在卡片背面左侧绘制 ENIG 沉金圆角方形「U」图标，并与校徽并列，中间以白线分隔
 */
function drawBottomProductLogo(
  copperCtx: CanvasRenderingContext2D,
  maskCtx: CanvasRenderingContext2D,
  mapPt: PointMapper
): void {
  const centerX = 30.6;
  const centerY = 2.0;
  const halfSize = 5.4;

  const dividerX = 23.0;
  const dividerHalfH = 5.2;
  const dividerW = 0.35;

  const traceSquircle = (ctx: CanvasRenderingContext2D, half: number, exp = 4.2) => {
    const steps = 72;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const ct = Math.cos(t);
      const st = Math.sin(t);
      const lx = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / exp) * half;
      const ly = Math.sign(st) * Math.pow(Math.abs(st), 2 / exp) * half;
      const [px, py] = mapPt(centerX + lx, centerY + ly);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  const punchLogoCutout = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';

    const legX = 0.39 * halfSize;
    const topY = 0.45 * halfSize;
    const arcCenterY = -0.14 * halfSize;
    const arcR = legX;
    const strokeMm = 0.21 * halfSize;

    ctx.lineWidth = strokeMm * PX_PER_MM;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const [pTopL_x, pTopL_y] = mapPt(centerX - legX, centerY + topY);
    ctx.moveTo(pTopL_x, pTopL_y);
    const [pMidL_x, pMidL_y] = mapPt(centerX - legX, centerY + arcCenterY);
    ctx.lineTo(pMidL_x, pMidL_y);

    const arcSteps = 32;
    for (let i = 1; i <= arcSteps; i++) {
      const a = Math.PI + (i / arcSteps) * Math.PI;
      const lx = Math.cos(a) * arcR;
      const ly = arcCenterY + Math.sin(a) * arcR;
      const [ax, ay] = mapPt(centerX + lx, centerY + ly);
      ctx.lineTo(ax, ay);
    }

    const [pTopR_x, pTopR_y] = mapPt(centerX + legX, centerY + topY);
    ctx.lineTo(pTopR_x, pTopR_y);
    ctx.stroke();

    const barHalfW = 0.22 * halfSize;
    const barBotY = 0.055 * halfSize;
    const barTopY = 0.215 * halfSize;
    const [b1x, b1y] = mapPt(centerX - barHalfW, centerY + barBotY);
    const [b2x, b2y] = mapPt(centerX + barHalfW, centerY + barTopY);
    ctx.fillRect(
      Math.min(b1x, b2x),
      Math.min(b1y, b2y),
      Math.abs(b2x - b1x),
      Math.abs(b2y - b1y)
    );

    ctx.restore();
  };

  for (const ctx of [copperCtx, maskCtx]) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    traceSquircle(ctx, halfSize);
    ctx.fill();
    ctx.restore();
    punchLogoCutout(ctx);

    // 垂直白色分隔线（位于产品 icon 与校徽之间）
    const [dx1, dy1] = mapPt(dividerX - dividerW * 0.5, centerY + dividerHalfH);
    const [dx2, dy2] = mapPt(dividerX + dividerW * 0.5, centerY - dividerHalfH);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(
      Math.min(dx1, dx2),
      Math.min(dy1, dy2),
      Math.abs(dx2 - dx1),
      Math.abs(dy2 - dy1)
    );
    ctx.restore();
  }
}

function rasterizeFaceMasks(
  data: PcbSceneData,
  side: 'top' | 'bottom',
  texW: number,
  texH: number
): FaceMasks {
  const copper = createCanvas(texW, texH);
  const maskOpening = createCanvas(texW, texH);
  const silk = createCanvas(texW, texH);
  const holes = createCanvas(texW, texH);

  const cCtx = copper.getContext('2d')!;
  const mCtx = maskOpening.getContext('2d')!;
  const sCtx = silk.getContext('2d')!;
  const hCtx = holes.getContext('2d')!;

  const mapPt = makeMapper(data, side);
  const copperLayer = side === 'top' ? 1 : 2;
  const silkLayer = side === 'top' ? 3 : 4;
  const maskLayer = side === 'top' ? 5 : 6;
  const compLayerTarget = side === 'top' ? 1 : 2;

  const getCtx = (layer: number): CanvasRenderingContext2D | null => {
    if (layer === copperLayer) return cCtx;
    if (layer === silkLayer) return sCtx;
    if (layer === maskLayer) return mCtx;
    return null;
  };

  // 1. POLY
  for (const poly of data.polys) {
    if (poly.layer === 3) continue;
    const ctx = getCtx(poly.layer);
    if (!ctx) continue;
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, poly.width * PX_PER_MM);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    tracePathOnCanvas(ctx, poly.path, mapPt, false);
    ctx.stroke();
    ctx.restore();
  }

  // 2. FILL
  for (const fill of data.fills) {
    if (fill.layer === 3) continue;
    if (fill.layer === 12) {
      hCtx.save();
      hCtx.fillStyle = '#ffffff';
      hCtx.beginPath();
      for (const p of fill.paths) {
        tracePathOnCanvas(hCtx, p, mapPt, true);
      }
      hCtx.fill('evenodd');
      hCtx.restore();
      continue;
    }
    const ctx = getCtx(fill.layer);
    if (!ctx) continue;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (const p of fill.paths) {
      tracePathOnCanvas(ctx, p, mapPt, true);
    }
    ctx.fill('evenodd');
    ctx.restore();
  }

  // 3. IMAGE records (top: UPC logo + campus sculpture; bottom: emblem, title, motto)
  for (const im of data.images) {
    const ctx = getCtx(im.layer);
    if (!ctx) continue;
    if (side === 'bottom' && im.w === 25) {
      const scaledW = 12.0;
      const scaledH = scaledW * (im.h / im.w);
      drawImageRecord(
        ctx,
        { ...im, x: 20.8, y: 2.0 + scaledH * 0.5, w: scaledW, h: scaledH },
        mapPt
      );
    } else {
      drawImageRecord(ctx, im, mapPt);
    }
  }

  // 4. STRING records
  for (const st of data.strings) {
    const ctx = getCtx(st.layer);
    if (!ctx) continue;
    if (st.glyph) {
      drawGlyph(ctx, st.x, st.y, st.rot, st.layer, st.glyph, mapPt);
    } else {
      drawAsciiText(ctx, st.x, st.y, st.text, st.size, st.rot, side, mapPt);
    }
  }

  // 5. VIA pads & holes
  for (const via of data.vias) {
    const [vx, vy] = mapPt(via.x, via.y);
    const padR = Math.max(1.5, via.padDiameter * 0.5 * PX_PER_MM);
    const holeR = Math.max(0.8, via.holeDiameter * 0.5 * PX_PER_MM);

    cCtx.fillStyle = '#ffffff';
    cCtx.beginPath();
    cCtx.arc(vx, vy, padR, 0, Math.PI * 2);
    cCtx.fill();

    mCtx.fillStyle = '#ffffff';
    mCtx.beginPath();
    mCtx.arc(vx, vy, padR + 0.04 * PX_PER_MM, 0, Math.PI * 2);
    mCtx.fill();

    hCtx.fillStyle = '#ffffff';
    hCtx.beginPath();
    hCtx.arc(vx, vy, holeR, 0, Math.PI * 2);
    hCtx.fill();
  }

  // 6. Bottom-side MARK3 fiducial pad & product U logo
  if (side === 'bottom') {
    for (const comp of data.components) {
      const fp = data.footprints[comp.footprintId];
      if (!fp || comp.layer !== compLayerTarget) continue;
      const compRad = comp.rot * DEG2RAD;
      const cCos = Math.cos(compRad);
      const cSin = Math.sin(compRad);

      for (const pad of fp.pads) {
        if (!pad.shape) continue;
        const px = comp.x + -pad.x * cCos - pad.y * cSin;
        const py = comp.y + -pad.x * cSin + pad.y * cCos;
        const [cx, cy] = mapPt(px, py);

        for (const [targetCtx, expandMm] of [
          [cCtx, 0] as const,
          [mCtx, 0.05] as const,
        ]) {
          targetCtx.save();
          targetCtx.fillStyle = '#ffffff';
          if (pad.shape.kind === 'ELLIPSE') {
            const rx = (pad.shape.w * 0.5 + expandMm) * PX_PER_MM;
            const ry = (pad.shape.h * 0.5 + expandMm) * PX_PER_MM;
            targetCtx.beginPath();
            targetCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            targetCtx.fill();
          } else {
            const wPx = (pad.shape.w + expandMm * 2) * PX_PER_MM;
            const hPx = (pad.shape.h + expandMm * 2) * PX_PER_MM;
            targetCtx.fillRect(cx - wPx * 0.5, cy - hPx * 0.5, wPx, hPx);
          }
          targetCtx.restore();
        }
      }
    }

    drawBottomProductLogo(cCtx, mCtx, mapPt);
  }

  return { copper, maskOpening, silk, holes };
}

function compositeFace(
  masks: FaceMasks,
  texW: number,
  texH: number,
  avatarCanvas?: HTMLCanvasElement
): string {
  const out = createCanvas(texW, texH);
  const ctx = out.getContext('2d')!;
  const scratch = createCanvas(texW, texH);
  const sCtx = scratch.getContext('2d')!;

  // 1. Deep blue (#143c66) soldermask base
  ctx.fillStyle = UNIFIED_PCB_PALETTE.maskColor;
  ctx.fillRect(0, 0, texW, texH);

  // Subtle satin sheen
  const bgSheen = ctx.createLinearGradient(0, 0, texW, texH);
  bgSheen.addColorStop(0, 'rgba(255,255,255,0.035)');
  bgSheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  bgSheen.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = bgSheen;
  ctx.fillRect(0, 0, texW, texH);

  // 2. Copper under soldermask (subtle raised traces & inactive matrix pads)
  sCtx.clearRect(0, 0, texW, texH);
  sCtx.globalCompositeOperation = 'source-over';
  sCtx.drawImage(masks.copper, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = UNIFIED_PCB_PALETTE.maskOverCopperColor;
  sCtx.fillRect(0, 0, texW, texH);
  ctx.drawImage(scratch, 0, 0);

  // 3. Exposed ENIG Gold finish = copper ∩ maskOpening
  sCtx.clearRect(0, 0, texW, texH);
  sCtx.globalCompositeOperation = 'source-over';
  sCtx.drawImage(masks.copper, 0, 0);
  sCtx.globalCompositeOperation = 'destination-in';
  sCtx.drawImage(masks.maskOpening, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  const metalGrad = sCtx.createLinearGradient(0, 0, texW, texH);
  metalGrad.addColorStop(0, UNIFIED_PCB_PALETTE.copperStart);
  metalGrad.addColorStop(0.5, UNIFIED_PCB_PALETTE.copperMid);
  metalGrad.addColorStop(1, UNIFIED_PCB_PALETTE.copperEnd);
  sCtx.fillStyle = metalGrad;
  sCtx.fillRect(0, 0, texW, texH);
  ctx.drawImage(scratch, 0, 0);

  // 4. Full-color circular developer avatar overlay
  if (avatarCanvas) {
    ctx.drawImage(avatarCanvas, 0, 0);
  }

  // 5. Crisp white silkscreen
  sCtx.clearRect(0, 0, texW, texH);
  sCtx.globalCompositeOperation = 'source-over';
  sCtx.drawImage(masks.silk, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = UNIFIED_PCB_PALETTE.silkColor;
  sCtx.fillRect(0, 0, texW, texH);
  ctx.drawImage(scratch, 0, 0);

  // 6. Mounting / via drill holes
  sCtx.clearRect(0, 0, texW, texH);
  sCtx.globalCompositeOperation = 'source-over';
  sCtx.drawImage(masks.holes, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = '#081a2e';
  sCtx.fillRect(0, 0, texW, texH);
  ctx.drawImage(scratch, 0, 0);

  return out.toDataURL('image/png');
}

function toDeveloperProfile(card: CardItem): DeveloperProfile {
  return {
    id: card.id,
    badgeNo: card.badgeNo,
    name: card.title,
    enName: card.enName,
    handle: card.handle,
    role: card.subtitle,
    department: card.department,
    period: card.period,
    tags: card.tags,
    stats: card.stats,
    contributions: card.contributions,
    avatarUrl: card.avatarUrl,
    seed: card.seed,
  };
}

function cardRenderKey(card: CardItem): string {
  return JSON.stringify({
    variant: card.variant,
    badgeNo: card.badgeNo,
    title: card.title,
    enName: card.enName,
    handle: card.handle,
    subtitle: card.subtitle,
    department: card.department,
    period: card.period,
    tags: card.tags,
    stats: card.stats,
    contributions: card.contributions,
    avatarUrl: card.avatarUrl,
    seed: card.seed,
  });
}

async function ensureBaseTop() {
  if (baseTopCache) return baseTopCache;
  const data = await loadPcbSceneData();
  const texW = Math.round(data.board.width * PX_PER_MM);
  const texH = Math.round(data.board.height * PX_PER_MM);
  const masks = rasterizeFaceMasks(data, 'top', texW, texH);
  baseTopCache = { data, texW, texH, masks };
  return baseTopCache;
}

export async function renderPcbFrontTexture(card: CardItem): Promise<string> {
  const key = cardRenderKey(card);
  const cached = frontUrlCache.get(key);
  if (cached) return cached;

  const base = await ensureBaseTop();
  const work = cloneMasks(base.masks, base.texW, base.texH);
  const avatarCanvas = createCanvas(base.texW, base.texH);

  const profile = toDeveloperProfile(card);
  const activeRenderer = card.variant === 'supporter' ? supporterRenderer : devRenderer;
  const avatarImg = profile.avatarUrl
    ? await activeRenderer.loadAvatar(profile.avatarUrl)
    : null;

  activeRenderer.render(profile, avatarImg, {
    copperCtx: work.copper.getContext('2d')!,
    maskCtx: work.maskOpening.getContext('2d')!,
    silkCtx: work.silk.getContext('2d')!,
    avatarCtx: avatarCanvas.getContext('2d')!,
    boardWidthMm: base.data.board.width,
    boardHeightMm: base.data.board.height,
    pxPerMm: PX_PER_MM,
  });

  const url = compositeFace(work, base.texW, base.texH, avatarCanvas);
  if (frontUrlCache.size > 40) {
    const oldest = frontUrlCache.keys().next().value;
    if (oldest) frontUrlCache.delete(oldest);
  }
  frontUrlCache.set(key, url);
  return url;
}

export async function renderPcbBackTexture(): Promise<string> {
  if (cachedBackUrl) return cachedBackUrl;
  if (!backUrlPromise) {
    backUrlPromise = (async () => {
      const data = await loadPcbSceneData();
      const texW = Math.round(data.board.width * PX_PER_MM);
      const texH = Math.round(data.board.height * PX_PER_MM);
      const masks = rasterizeFaceMasks(data, 'bottom', texW, texH);
      cachedBackUrl = compositeFace(masks, texW, texH);
      return cachedBackUrl;
    })();
  }
  return backUrlPromise;
}
