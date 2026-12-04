import * as THREE from 'three';
import type {
  PcbSceneData,
  SolderMaskTheme,
  SolderMaskThemeId,
  LayerVisibility,
  ImageRecord,
  GlyphData,
  DeveloperProfile,
} from '../types/pcb';
import {
  createRoundedBoardShape,
  tracePathOnCanvas,
  PointMapper,
} from './geometryUtils';
import { DevCardRenderer } from './DevCardRenderer';

export const SOLDER_MASK_THEMES: Record<SolderMaskThemeId, SolderMaskTheme> = {
  'black-enig': {
    id: 'black-enig',
    name: '哑光黑 + 沉金',
    maskColor: '#171a20',
    maskOverCopperColor: '#252b34',
    silkColor: '#f3f5f8',
    copperFinishColor: '#e6bb53',
    substrateColor: '#5c5838',
    maskRoughness: 0.56,
  },
  'green-enig': {
    id: 'green-enig',
    name: '经典绿 + 沉金',
    maskColor: '#0f5e31',
    maskOverCopperColor: '#1b7f45',
    silkColor: '#ffffff',
    copperFinishColor: '#e6bb53',
    substrateColor: '#6d7042',
    maskRoughness: 0.42,
  },
  'blue-hasl': {
    id: 'blue-hasl',
    name: '深海蓝 + 喷锡',
    maskColor: '#0e3c78',
    maskOverCopperColor: '#1a57a6',
    silkColor: '#ffffff',
    copperFinishColor: '#d7dde5',
    substrateColor: '#6d7042',
    maskRoughness: 0.4,
  },
  'red-enig': {
    id: 'red-enig',
    name: '中国红 + 沉金',
    maskColor: '#8d191e',
    maskOverCopperColor: '#b5282e',
    silkColor: '#ffffff',
    copperFinishColor: '#e6bb53',
    substrateColor: '#6d7042',
    maskRoughness: 0.42,
  },
  'purple-enig': {
    id: 'purple-enig',
    name: '神秘紫 + 沉金',
    maskColor: '#3f1e68',
    maskOverCopperColor: '#592c91',
    silkColor: '#ffffff',
    copperFinishColor: '#e6bb53',
    substrateColor: '#6d7042',
    maskRoughness: 0.44,
  },
  'white-black': {
    id: 'white-black',
    name: '珍珠白 + 黑油字',
    maskColor: '#eaedf1',
    maskOverCopperColor: '#d7dce3',
    silkColor: '#181b20',
    copperFinishColor: '#e6bb53',
    substrateColor: '#787752',
    maskRoughness: 0.45,
  },
};

const PX_PER_MM = 40; // 85mm x 54mm -> 3400 x 2160 px
const DEG2RAD = Math.PI / 180;

interface FaceMasks {
  copper: HTMLCanvasElement;
  maskOpening: HTMLCanvasElement;
  silk: HTMLCanvasElement;
  holes: HTMLCanvasElement;
}

interface FaceTargets {
  colorCanvas: HTMLCanvasElement;
  metalCanvas: HTMLCanvasElement;
  roughCanvas: HTMLCanvasElement;
  bumpCanvas: HTMLCanvasElement;
  colorTex: THREE.CanvasTexture;
  metalTex: THREE.CanvasTexture;
  roughTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  material: THREE.MeshStandardMaterial;
}

export class PcbBoardBuilder {
  private data: PcbSceneData;
  private texW: number;
  private texH: number;
  private baseTopMasks: FaceMasks;
  private topMasks: FaceMasks;
  private botMasks: FaceMasks;
  private topAvatarCanvas: HTMLCanvasElement;
  private devCardRenderer = new DevCardRenderer();
  private topTargets!: FaceTargets;
  private botTargets!: FaceTargets;
  private scratchCanvas: HTMLCanvasElement;
  private auxCanvas: HTMLCanvasElement;
  private substrateMat!: THREE.MeshStandardMaterial;

  public readonly group = new THREE.Group();

  constructor(data: PcbSceneData) {
    this.data = data;
    this.texW = Math.round(data.board.width * PX_PER_MM);
    this.texH = Math.round(data.board.height * PX_PER_MM);
    this.scratchCanvas = this.createCanvas();
    this.auxCanvas = this.createCanvas();
    this.topAvatarCanvas = this.createCanvas();

    this.baseTopMasks = this.rasterizeFaceMasks('top');
    this.topMasks = this.cloneMasks(this.baseTopMasks);
    this.botMasks = this.rasterizeFaceMasks('bottom');
    this.buildMeshes();
  }

  private cloneMasks(src: FaceMasks): FaceMasks {
    const copy = (c: HTMLCanvasElement) => {
      const dst = this.createCanvas();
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

  public async applyDeveloperProfile(
    profile: DeveloperProfile | null,
    themeId: SolderMaskThemeId,
    visibility: LayerVisibility
  ): Promise<void> {
    // Reset working top masks from immutable base
    for (const key of ['copper', 'maskOpening', 'silk'] as const) {
      const ctx = this.topMasks[key].getContext('2d')!;
      ctx.clearRect(0, 0, this.texW, this.texH);
      ctx.drawImage(this.baseTopMasks[key], 0, 0);
    }
    const avatarCtx = this.topAvatarCanvas.getContext('2d')!;
    avatarCtx.clearRect(0, 0, this.texW, this.texH);

    if (profile) {
      const avatarImg = profile.avatarUrl
        ? await this.devCardRenderer.loadAvatar(profile.avatarUrl)
        : null;
      this.devCardRenderer.render(profile, avatarImg, {
        copperCtx: this.topMasks.copper.getContext('2d')!,
        maskCtx: this.topMasks.maskOpening.getContext('2d')!,
        silkCtx: this.topMasks.silk.getContext('2d')!,
        avatarCtx,
        boardWidthMm: this.data.board.width,
        boardHeightMm: this.data.board.height,
      });
    }

    this.updateAppearance(themeId, visibility);
  }

  private createCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.texW;
    c.height = this.texH;
    return c;
  }

  private makeMapper(side: 'top' | 'bottom'): PointMapper {
    const hw = this.data.board.width * 0.5;
    const hh = this.data.board.height * 0.5;
    if (side === 'top') {
      return (x, y) => [(x + hw) * PX_PER_MM, (hh - y) * PX_PER_MM];
    }
    return (x, y) => [(x + hw) * PX_PER_MM, (hh + y) * PX_PER_MM];
  }

  private drawImageRecord(
    ctx: CanvasRenderingContext2D,
    im: ImageRecord,
    side: 'top' | 'bottom',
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
    // Use evenodd so inner cutouts inside glyphs/illustrations remain transparent
    void side;
    ctx.fill('evenodd');
    ctx.restore();
  }

  private drawGlyph(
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

  private drawAsciiText(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    sizeMm: number,
    rotDeg: number,
    layer: number,
    side: 'top' | 'bottom',
    mapPt: PointMapper
  ): void {
    const isBottomLayer = layer === 2 || layer === 4 || layer === 6;
    const lines = text.split('\n');
    const fontSizePx = sizeMm * PX_PER_MM * 1.12;
    const lineHeightMm = sizeMm * 1.2;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 ${fontSizePx.toFixed(1)}px "JetBrains Mono", "Consolas", "Microsoft YaHei", monospace`;
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left';

    for (let idx = 0; idx < lines.length; idx++) {
      // Bottom-most line is at y, earlier lines sit higher in +y PCB coords
      const lineY = y + (lines.length - 1 - idx) * lineHeightMm;
      const [cx, cy] = mapPt(x, lineY);
      ctx.save();
      ctx.translate(cx, cy);
      if (rotDeg) {
        const angleSign = side === 'top' ? -1 : 1;
        ctx.rotate(angleSign * rotDeg * DEG2RAD);
      }
      const scaleX = isBottomLayer ? -1 : 1;
      const scaleY = side === 'bottom' ? -1 : 1;
      if (scaleX !== 1 || scaleY !== 1) {
        ctx.scale(scaleX, scaleY);
      }
      ctx.fillText(lines[idx], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  private rasterizeFaceMasks(side: 'top' | 'bottom'): FaceMasks {
    const copper = this.createCanvas();
    const maskOpening = this.createCanvas();
    const silk = this.createCanvas();
    const holes = this.createCanvas();

    const cCtx = copper.getContext('2d')!;
    const mCtx = maskOpening.getContext('2d')!;
    const sCtx = silk.getContext('2d')!;
    const hCtx = holes.getContext('2d')!;

    const mapPt = this.makeMapper(side);
    const copperLayer = side === 'top' ? 1 : 2;
    const silkLayer = side === 'top' ? 3 : 4;
    const maskLayer = side === 'top' ? 5 : 6;
    const compLayerTarget = side === 'top' ? 1 : 2;

    const getCtxForLayer = (layer: number): CanvasRenderingContext2D | null => {
      if (layer === copperLayer) return cCtx;
      if (layer === silkLayer) return sCtx;
      if (layer === maskLayer) return mCtx;
      return null;
    };

    // 1. POLY records (skip layer 3 TOP_SILK map white lines)
    for (const poly of this.data.polys) {
      if (poly.layer === 3) continue;
      const ctx = getCtxForLayer(poly.layer);
      if (!ctx) continue;
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, poly.width * PX_PER_MM);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      tracePathOnCanvas(ctx, poly.path, mapPt, false);
      ctx.stroke();
      ctx.restore();
    }

    // 2. FILL records (skip layer 3 TOP_SILK white map shapes)
    for (const fill of this.data.fills) {
      if (fill.layer === 3) continue;
      if (fill.layer === 12) {
        // Multi-layer hole (e.g. lanyard hole) -> punch out + copper ring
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
      const ctx = getCtxForLayer(fill.layer);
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

    // 3. IMAGE records
    for (const im of this.data.images) {
      const ctx = getCtxForLayer(im.layer);
      if (!ctx) continue;
      this.drawImageRecord(ctx, im, side, mapPt);
    }

    // 4. STRING records
    for (const st of this.data.strings) {
      const ctx = getCtxForLayer(st.layer);
      if (!ctx) continue;
      if (st.glyph) {
        this.drawGlyph(ctx, st.x, st.y, st.rot, st.layer, st.glyph, mapPt);
      } else {
        this.drawAsciiText(ctx, st.x, st.y, st.text, st.size, st.rot, st.layer, side, mapPt);
      }
    }

    // 5. VIA pads & drill holes
    for (const via of this.data.vias) {
      const [vx, vy] = mapPt(via.x, via.y);
      const padR = Math.max(2, (via.padDiameter * 0.5) * PX_PER_MM);
      const holeR = Math.max(1, (via.holeDiameter * 0.5) * PX_PER_MM);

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

    // 6. Component PADs & Silkscreen (omitted on Top layer per clean map view; keep Bottom pads & visible building labels)
    for (const comp of this.data.components) {
      const fp = this.data.footprints[comp.footprintId];
      const isBottomComp = comp.layer === 2;

      if (fp && isBottomComp && comp.layer === compLayerTarget) {
        const compRad = comp.rot * DEG2RAD;
        const cCos = Math.cos(compRad);
        const cSin = Math.sin(compRad);

        // Draw SMD pads onto Copper + SolderMask Opening
        for (const pad of fp.pads) {
          if (!pad.shape) continue;
          const localPadX = isBottomComp ? -pad.x : pad.x;
          const px = comp.x + localPadX * cCos - pad.y * cSin;
          const py = comp.y + localPadX * cSin + pad.y * cCos;
          const totalRot = (comp.rot + (pad.rot || 0)) * DEG2RAD;
          const [cx, cy] = mapPt(px, py);

          const drawPad = (targetCtx: CanvasRenderingContext2D, expandMm: number) => {
            targetCtx.save();
            targetCtx.translate(cx, cy);
            const canvasAngle = side === 'top' ? -totalRot : totalRot;
            targetCtx.rotate(canvasAngle);
            targetCtx.fillStyle = '#ffffff';

            if (pad.shape!.kind === 'RECT') {
              const wPx = (pad.shape!.w + expandMm * 2) * PX_PER_MM;
              const hPx = (pad.shape!.h + expandMm * 2) * PX_PER_MM;
              const rPx = Math.min(pad.shape!.r * PX_PER_MM, wPx * 0.5, hPx * 0.5);
              targetCtx.beginPath();
              if (rPx > 0.2) {
                targetCtx.roundRect(-wPx * 0.5, -hPx * 0.5, wPx, hPx, rPx);
              } else {
                targetCtx.rect(-wPx * 0.5, -hPx * 0.5, wPx, hPx);
              }
              targetCtx.fill();
            } else {
              const rx = (pad.shape!.w * 0.5 + expandMm) * PX_PER_MM;
              const ry = (pad.shape!.h * 0.5 + expandMm) * PX_PER_MM;
              targetCtx.beginPath();
              targetCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
              targetCtx.fill();
            }
            targetCtx.restore();
          };

          drawPad(cCtx, 0);
          drawPad(mCtx, 0.05);
        }
      }

      // Draw visible building label (Designator) onto its target silkscreen layer
      if (comp.label && comp.label.layer === silkLayer) {
        if (comp.label.glyph) {
          this.drawGlyph(
            sCtx,
            comp.label.x,
            comp.label.y,
            comp.label.rot,
            comp.label.layer,
            comp.label.glyph,
            mapPt
          );
        } else {
          this.drawAsciiText(
            sCtx,
            comp.label.x,
            comp.label.y,
            comp.label.text,
            comp.label.size,
            comp.label.rot,
            comp.label.layer,
            side,
            mapPt
          );
        }
      }
    }

    // 7. Bottom-side Product Logo (bottom-right corner, diagonal balance with top-left CUID)
    //    Rendered as ENIG/HASL exposed metal squircle with active soldermask cutout so it adapts to all themes.
    if (side === 'bottom') {
      this.drawBottomProductLogo(cCtx, mCtx, mapPt);
    }

    return { copper, maskOpening, silk, holes };
  }

  /**
   * Draw the team product icon (squircle + rounded U + horizontal bar) on the bottom face.
   * Uses exposed copper finish (gold/silver) with soldermask cutout so it adapts automatically
   * to the selected board theme.
   */
  private drawBottomProductLogo(
    copperCtx: CanvasRenderingContext2D,
    maskCtx: CanvasRenderingContext2D,
    mapPt: PointMapper
  ): void {
    // Bottom-center placement on the back side
    const centerX = 0;
    const centerY = -18.6;
    const halfSize = 3.9; // 7.8 x 7.8 mm

    // Superellipse (squircle) path helper: |x|^n + |y|^n = 1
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

    // Punch out the rounded 'U' and inner horizontal bar
    const punchLogoCutout = (ctx: CanvasRenderingContext2D) => {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';

      // Bold U stroke with semicircular rounded top caps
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

      // Bottom semicircle from left (-legX) through bottom (-arcR) to right (+legX)
      const arcSteps = 32;
      for (let i = 1; i <= arcSteps; i++) {
        const a = Math.PI + (i / arcSteps) * Math.PI; // PI -> 2*PI (sin <= 0 -> bottom)
        const lx = Math.cos(a) * arcR;
        const ly = arcCenterY + Math.sin(a) * arcR;
        const [ax, ay] = mapPt(centerX + lx, centerY + ly);
        ctx.lineTo(ax, ay);
      }

      const [pTopR_x, pTopR_y] = mapPt(centerX + legX, centerY + topY);
      ctx.lineTo(pTopR_x, pTopR_y);
      ctx.stroke();

      // Inner horizontal bar (centered between the two U legs)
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
    }
  }

  private buildMeshes(): void {
    const { width, height, cornerRadius, thickness } = this.data.board;
    const coreThickness = thickness - 0.06;

    // 1. FR4 Core Substrate with real punched holes
    const boardShape = createRoundedBoardShape(width, height, cornerRadius);
    for (const fill of this.data.fills) {
      if (fill.layer !== 12) continue;
      for (const p of fill.paths) {
        if (p[0] === 'CIRCLE') {
          const hole = new THREE.Path();
          hole.absarc(p[1] as number, p[2] as number, p[3] as number, 0, Math.PI * 2, true);
          boardShape.holes.push(hole);
        }
      }
    }
    for (const via of this.data.vias) {
      const hole = new THREE.Path();
      hole.absarc(via.x, via.y, via.holeDiameter * 0.5, 0, Math.PI * 2, true);
      boardShape.holes.push(hole);
    }

    const extrudeGeo = new THREE.ExtrudeGeometry(boardShape, {
      depth: coreThickness,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
      curveSegments: 24,
    });
    // Orient Shape (X, Y) -> (X, -Z), Depth Z -> Y
    extrudeGeo.rotateX(-Math.PI / 2);
    extrudeGeo.translate(0, -coreThickness * 0.5, 0);

    this.substrateMat = new THREE.MeshStandardMaterial({
      color: '#5c5838',
      roughness: 0.72,
      metalness: 0.04,
    });
    const fr4Mesh = new THREE.Mesh(extrudeGeo, this.substrateMat);
    fr4Mesh.castShadow = true;
    fr4Mesh.receiveShadow = true;
    fr4Mesh.name = 'FR4_Core';
    this.group.add(fr4Mesh);

    // Inner plated barrel lining for the 2mm corner hole
    for (const fill of this.data.fills) {
      if (fill.layer !== 12) continue;
      for (const p of fill.paths) {
        if (p[0] === 'CIRCLE') {
          const r = p[3] as number;
          const barrelGeo = new THREE.CylinderGeometry(r, r, thickness + 0.01, 32, 1, true);
          const barrelMat = new THREE.MeshStandardMaterial({
            color: '#c9a648',
            metalness: 0.85,
            roughness: 0.28,
            side: THREE.BackSide,
          });
          const barrel = new THREE.Mesh(barrelGeo, barrelMat);
          barrel.position.set(p[1] as number, 0, -(p[2] as number));
          this.group.add(barrel);
        }
      }
    }

    // 2. Top & Bottom Surface Planes (clipped by rounded board mask + holes via alpha)
    this.topTargets = this.createFaceTargets();
    this.botTargets = this.createFaceTargets();

    const surfaceY = coreThickness * 0.5 + 0.048;

    const topGeo = new THREE.PlaneGeometry(width, height);
    topGeo.rotateX(-Math.PI / 2);
    const topMesh = new THREE.Mesh(topGeo, this.topTargets.material);
    topMesh.position.y = surfaceY;
    topMesh.receiveShadow = true;
    topMesh.name = 'PCB_Top_Surface';
    this.group.add(topMesh);

    const botGeo = new THREE.PlaneGeometry(width, height);
    botGeo.rotateX(Math.PI / 2);
    const botMesh = new THREE.Mesh(botGeo, this.botTargets.material);
    botMesh.position.y = -surfaceY;
    botMesh.receiveShadow = true;
    botMesh.name = 'PCB_Bottom_Surface';
    this.group.add(botMesh);
  }

  private createFaceTargets(): FaceTargets {
    const colorCanvas = this.createCanvas();
    const metalCanvas = this.createCanvas();
    const roughCanvas = this.createCanvas();
    const bumpCanvas = this.createCanvas();

    const makeTex = (canvas: HTMLCanvasElement, isColor = false) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.anisotropy = 8;
      tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      return tex;
    };

    const colorTex = makeTex(colorCanvas, true);
    const metalTex = makeTex(metalCanvas, false);
    const roughTex = makeTex(roughCanvas, false);
    const bumpTex = makeTex(bumpCanvas, false);

    const material = new THREE.MeshStandardMaterial({
      map: colorTex,
      metalnessMap: metalTex,
      roughnessMap: roughTex,
      bumpMap: bumpTex,
      bumpScale: 0.045,
      metalness: 1.0,
      roughness: 1.0,
      alphaTest: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    return {
      colorCanvas,
      metalCanvas,
      roughCanvas,
      bumpCanvas,
      colorTex,
      metalTex,
      roughTex,
      bumpTex,
      material,
    };
  }

  private tintMask(maskCanvas: HTMLCanvasElement, color: string): HTMLCanvasElement {
    const sCtx = this.scratchCanvas.getContext('2d')!;
    sCtx.globalCompositeOperation = 'source-over';
    sCtx.clearRect(0, 0, this.texW, this.texH);
    sCtx.drawImage(maskCanvas, 0, 0);
    sCtx.globalCompositeOperation = 'source-in';
    sCtx.fillStyle = color;
    sCtx.fillRect(0, 0, this.texW, this.texH);
    sCtx.globalCompositeOperation = 'source-over';
    return this.scratchCanvas;
  }

  private composeFace(
    masks: FaceMasks,
    targets: FaceTargets,
    theme: SolderMaskTheme,
    showCopper: boolean,
    showMask: boolean,
    showSilk: boolean,
    avatarCanvas?: HTMLCanvasElement
  ): void {
    const W = this.texW;
    const H = this.texH;
    const { width, height, cornerRadius } = this.data.board;
    const rPx = cornerRadius * PX_PER_MM;

    const cCtx = targets.colorCanvas.getContext('2d')!;
    const mCtx = targets.metalCanvas.getContext('2d')!;
    const rCtx = targets.roughCanvas.getContext('2d')!;
    const bCtx = targets.bumpCanvas.getContext('2d')!;

    // Reset all canvases
    for (const ctx of [cCtx, mCtx, rCtx, bCtx]) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);
    }

    // Helper for rounded board clip
    const clipBoard = (ctx: CanvasRenderingContext2D) => {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, width * PX_PER_MM, height * PX_PER_MM, rPx);
      ctx.clip();
    };

    const roughMaskHex = this.grayHex(theme.maskRoughness);
    const roughSubHex = this.grayHex(0.76);
    const roughMetalHex = this.grayHex(0.2);
    const roughSilkHex = this.grayHex(0.78);

    // 1. Base FR4 Substrate
    clipBoard(cCtx);
    cCtx.fillStyle = theme.substrateColor;
    cCtx.fillRect(0, 0, W, H);

    mCtx.fillStyle = '#000000';
    mCtx.fillRect(0, 0, W, H);

    rCtx.fillStyle = roughSubHex;
    rCtx.fillRect(0, 0, W, H);

    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, 0, W, H);

    // 2. Copper Layer (underneath soldermask first, or bare copper if no mask)
    if (showCopper) {
      cCtx.drawImage(this.tintMask(masks.copper, theme.copperFinishColor), 0, 0);
      mCtx.drawImage(this.tintMask(masks.copper, '#ebe8e0'), 0, 0);
      rCtx.drawImage(this.tintMask(masks.copper, roughMetalHex), 0, 0);
      bCtx.drawImage(this.tintMask(masks.copper, '#969696'), 0, 0);
    }

    // 3. Solder Mask Layer (covers everything EXCEPT masks.maskOpening!)
    if (showMask) {
      // Build inverse soldermask shape in scratchCanvas? Even simpler:
      // Draw soldermask onto a temporary pass, erase maskOpening, and composite!
      // Wait: we can draw soldermask directly, except where maskOpening is!
      // Let's build the "soldermask coverage" mask in scratchCanvas:
      const sCtx = this.scratchCanvas.getContext('2d')!;
      sCtx.globalCompositeOperation = 'source-over';
      sCtx.clearRect(0, 0, W, H);
      sCtx.fillStyle = theme.maskColor;
      sCtx.fillRect(0, 0, W, H);

      // Tint copper-under-mask slightly brighter where copper exists
      if (showCopper) {
        sCtx.globalCompositeOperation = 'source-atop';
        const tc = this.auxCanvas.getContext('2d')!;
        tc.globalCompositeOperation = 'source-over';
        tc.clearRect(0, 0, W, H);
        tc.drawImage(masks.copper, 0, 0);
        tc.globalCompositeOperation = 'source-in';
        tc.fillStyle = theme.maskOverCopperColor;
        tc.fillRect(0, 0, W, H);
        tc.globalCompositeOperation = 'source-over';
        sCtx.drawImage(this.auxCanvas, 0, 0);
      }

      // Punch out soldermask openings (exposed gold/silver pads & map art!)
      sCtx.globalCompositeOperation = 'destination-out';
      sCtx.drawImage(masks.maskOpening, 0, 0);
      sCtx.globalCompositeOperation = 'source-over';

      // Composite soldermask onto color canvas
      cCtx.drawImage(this.scratchCanvas, 0, 0);

      // Update metalness, roughness, bump ONLY where soldermask actually covers!
      // Convert scratchCanvas to pure alpha mask of covered soldermask
      sCtx.globalCompositeOperation = 'source-in';
      sCtx.fillStyle = '#000000';
      sCtx.fillRect(0, 0, W, H);
      sCtx.globalCompositeOperation = 'source-over';
      mCtx.drawImage(this.scratchCanvas, 0, 0);

      sCtx.globalCompositeOperation = 'source-in';
      sCtx.fillStyle = roughMaskHex;
      sCtx.fillRect(0, 0, W, H);
      sCtx.globalCompositeOperation = 'source-over';
      rCtx.drawImage(this.scratchCanvas, 0, 0);

      sCtx.globalCompositeOperation = 'source-in';
      sCtx.fillStyle = '#686868';
      sCtx.fillRect(0, 0, W, H);
      sCtx.globalCompositeOperation = 'source-over';
      bCtx.drawImage(this.scratchCanvas, 0, 0);
    }

    // 4. Silkscreen Layer
    if (showSilk) {
      cCtx.drawImage(this.tintMask(masks.silk, theme.silkColor), 0, 0);
      mCtx.drawImage(this.tintMask(masks.silk, '#000000'), 0, 0);
      rCtx.drawImage(this.tintMask(masks.silk, roughSilkHex), 0, 0);
      bCtx.drawImage(this.tintMask(masks.silk, '#ebebe0'), 0, 0);
    }

    // 4.5 Full-color UV-printed Avatar Overlay (Top face only)
    if (avatarCanvas && showSilk) {
      cCtx.drawImage(avatarCanvas, 0, 0);
      mCtx.drawImage(this.tintMask(avatarCanvas, '#000000'), 0, 0);
      rCtx.drawImage(this.tintMask(avatarCanvas, this.grayHex(0.45)), 0, 0);
      bCtx.drawImage(this.tintMask(avatarCanvas, '#b8b8b8'), 0, 0);
    }

    // 5. Cut out corner rounded shape & drill holes cleanly (alpha = 0 outside)
    cCtx.restore();
    cCtx.globalCompositeOperation = 'destination-in';
    cCtx.fillStyle = '#ffffff';
    cCtx.beginPath();
    cCtx.roundRect(0, 0, width * PX_PER_MM, height * PX_PER_MM, rPx);
    cCtx.fill();

    cCtx.globalCompositeOperation = 'destination-out';
    cCtx.drawImage(masks.holes, 0, 0);
    cCtx.globalCompositeOperation = 'source-over';

    targets.colorTex.needsUpdate = true;
    targets.metalTex.needsUpdate = true;
    targets.roughTex.needsUpdate = true;
    targets.bumpTex.needsUpdate = true;
  }

  private grayHex(v: number): string {
    const b = Math.max(0, Math.min(255, Math.round(v * 255)));
    const h = b.toString(16).padStart(2, '0');
    return `#${h}${h}${h}`;
  }

  public updateAppearance(themeId: SolderMaskThemeId, visibility: LayerVisibility): void {
    const theme = SOLDER_MASK_THEMES[themeId];
    this.substrateMat.color.set(theme.substrateColor);

    this.composeFace(
      this.topMasks,
      this.topTargets,
      theme,
      visibility.topCopper,
      visibility.topMask,
      visibility.topSilk,
      this.topAvatarCanvas
    );
    this.composeFace(
      this.botMasks,
      this.botTargets,
      theme,
      visibility.bottomCopper,
      visibility.bottomMask,
      visibility.bottomSilk
    );
  }
}
