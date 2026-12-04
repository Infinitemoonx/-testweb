import type { DeveloperProfile } from '../types/pcb';
import type { DevCardRenderTargets } from './DevCardRenderer';

const DEFAULT_PX_PER_MM = 40;
const FONT_SANS = '"Inter", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Consolas", "SFMono-Regular", monospace';

/**
 * 非开发者「支持者典藏卡」正面渲染器
 * - 统一采用深蓝阻焊（#143c66）+ 白色丝印/金属漆工艺
 * - 保留右上角 UPC 校名校徽与右下角雕塑线稿
 * - 替换为支持者专属铭牌：SUPPORTER CARD // COMMUNITY BACKER、致谢证书栏、
 *   感恩波形电路纹样及右上角 U 型应用标识（无代码/提交热力图）
 */
export class SupporterCardRenderer {
  private avatarCache = new Map<string, HTMLImageElement>();

  public loadAvatar(url: string): Promise<HTMLImageElement | null> {
    if (!url) return Promise.resolve(null);
    const cached = this.avatarCache.get(url);
    if (cached && cached.complete) {
      return Promise.resolve(cached);
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.avatarCache.set(url, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  public render(
    profile: DeveloperProfile,
    avatarImg: HTMLImageElement | null,
    targets: DevCardRenderTargets
  ): void {
    const { copperCtx, maskCtx, silkCtx, avatarCtx, boardWidthMm, boardHeightMm } = targets;
    const pxPerMm = targets.pxPerMm ?? DEFAULT_PX_PER_MM;
    const hw = boardWidthMm * 0.5;
    const hh = boardHeightMm * 0.5;

    const pxX = (xMm: number) => (xMm + hw) * pxPerMm;
    const pxY = (yMm: number) => (hh - yMm) * pxPerMm;
    const pxLen = (mm: number) => mm * pxPerMm;

    const drawGold = (fn: (ctx: CanvasRenderingContext2D) => void) => {
      for (const ctx of [copperCtx, maskCtx]) {
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#ffffff';
        fn(ctx);
        ctx.restore();
      }
    };

    const drawSubtleTrace = (fn: (ctx: CanvasRenderingContext2D) => void) => {
      copperCtx.save();
      copperCtx.fillStyle = '#ffffff';
      copperCtx.strokeStyle = '#ffffff';
      fn(copperCtx);
      copperCtx.restore();
    };

    const drawSilk = (fn: (ctx: CanvasRenderingContext2D) => void) => {
      silkCtx.save();
      silkCtx.fillStyle = '#ffffff';
      silkCtx.strokeStyle = '#ffffff';
      fn(silkCtx);
      silkCtx.restore();
    };

    // =========================================================================
    // 1. Subtle Copper-Under-Mask Decorative PCB Frame & Routed Traces
    // =========================================================================
    drawSubtleTrace((ctx) => {
      ctx.lineWidth = pxLen(0.22);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(pxX(-35.5), pxY(25.2));
      ctx.lineTo(pxX(17.5), pxY(25.2));
      ctx.moveTo(pxX(-40.5), pxY(20.5));
      ctx.lineTo(pxX(-40.5), pxY(-23.2));
      ctx.lineTo(pxX(-38.7), pxY(-25.0));
      ctx.lineTo(pxX(17.5), pxY(-25.0));
      ctx.stroke();

      const traces: [number, number][][] = [
        [[-30.2, 4.0], [-30.2, 2.2], [-32.0, 0.4], [-38.8, 0.4], [-38.8, -16.8]],
        [[-28.8, 4.0], [-28.8, 2.7], [-26.5, 0.4], [18.2, 0.4], [19.8, 2.0], [19.8, 19.6]],
        [[18.2, -2.5], [18.2, -23.5], [16.5, -25.0]],
      ];
      ctx.lineWidth = pxLen(0.16);
      for (const pts of traces) {
        ctx.beginPath();
        pts.forEach(([x, y], idx) => {
          if (idx === 0) ctx.moveTo(pxX(x), pxY(y));
          else ctx.lineTo(pxX(x), pxY(y));
        });
        ctx.stroke();
      }
    });

    // Bottom-left ENIG gold corner L-bracket accent & via dots
    drawGold((ctx) => {
      ctx.lineWidth = pxLen(0.35);
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(pxX(-39.9), pxY(-22.5));
      ctx.lineTo(pxX(-39.9), pxY(-24.6));
      ctx.lineTo(pxX(-37.8), pxY(-24.6));
      ctx.stroke();

      for (const [vx, vy] of [
        [-38.8, -16.8],
        [19.8, 19.6],
        [18.2, -2.5],
      ]) {
        ctx.beginPath();
        ctx.arc(pxX(vx), pxY(vy), pxLen(0.38), 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // =========================================================================
    // 2. Top-Left Header Bar: SUPPORTER CARD // COMMUNITY BACKER
    // =========================================================================
    drawGold((ctx) => {
      ctx.beginPath();
      ctx.roundRect(pxX(-35.2), pxY(24.7), pxLen(1.3), pxLen(2.3), pxLen(0.25));
      ctx.fill();
      ctx.fillRect(pxX(-35.2), pxY(21.1), pxLen(52.4), pxLen(0.18));
    });

    drawSilk((ctx) => {
      ctx.font = `700 ${pxLen(1.52).toFixed(1)}px ${FONT_MONO}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText('SUPPORTER CARD  //  COMMUNITY BACKER', pxX(-33.1), pxY(23.55));
    });

    // =========================================================================
    // 3. Identity Zone: Minimal Avatar Bezel + Name + Patron Badges
    // =========================================================================
    const avX = -30.2;
    const avY = 11.6;
    const avInnerR = 6.55;

    // Minimal circular bezel around avatar
    drawGold((ctx) => {
      ctx.lineWidth = pxLen(0.32);
      ctx.beginPath();
      ctx.arc(pxX(avX), pxY(avY), pxLen(avInnerR + 0.42), 0, Math.PI * 2);
      ctx.stroke();
    });

    // Full-color circular avatar
    avatarCtx.save();
    avatarCtx.clearRect(0, 0, avatarCtx.canvas.width, avatarCtx.canvas.height);
    const acx = pxX(avX);
    const acy = pxY(avY);
    const ar = pxLen(avInnerR);
    avatarCtx.beginPath();
    avatarCtx.arc(acx, acy, ar, 0, Math.PI * 2);
    avatarCtx.clip();

    if (avatarImg) {
      const iw = avatarImg.naturalWidth || avatarImg.width || 1;
      const ih = avatarImg.naturalHeight || avatarImg.height || 1;
      const scale = Math.max((ar * 2) / iw, (ar * 2) / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      avatarCtx.drawImage(avatarImg, acx - dw * 0.5, acy - dh * 0.5, dw, dh);
    } else {
      avatarCtx.fillStyle = '#0f2e50';
      avatarCtx.fillRect(acx - ar, acy - ar, ar * 2, ar * 2);
      avatarCtx.fillStyle = '#ffffff';
      avatarCtx.font = `700 ${pxLen(5.0).toFixed(1)}px ${FONT_SANS}`;
      avatarCtx.textAlign = 'center';
      avatarCtx.textBaseline = 'middle';
      avatarCtx.fillText(Array.from((profile.name || 'S').trim())[0] ?? 'S', acx, acy + pxLen(0.2));
    }
    avatarCtx.restore();

    const infoX = -20.6;
    drawGold((ctx) => {
      const hasEnName = Boolean(profile.enName && profile.enName.trim());
      const nameMaxMm = hasEnName ? 22 : 37.5;
      ctx.font = `800 ${pxLen(3.6).toFixed(1)}px ${FONT_SANS}`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillText(profile.name, pxX(infoX), pxY(15.2), pxLen(nameMaxMm));

      if (hasEnName) {
        const nameW = Math.min(ctx.measureText(profile.name).width, pxLen(nameMaxMm));
        const remainMm = Math.max(8, 37.5 - nameW / pxPerMm - 1.5);
        ctx.font = `700 ${pxLen(1.75).toFixed(1)}px ${FONT_MONO}`;
        ctx.fillText(
          profile.enName.toUpperCase(),
          pxX(infoX) + nameW + pxLen(1.5),
          pxY(15.2),
          pxLen(remainMm)
        );
      }
    });

    drawSilk((ctx) => {
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';

      ctx.font = `600 ${pxLen(1.55).toFixed(1)}px ${FONT_SANS}`;
      const handleRole = `${profile.handle}  ·  ${profile.role}`;
      ctx.fillText(handleRole, pxX(infoX), pxY(11.6), pxLen(37.5));

      ctx.font = `500 ${pxLen(1.38).toFixed(1)}px ${FONT_SANS}`;
      ctx.fillText(profile.department, pxX(infoX), pxY(8.9), pxLen(37.5));
    });

    // Supporter Honor Pills (Gold outlines + Silkscreen text)
    let pillCursorX = infoX;
    const pillY = 5.4;
    const pillH = 2.45;
    for (const tag of profile.tags.slice(0, 4)) {
      silkCtx.save();
      silkCtx.font = `600 ${pxLen(1.18).toFixed(1)}px ${FONT_MONO}`;
      const textW = silkCtx.measureText(tag).width / pxPerMm;
      silkCtx.restore();

      const pillW = textW + 2.5;
      if (pillCursorX + pillW > 17.5) break;

      drawGold((ctx) => {
        ctx.lineWidth = pxLen(0.2);
        ctx.beginPath();
        ctx.roundRect(
          pxX(pillCursorX),
          pxY(pillY + pillH * 0.5),
          pxLen(pillW),
          pxLen(pillH),
          pxLen(0.55)
        );
        ctx.stroke();
      });

      drawSilk((ctx) => {
        ctx.font = `600 ${pxLen(1.18).toFixed(1)}px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, pxX(pillCursorX + pillW * 0.5), pxY(pillY - 0.05));
      });

      pillCursorX += pillW + 1.3;
    }

    // =========================================================================
    // 4. Certificate of Appreciation Zone (Lower-Left)
    // =========================================================================
    const leftX = -38.0;
    const rightX = 17.2;
    const zoneW = rightX - leftX;

    drawGold((ctx) => {
      ctx.fillRect(pxX(leftX + 0.8), pxY(1.9), pxLen(zoneW - 1.6), pxLen(0.18));
      for (const dx of [leftX + 0.4, rightX - 0.4]) {
        ctx.save();
        ctx.translate(pxX(dx), pxY(1.81));
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-pxLen(0.35), -pxLen(0.35), pxLen(0.7), pxLen(0.7));
        ctx.restore();
      }

      ctx.font = `700 ${pxLen(1.24).toFixed(1)}px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('CERTIFICATE OF APPRECIATION', pxX(leftX), pxY(-0.55));
    });

    drawSilk((ctx) => {
      ctx.font = `600 ${pxLen(1.2).toFixed(1)}px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(profile.period, pxX(rightX), pxY(-0.55));
    });

    // Supporter Tier / Edition Columns (exclude SINCE)
    const visibleStats = profile.stats.filter(
      (stat) => stat.label.trim().toUpperCase() !== 'SINCE'
    );
    const colW = zoneW / Math.max(1, visibleStats.length);
    visibleStats.forEach((stat, idx) => {
      const colCenterX = leftX + colW * (idx + 0.5);

      drawGold((ctx) => {
        ctx.font = `800 ${pxLen(2.75).toFixed(1)}px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(stat.value, pxX(colCenterX), pxY(-4.85), pxLen(colW - 2.2));
      });

      drawSilk((ctx) => {
        ctx.font = `600 ${pxLen(1.08).toFixed(1)}px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(stat.label, pxX(colCenterX), pxY(-6.85));

        if (idx > 0) {
          const sepX = leftX + colW * idx;
          ctx.fillRect(pxX(sepX), pxY(-2.4), pxLen(0.14), pxLen(4.8));
        }
      });
    });

    // Appreciation Copy Lines with ENIG Gold Diamond Markers
    const bulletStartY = -10.1;
    const bulletStepY = 2.35;
    profile.contributions.slice(0, 3).forEach((line, idx) => {
      const by = bulletStartY - idx * bulletStepY;

      drawGold((ctx) => {
        ctx.save();
        ctx.translate(pxX(leftX + 0.45), pxY(by + 0.42));
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-pxLen(0.38), -pxLen(0.38), pxLen(0.76), pxLen(0.76));
        ctx.restore();
      });

      drawSilk((ctx) => {
        ctx.font = `500 ${pxLen(1.38).toFixed(1)}px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(line, pxX(leftX + 1.85), pxY(by), pxLen(zoneW - 2.0));
      });
    });

    // Symmetric ENIG Gold & Copper Gratitude Crest Wave Bar (replaces dev commit heatmap)
    const waveCenterY = -19.8;
    const waveMidX = (leftX + rightX) * 0.5;
    const barCount = 29;
    const barPitch = zoneW / barCount;

    for (let i = 0; i < barCount; i++) {
      const distNorm = Math.abs(i - (barCount - 1) / 2) / ((barCount - 1) / 2);
      const barH = 1.1 + Math.pow(1 - distNorm, 1.55) * 3.8;
      const barW = barPitch * 0.52;
      const cx = leftX + (i + 0.5) * barPitch;

      const isGoldBar = i % 2 === 0;
      const drawer = isGoldBar ? drawGold : drawSubtleTrace;
      drawer((ctx) => {
        ctx.beginPath();
        ctx.roundRect(
          pxX(cx - barW * 0.5),
          pxY(waveCenterY + barH * 0.5),
          pxLen(barW),
          pxLen(barH),
          pxLen(0.22)
        );
        ctx.fill();
      });
    }

    // Center diamond crest on gratitude wave
    drawGold((ctx) => {
      ctx.save();
      ctx.translate(pxX(waveMidX), pxY(waveCenterY));
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-pxLen(0.75), -pxLen(0.75), pxLen(1.5), pxLen(1.5));
      ctx.restore();
    });

    drawSilk((ctx) => {
      ctx.font = `600 ${pxLen(0.95).toFixed(1)}px ${FONT_MONO}`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillText('SUPPORTER EDITION · GRATITUDE CIRCUIT', pxX(leftX + 0.9), pxY(-24.2));
      ctx.textAlign = 'right';
      ctx.fillText('UPC COMMUNITY', pxX(rightX), pxY(-24.2));
    });

    // =========================================================================
    // 5. Upper-Right Accent Zone: Official Backer U-App Icon + Edge Fingers
    //    (Nestled cleanly between UPC Logo y>21.9 and Sculpture y<-2.2)
    // =========================================================================
    const iconX = 26.8;
    const iconY = 10.8;
    const iconHalfSize = 5.0;

    drawGold((ctx) => {
      ctx.beginPath();
      ctx.arc(pxX(21.7), pxY(18.55), pxLen(0.42), 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `700 ${pxLen(1.12).toFixed(1)}px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('OFFICIAL BACKER', pxX(22.7), pxY(18.55));
    });

    // U-shaped app icon (matches the product U logo on the card back)
    const drawProductUAppIcon = (cxMm: number, cyMm: number, halfSizeMm: number) => {
      const traceSquircle = (ctx: CanvasRenderingContext2D, half: number, exp = 4.2) => {
        const steps = 72;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          const ct = Math.cos(t);
          const st = Math.sin(t);
          const lx = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / exp) * half;
          const ly = Math.sign(st) * Math.pow(Math.abs(st), 2 / exp) * half;
          const x = pxX(cxMm + lx);
          const y = pxY(cyMm + ly);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      };

      const punchLogoCutout = (ctx: CanvasRenderingContext2D) => {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = '#ffffff';
        ctx.fillStyle = '#ffffff';

        const legX = 0.39 * halfSizeMm;
        const topY = 0.45 * halfSizeMm;
        const arcCenterY = -0.14 * halfSizeMm;
        const arcR = legX;
        const strokeMm = 0.21 * halfSizeMm;

        ctx.lineWidth = pxLen(strokeMm);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pxX(cxMm - legX), pxY(cyMm + topY));
        ctx.lineTo(pxX(cxMm - legX), pxY(cyMm + arcCenterY));

        const arcSteps = 32;
        for (let i = 1; i <= arcSteps; i++) {
          const a = Math.PI + (i / arcSteps) * Math.PI;
          const lx = Math.cos(a) * arcR;
          const ly = arcCenterY + Math.sin(a) * arcR;
          ctx.lineTo(pxX(cxMm + lx), pxY(cyMm + ly));
        }

        ctx.lineTo(pxX(cxMm + legX), pxY(cyMm + topY));
        ctx.stroke();

        const barHalfW = 0.22 * halfSizeMm;
        const barBotY = 0.055 * halfSizeMm;
        const barTopY = 0.215 * halfSizeMm;
        const b1x = pxX(cxMm - barHalfW);
        const b1y = pxY(cyMm + barBotY);
        const b2x = pxX(cxMm + barHalfW);
        const b2y = pxY(cyMm + barTopY);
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
        traceSquircle(ctx, halfSizeMm);
        ctx.fill();
        ctx.restore();
        punchLogoCutout(ctx);
      }
    };

    drawProductUAppIcon(iconX, iconY, iconHalfSize);

    // Serial ID under U-App Icon
    drawGold((ctx) => {
      ctx.font = `700 ${pxLen(1.32).toFixed(1)}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(profile.badgeNo, pxX(iconX), pxY(2.85));
    });

    // 4 Right-Edge Hardware Gold Fingers (SUP / UPC / V1.1 / 2025)
    const pinLabels = ['SUP', 'UPC', 'V1.1', '2025'];
    pinLabels.forEach((label, idx) => {
      const py = 15.1 - idx * 2.85;
      drawGold((ctx) => {
        ctx.beginPath();
        ctx.roundRect(pxX(36.7), pxY(py + 0.75), pxLen(3.6), pxLen(1.5), pxLen(0.35));
        ctx.fill();
      });
      drawSilk((ctx) => {
        ctx.font = `700 ${pxLen(0.92).toFixed(1)}px ${FONT_MONO}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, pxX(36.0), pxY(py));
      });
    });
  }
}
