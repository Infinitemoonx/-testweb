import type { DeveloperProfile } from '../types/pcb';

const DEFAULT_PX_PER_MM = 40;

export interface DevCardRenderTargets {
  copperCtx: CanvasRenderingContext2D;
  maskCtx: CanvasRenderingContext2D;
  silkCtx: CanvasRenderingContext2D;
  avatarCtx: CanvasRenderingContext2D;
  boardWidthMm: number;
  boardHeightMm: number;
  pxPerMm?: number;
}

/** Deterministic PRNG (Mulberry32) so each developer's heatmap & QR are stable */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FONT_SANS = '"Inter", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Consolas", "SFMono-Regular", monospace';

export class DevCardRenderer {
  private avatarCache = new Map<string, HTMLImageElement>();

  /** Preload an avatar image URL / data URL and cache the HTMLImageElement. */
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

  /**
   * Render a DeveloperProfile onto the PCB top surface masks (ENIG Gold, Copper-under-mask,
   * Silkscreen, and full-color Avatar overlay).
   */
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

    /** Helper: draw on BOTH copper + soldermask opening -> gleaming ENIG Gold */
    const drawGold = (fn: (ctx: CanvasRenderingContext2D) => void) => {
      for (const ctx of [copperCtx, maskCtx]) {
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#ffffff';
        fn(ctx);
        ctx.restore();
      }
    };

    /** Helper: draw ONLY on copper -> subtle raised trace under soldermask */
    const drawSubtleTrace = (fn: (ctx: CanvasRenderingContext2D) => void) => {
      copperCtx.save();
      copperCtx.fillStyle = '#ffffff';
      copperCtx.strokeStyle = '#ffffff';
      fn(copperCtx);
      copperCtx.restore();
    };

    /** Helper: draw on silkscreen -> crisp white/ink silkscreen */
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

      // Outer subtle border chamfering around top-left mounting hole (-39.58, +23.95)
      ctx.beginPath();
      ctx.moveTo(pxX(-35.5), pxY(25.2));
      ctx.lineTo(pxX(17.5), pxY(25.2));
      ctx.moveTo(pxX(-40.5), pxY(20.5));
      ctx.lineTo(pxX(-40.5), pxY(-23.2));
      ctx.lineTo(pxX(-38.7), pxY(-25.0));
      ctx.lineTo(pxX(17.5), pxY(-25.0));
      ctx.stroke();

      // 45-degree decorative PCB traces linking avatar ring -> heatmap & QR area
      const traces: [number, number][][] = [
        [[-30.2, 4.0], [-30.2, 2.2], [-32.0, 0.4], [-38.8, 0.4], [-38.8, -16.8]],
        [[-28.8, 4.0], [-28.8, 2.7], [-26.5, 0.4], [18.2, 0.4], [19.8, 2.0], [19.8, 19.6]],
        [[-27.4, 4.0], [-27.4, 3.1], [-25.6, 1.3], [17.8, 1.3], [19.1, 2.6], [19.1, 19.6]],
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

    // Bottom-left ENIG gold corner L-bracket accent
    drawGold((ctx) => {
      ctx.lineWidth = pxLen(0.35);
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(pxX(-39.9), pxY(-22.5));
      ctx.lineTo(pxX(-39.9), pxY(-24.6));
      ctx.lineTo(pxX(-37.8), pxY(-24.6));
      ctx.stroke();

      // Small gold via dots at trace endpoints
      for (const [vx, vy] of [
        [-38.8, -16.8],
        [19.8, 19.6],
        [19.1, 19.6],
        [18.2, -2.5],
      ]) {
        ctx.beginPath();
        ctx.arc(pxX(vx), pxY(vy), pxLen(0.38), 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // =========================================================================
    // 2. Top-Left Header Bar (aligned horizontally with UPC Logo on top-right)
    // =========================================================================
    drawGold((ctx) => {
      ctx.beginPath();
      ctx.roundRect(pxX(-35.2), pxY(24.7), pxLen(1.3), pxLen(2.3), pxLen(0.25));
      ctx.fill();

      // Thin gold rule under header
      ctx.fillRect(pxX(-35.2), pxY(21.1), pxLen(52.4), pxLen(0.18));
    });

    drawSilk((ctx) => {
      ctx.font = `700 ${pxLen(1.55).toFixed(1)}px ${FONT_MONO}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText('DEVELOPER CARD  //  CORE TEAM', pxX(-33.1), pxY(23.55));
    });

    // =========================================================================
    // 3. Hero Identity Zone: Avatar Bezel + Name + Role + Tech Stack Pills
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

    // Full-color circular avatar rendered onto dedicated overlay canvas
    avatarCtx.save();
    avatarCtx.clearRect(0, 0, avatarCtx.canvas.width, avatarCtx.canvas.height);
    const acx = pxX(avX);
    const acy = pxY(avY);
    const ar = pxLen(avInnerR);
    avatarCtx.beginPath();
    avatarCtx.arc(acx, acy, ar, 0, Math.PI * 2);
    avatarCtx.clip();

    if (avatarImg) {
      // Center-crop cover fit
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
      avatarCtx.fillText(Array.from((profile.name || 'D').trim())[0] ?? 'D', acx, acy + pxLen(0.2));
    }
    avatarCtx.restore();

    // Name (ENIG Gold) + optional English Name (ENIG Gold)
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

    // Handle, Role & Department (Crisp Silkscreen)
    drawSilk((ctx) => {
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';

      ctx.font = `600 ${pxLen(1.55).toFixed(1)}px ${FONT_SANS}`;
      const handleRole = `${profile.handle}  ·  ${profile.role}`;
      ctx.fillText(handleRole, pxX(infoX), pxY(11.6), pxLen(37.5));

      ctx.font = `500 ${pxLen(1.38).toFixed(1)}px ${FONT_SANS}`;
      ctx.fillText(profile.department, pxX(infoX), pxY(8.9), pxLen(37.5));
    });

    // Tech Stack Pills (Gold outlines + White Silkscreen text)
    let pillCursorX = infoX;
    const pillY = 5.4; // vertical center
    const pillH = 2.45;
    for (const tag of profile.tags.slice(0, 4)) {
      silkCtx.save();
      silkCtx.font = `600 ${pxLen(1.22).toFixed(1)}px ${FONT_MONO}`;
      const textW = silkCtx.measureText(tag).width / pxPerMm;
      silkCtx.restore();

      const pillW = textW + 2.4;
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
        ctx.font = `600 ${pxLen(1.22).toFixed(1)}px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, pxX(pillCursorX + pillW * 0.5), pxY(pillY - 0.05));
      });

      pillCursorX += pillW + 1.3;
    }

    // =========================================================================
    // 4. Contributions & Metrics Zone (Left-Lower)
    // =========================================================================
    const leftX = -38.0;
    const rightX = 17.2;
    const zoneW = rightX - leftX;

    // Gold divider line with diamond nodes
    drawGold((ctx) => {
      ctx.fillRect(pxX(leftX + 0.8), pxY(1.9), pxLen(zoneW - 1.6), pxLen(0.18));
      for (const dx of [leftX + 0.4, rightX - 0.4]) {
        ctx.save();
        ctx.translate(pxX(dx), pxY(1.81));
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-pxLen(0.35), -pxLen(0.35), pxLen(0.7), pxLen(0.7));
        ctx.restore();
      }

      // Section Title
      ctx.font = `700 ${pxLen(1.28).toFixed(1)}px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('CONTRIBUTION & METRICS', pxX(leftX), pxY(-0.55));
    });

    drawSilk((ctx) => {
      ctx.font = `600 ${pxLen(1.2).toFixed(1)}px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(profile.period, pxX(rightX), pxY(-0.55));
    });

    // 3 Stat Metric Columns
    const colW = zoneW / 3;
    profile.stats.forEach((stat, idx) => {
      const colCenterX = leftX + colW * (idx + 0.5);

      drawGold((ctx) => {
        ctx.font = `800 ${pxLen(2.95).toFixed(1)}px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(stat.value, pxX(colCenterX), pxY(-4.95), pxLen(colW - 2.2));
      });

      drawSilk((ctx) => {
        ctx.font = `600 ${pxLen(1.1).toFixed(1)}px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(stat.label, pxX(colCenterX), pxY(-6.85));

        if (idx > 0) {
          const sepX = leftX + colW * idx;
          ctx.fillRect(pxX(sepX), pxY(-2.4), pxLen(0.14), pxLen(4.8));
        }
      });
    });

    // Contribution Highlight Bullets
    const bulletStartY = -10.1;
    const bulletStepY = 2.35;
    profile.contributions.slice(0, 3).forEach((line, idx) => {
      const by = bulletStartY - idx * bulletStepY;

      drawGold((ctx) => {
        ctx.beginPath();
        ctx.roundRect(pxX(leftX), pxY(by + 0.85), pxLen(0.95), pxLen(0.95), pxLen(0.15));
        ctx.fill();
      });

      drawSilk((ctx) => {
        ctx.font = `500 ${pxLen(1.38).toFixed(1)}px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(line, pxX(leftX + 1.85), pxY(by), pxLen(zoneW - 2.0));
      });
    });

    // ENIG Gold Contribution Activity Heatmap (28 cols x 4 rows of SMD pads)
    const rng = createRng(profile.seed);
    const cols = 28;
    const rows = 4;
    const pitchX = zoneW / cols;
    const pitchY = 1.48;
    const padW = pitchX - 0.42;
    const padH = 1.04;
    const gridTopY = -17.3;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = rng();
        const cx = leftX + c * pitchX + pitchX * 0.5;
        const cy = gridTopY - r * pitchY - padH * 0.5;

        if (v < 0.36) {
          // Inactive day -> dark raised copper-under-mask pad
          drawSubtleTrace((ctx) => {
            ctx.beginPath();
            ctx.roundRect(pxX(cx - padW * 0.5), pxY(cy + padH * 0.5), pxLen(padW), pxLen(padH), pxLen(0.18));
            ctx.fill();
          });
        } else if (v < 0.72) {
          // Medium activity -> inner ENIG gold pad inside subtle trace frame
          drawSubtleTrace((ctx) => {
            ctx.beginPath();
            ctx.roundRect(pxX(cx - padW * 0.5), pxY(cy + padH * 0.5), pxLen(padW), pxLen(padH), pxLen(0.18));
            ctx.fill();
          });
          drawGold((ctx) => {
            const sw = padW * 0.55;
            const sh = padH * 0.55;
            ctx.beginPath();
            ctx.roundRect(pxX(cx - sw * 0.5), pxY(cy + sh * 0.5), pxLen(sw), pxLen(sh), pxLen(0.12));
            ctx.fill();
          });
        } else {
          // High activity -> full gleaming ENIG gold pad
          drawGold((ctx) => {
            ctx.beginPath();
            ctx.roundRect(pxX(cx - padW * 0.5), pxY(cy + padH * 0.5), pxLen(padW), pxLen(padH), pxLen(0.18));
            ctx.fill();
          });
        }
      }
    }

    drawSilk((ctx) => {
      ctx.font = `600 ${pxLen(0.95).toFixed(1)}px ${FONT_MONO}`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillText('ACTIVITY MATRIX · 16W', pxX(leftX + 0.9), pxY(-24.2));
      ctx.textAlign = 'right';
      ctx.fillText('LESS   ■   MORE', pxX(rightX), pxY(-24.2));
    });

    // =========================================================================
    // 5. Upper-Right Accent Zone: Verified Dev U-App Icon + Edge Test Fingers
    //    (Nestled cleanly between UPC Logo y>21.9 and Sculpture y<-2.2)
    // =========================================================================
    const iconX = 26.8;
    const iconY = 10.8;
    const iconHalfSize = 5.0;

    drawGold((ctx) => {
      ctx.beginPath();
      ctx.arc(pxX(21.7), pxY(18.55), pxLen(0.42), 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `700 ${pxLen(1.18).toFixed(1)}px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('VERIFIED DEV', pxX(22.7), pxY(18.55));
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

    // Badge Serial ID under U-App Icon
    drawGold((ctx) => {
      ctx.font = `700 ${pxLen(1.32).toFixed(1)}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(profile.badgeNo, pxX(iconX), pxY(2.85));
    });

    // 4 Right-Edge Hardware Gold Test Fingers (3V3 / TX / RX / GND)
    const pinLabels = ['3V3', 'TX', 'RX', 'GND'];
    pinLabels.forEach((label, idx) => {
      const py = 15.1 - idx * 2.85;
      drawGold((ctx) => {
        ctx.beginPath();
        ctx.roundRect(pxX(36.7), pxY(py + 0.75), pxLen(3.6), pxLen(1.5), pxLen(0.35));
        ctx.fill();
      });
      drawSilk((ctx) => {
        ctx.font = `700 ${pxLen(0.95).toFixed(1)}px ${FONT_MONO}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, pxX(36.0), pxY(py));
      });
    });
  }
}
