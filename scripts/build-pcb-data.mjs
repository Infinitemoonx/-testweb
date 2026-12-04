import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'v1.1');
const OUT_FILE = path.join(ROOT, 'public', 'data', 'pcb-scene.json');

const MIL_TO_MM = 0.0254;
const round4 = (n) => Math.round(n * 10000) / 10000;

function readNdjson(filePath) {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const records = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed) && parsed.length > 0) {
      records.push(parsed);
    }
  }
  return records;
}

function parseProject() {
  const meta = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'meta.json'), 'utf-8'));
  const project = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'project.json'), 'utf-8'));
  const pcbId = Object.keys(project.pcbs)[0]; // PCB1
  const pcbPath = path.join(SRC_DIR, 'PCB', `${pcbId}.epcb`);
  const records = readNdjson(pcbPath);

  // Locate board outline on layer 11
  let outline = { x: -1645, y: 1097.7953, w: 3346.4567, h: 2125.9843, r: 78.7402 };
  for (const r of records) {
    if (r[0] === 'POLY' && r[4] === 11 && Array.isArray(r[6]) && r[6][0] === 'R') {
      const [, x, y, w, h, , rad] = r[6];
      outline = { x, y, w, h, r: rad ?? 0 };
      break;
    }
  }

  const centerX_mil = outline.x + outline.w / 2;
  const centerY_mil = outline.y - outline.h / 2;

  const toMmX = (xMil) => round4((xMil - centerX_mil) * MIL_TO_MM);
  const toMmY = (yMil) => round4((yMil - centerY_mil) * MIL_TO_MM);
  const toMmLen = (vMil) => round4(vMil * MIL_TO_MM);

  // Convert a path token array [x0, y0, "L"|"ARC"|"CARC"|"C", ...] in mil to mm
  function convertPathArray(arr, transformCoord = true) {
    if (!Array.isArray(arr) || arr.length === 0) return arr;
    if (arr[0] === 'R') {
      const [, x, y, w, h, rot, rad] = arr;
      return [
        'R',
        transformCoord ? toMmX(x) : round4(x * MIL_TO_MM),
        transformCoord ? toMmY(y) : round4(y * MIL_TO_MM),
        round4(w * MIL_TO_MM),
        round4(h * MIL_TO_MM),
        rot ?? 0,
        round4((rad ?? 0) * MIL_TO_MM),
      ];
    }
    if (arr[0] === 'CIRCLE') {
      const [, cx, cy, rad] = arr;
      return [
        'CIRCLE',
        transformCoord ? toMmX(cx) : round4(cx * MIL_TO_MM),
        transformCoord ? toMmY(cy) : round4(cy * MIL_TO_MM),
        round4(rad * MIL_TO_MM),
      ];
    }

    const out = [];
    let i = 0;
    while (i < arr.length) {
      const tok = arr[i];
      if (typeof tok === 'string') {
        out.push(tok);
        i += 1;
        if (tok === 'ARC' || tok === 'CARC') {
          // Next item is sweep angle in degrees (NOT a coordinate!)
          out.push(arr[i]);
          i += 1;
        }
      } else {
        const x = arr[i];
        const y = arr[i + 1];
        out.push(transformCoord ? toMmX(x) : round4(x * MIL_TO_MM));
        out.push(transformCoord ? toMmY(y) : round4(y * MIL_TO_MM));
        i += 2;
      }
    }
    return out;
  }

  // Index FONT entries: (text, fontFamily, round(baseSize, 4)) -> glyph paths
  const fontMap = new Map();
  for (const r of records) {
    if (r[0] === 'FONT') {
      const [, text, family, baseSize, , , , , , widthMil, heightMil, paths] = r;
      const key = `${text}__${family}__${baseSize.toFixed(4)}`;
      // Keep FONT paths in local normalized units scaled by fontSize / baseSize at render time
      // Actually convert paths directly to mm at baseSize scale, or keep unitless with baseSize!
      // Wait: FONT path coords are scaled by (targetSize / baseSize) * MIL_TO_MM
      fontMap.set(key, {
        baseSize,
        widthMil,
        heightMil,
        paths,
      });
    }
  }

  function findFontGlyph(text, family, sizeMil) {
    const targetBase = (sizeMil / 10).toFixed(4);
    const exact = fontMap.get(`${text}__${family}__${targetBase}`);
    if (exact) return exact;
    // Fallback match by text & family
    for (const [k, v] of fontMap.entries()) {
      if (k.startsWith(`${text}__${family}__`)) return v;
    }
    // Fallback match by text only
    for (const [k, v] of fontMap.entries()) {
      if (k.startsWith(`${text}__`)) return v;
    }
    return null;
  }

  // Top-side customization: keep only UPC logo (e11492), sculpture (e11490), and edge via trace (e11694)
  // Remove all campus map roads, map white silkscreen lines, map strings, and top components
  const KEEP_TOP_COPPER_POLY_IDS = new Set([
    'e11694', // far-right edge via trace
  ]);
  const KEEP_TOP_STRING_IDS = new Set([]);
  const REMOVE_TOP_IMAGE_IDS = new Set([
    'e11493', // Compass rose inside map area
    'e11491', // Right-side Youmu badge
  ]);

  // Bottom-side customization: remove Image 2 (Youmu/Tieba) & enlarge/re-layout Image 1 (CUID + UPC Emblem + Title + Motto)
  const REMOVE_BOTTOM_IDS = new Set([
    'e11481', 'e11486', // Youmu portrait
    'e11484', 'e11489', // Tieba icon
    'e11424', 'e11429', // KONPAKU YOUMU
    'e11425', 'e11430', // 魂魄妖梦
    'e11426', 'e11431', // 百度贴吧
    'e11427', 'e11432', // 中国石油大学华东吧
    'e11682', 'e11692', // Vertical divider line
  ]);

  const CUID_IDS = new Set(['e11970', 'e11971', 'e11972', 'e11973', 'e11974', 'e11428']);
  const CUID_SRC_X = 31.288;
  const CUID_SRC_Y = 17.602;
  const CUID_DST_X = 27.5;
  const CUID_DST_Y = 21.5;
  const CUID_SCALE = 1.2;

  const transformCuidPath = (arr) => {
    if (!Array.isArray(arr) || arr[0] !== 'R') return arr;
    const [, x, y, w, h, rot, rad] = arr;
    return [
      'R',
      round4(CUID_DST_X + (x - CUID_SRC_X) * CUID_SCALE),
      round4(CUID_DST_Y + (y - CUID_SRC_Y) * CUID_SCALE),
      round4(w * CUID_SCALE),
      round4(h * CUID_SCALE),
      rot,
      round4((rad || 0) * CUID_SCALE),
    ];
  };

  // Collect layers, polys, fills, images, strings, vias, components, attrs
  const layers = {};
  const polys = [];
  const fills = [];
  const images = [];
  const strings = [];
  const vias = [];
  const componentMap = new Map();
  const attrsByParent = new Map();

  for (const r of records) {
    const type = r[0];
    if (type === 'LAYER') {
      layers[r[1]] = { id: r[1], code: r[2], name: r[3], color: r[5] };
    } else if (type === 'POLY') {
      const [, id, , net, layer, widthMil, pathArr] = r;
      if (layer === 11 || layer === 3 || REMOVE_BOTTOM_IDS.has(id)) continue;
      if ((layer === 1 || layer === 5) && !KEEP_TOP_COPPER_POLY_IDS.has(id)) continue;
      let path = convertPathArray(pathArr, true);
      let width = toMmLen(widthMil);
      if (CUID_IDS.has(id)) {
        path = transformCuidPath(path);
        width = round4(width * CUID_SCALE);
      }
      polys.push({
        id,
        layer,
        net: net || '',
        width,
        path,
      });
    } else if (type === 'FILL') {
      const [, id, , net, layer, , , pathList] = r;
      if (layer === 1 || layer === 3 || layer === 5 || REMOVE_BOTTOM_IDS.has(id)) continue;
      let paths = pathList.map((p) => convertPathArray(p, true));
      if (CUID_IDS.has(id)) {
        paths = paths.map(transformCuidPath);
      }
      fills.push({
        id,
        layer,
        net: net || '',
        paths,
      });
    } else if (type === 'IMAGE') {
      const [, id, , layer, xMil, yMil, wMil, hMil, rot, , pathList] = r;
      if (REMOVE_BOTTOM_IDS.has(id) || REMOVE_TOP_IMAGE_IDS.has(id)) continue;
      // Compute raw path bounds so renderer can map raw path coords into [0..w, 0..h]
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of pathList) {
        let i = 0;
        while (i < p.length) {
          if (typeof p[i] === 'string') {
            i += 1;
          } else {
            const px = p[i];
            const py = p[i + 1];
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
            i += 2;
          }
        }
      }
      let x = toMmX(xMil);
      let y = toMmY(yMil);
      let w = toMmLen(wMil);
      let h = toMmLen(hMil);

      // Enlarge & reposition Image 1 elements to fit the 85x54mm back nicely
      if (id === 'e11480' || id === 'e11485') {
        // UPC Circular School Emblem (17 x 16.939 -> 25 x 24.91 mm)
        const s = 25 / w;
        w = round4(w * s);
        h = round4(h * s);
        x = 35.0;
        y = 12.5;
      } else if (id === 'e11483' || id === 'e11488') {
        // University Title (39.482 x 8 -> 44.5 x 9.017 mm)
        const s = 44.5 / w;
        w = round4(w * s);
        h = round4(h * s);
        x = 7.0;
        y = 13.0;
      } else if (id === 'e11482' || id === 'e11487') {
        // School Motto 惟真惟實 (27.082 x 5 -> 36.0 x 6.646 mm)
        const s = 36.0 / w;
        w = round4(w * s);
        h = round4(h * s);
        x = 2.75;
        y = -1.5;
      }

      images.push({
        id,
        layer,
        x,
        y,
        w,
        h,
        rot: rot ?? 0,
        bounds: [minX, minY, maxX, maxY],
        paths: pathList,
      });
    } else if (type === 'STRING') {
      const [, id, , layer, xMil, yMil, text, family, sizeMil, strokeWidthMil, rot] = r;
      if (REMOVE_BOTTOM_IDS.has(id)) continue;
      if (layer === 3 && !KEEP_TOP_STRING_IDS.has(id)) continue;
      const glyph = findFontGlyph(text, family, sizeMil);
      let x = toMmX(xMil);
      let y = toMmY(yMil);
      let size = toMmLen(sizeMil);
      let strokeWidth = toMmLen(strokeWidthMil);
      if (CUID_IDS.has(id)) {
        x = round4(CUID_DST_X + (x - CUID_SRC_X) * CUID_SCALE);
        y = round4(CUID_DST_Y + (y - CUID_SRC_Y) * CUID_SCALE);
        size = round4(size * CUID_SCALE);
        strokeWidth = round4(strokeWidth * CUID_SCALE);
      }
      strings.push({
        id,
        layer,
        x,
        y,
        text,
        family,
        size,
        strokeWidth,
        rot: rot ?? 0,
        glyph: glyph
          ? {
              scale: round4((sizeMil / glyph.baseSize) * MIL_TO_MM * (CUID_IDS.has(id) ? CUID_SCALE : 1)),
              w: toMmLen(glyph.widthMil),
              h: toMmLen(glyph.heightMil),
              paths: glyph.paths,
            }
          : null,
      });
    } else if (type === 'VIA') {
      const [, id, , , net, xMil, yMil, holeDiamMm, padDiamMil] = r;
      vias.push({
        id,
        net: net || '',
        x: toMmX(xMil),
        y: toMmY(yMil),
        holeDiameter: round4(holeDiamMm || 0.2),
        padDiameter: toMmLen(padDiamMil),
      });
    } else if (type === 'COMPONENT') {
      const [, id, , layer, xMil, yMil, rot] = r;
      componentMap.set(id, {
        id,
        layer,
        x: toMmX(xMil),
        y: toMmY(yMil),
        rot: rot ?? 0,
      });
    } else if (type === 'ATTR') {
      const [, , , parentId, layer, xMil, yMil, key, val, , visible, family, sizeMil, , , , , rot] = r;
      if (!attrsByParent.has(parentId)) attrsByParent.set(parentId, {});
      attrsByParent.get(parentId)[key] = {
        value: val,
        visible: visible === 1,
        layer,
        x: xMil !== null ? toMmX(xMil) : null,
        y: yMil !== null ? toMmY(yMil) : null,
        family,
        size: sizeMil ? toMmLen(sizeMil) : null,
        sizeMil,
        rot: rot ?? 0,
      };
    }
  }

  // Parse all referenced footprints
  const footprints = {};
  const usedFpIds = new Set();

  const components = [];
  for (const [compId, comp] of componentMap.entries()) {
    // Top-side map components & labels inside the red boundary are omitted
    if (comp.layer === 1) continue;
    const attrObj = attrsByParent.get(compId) || {};
    const deviceId = attrObj.Device?.value || '';
    const deviceInfo = project.devices?.[deviceId] || {};
    const devAttrs = deviceInfo.attributes || {};
    const footprintId = attrObj.Footprint?.value || devAttrs.Footprint || '';
    if (footprintId) usedFpIds.add(footprintId);

    const desAttr = attrObj.Designator;
    const designator = desAttr?.value || devAttrs.Designator || compId;
    const isLabelVisible = Boolean(desAttr?.visible);
    let label = null;
    if (isLabelVisible && desAttr.x !== null && desAttr.y !== null) {
      const glyph = findFontGlyph(designator, desAttr.family, desAttr.sizeMil);
      label = {
        text: designator,
        layer: desAttr.layer,
        x: desAttr.x,
        y: desAttr.y,
        size: desAttr.size,
        rot: desAttr.rot,
        glyph: glyph
          ? {
              scale: round4((desAttr.sizeMil / glyph.baseSize) * MIL_TO_MM),
              w: toMmLen(glyph.widthMil),
              h: toMmLen(glyph.heightMil),
              paths: glyph.paths,
            }
          : null,
      };
    }

    components.push({
      id: compId,
      designator,
      displayName: designator.replace(/\n+/g, ''),
      isBuildingLabel: isLabelVisible,
      layer: comp.layer,
      x: comp.x,
      y: comp.y,
      rot: comp.rot,
      footprintId,
      footprintTitle: project.footprints?.[footprintId]?.title || '',
      deviceId,
      deviceTitle: deviceInfo.title || '',
      modelTitle: devAttrs['3D Model Title'] || '',
      value: devAttrs.Value || '',
      description: devAttrs.Description || '',
      label,
    });
  }

  for (const fpId of usedFpIds) {
    const fpPath = path.join(SRC_DIR, 'FOOTPRINT', `${fpId}.efoo`);
    if (!fs.existsSync(fpPath)) continue;
    const frecs = readNdjson(fpPath);
    const pads = [];
    const silk = [];
    const bodyShapes = [];
    const pinShapes = [];
    const floatingPins = [];
    const markings = [];

    for (const r of frecs) {
      if (r[0] === 'PAD') {
        const [, , , , layer, pinName, xMil, yMil, rot, , shapeArr] = r;
        let shape = null;
        if (shapeArr[0] === 'RECT') {
          shape = {
            kind: 'RECT',
            w: toMmLen(shapeArr[1]),
            h: toMmLen(shapeArr[2]),
            r: toMmLen(shapeArr[3] || 0),
          };
        } else if (shapeArr[0] === 'ELLIPSE') {
          shape = {
            kind: 'ELLIPSE',
            w: toMmLen(shapeArr[1]),
            h: toMmLen(shapeArr[2]),
          };
        }
        pads.push({
          layer,
          pin: pinName,
          x: toMmLen(xMil),
          y: toMmLen(yMil),
          rot: rot ?? 0,
          shape,
        });
      } else if (r[0] === 'POLY') {
        const [, , , , layer, widthMil, pathArr] = r;
        const item = {
          kind: 'POLY',
          width: toMmLen(widthMil),
          path: convertPathArray(pathArr, false),
        };
        if (layer === 3) silk.push(item);
        else if (layer === 48) bodyShapes.push(item);
        else if (layer === 50) pinShapes.push(item);
        else if (layer === 51) floatingPins.push(item);
        else if (layer === 49) markings.push(item);
      } else if (r[0] === 'FILL') {
        const [, , , , layer, , , pathList] = r;
        const item = {
          kind: 'FILL',
          paths: pathList.map((p) => convertPathArray(p, false)),
        };
        if (layer === 3) silk.push(item);
        else if (layer === 48) bodyShapes.push(item);
        else if (layer === 50) pinShapes.push(item);
        else if (layer === 51) floatingPins.push(item);
        else if (layer === 49) markings.push(item);
      }
    }

    footprints[fpId] = {
      id: fpId,
      title: project.footprints?.[fpId]?.title || fpId,
      pads,
      silk,
      bodyShapes,
      pinShapes,
      floatingPins,
      markings,
    };
  }

  const scene = {
    meta: {
      projectName: meta.projectName,
      version: meta.name,
      backupTime: meta.backupTime,
      unit: 'mm',
    },
    board: {
      width: toMmLen(outline.w),
      height: toMmLen(outline.h),
      cornerRadius: toMmLen(outline.r),
      thickness: 1.6,
      copperThickness: 0.035,
      originOffsetMm: {
        x: round4(centerX_mil * MIL_TO_MM),
        y: round4(centerY_mil * MIL_TO_MM),
      },
    },
    layers,
    polys,
    fills,
    images,
    strings,
    vias,
    components,
    footprints,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(scene));
  console.log(
    `Generated ${path.relative(ROOT, OUT_FILE)} (${(fs.statSync(OUT_FILE).size / 1024).toFixed(1)} KB):`,
    `${scene.board.width}x${scene.board.height}mm,`,
    `${polys.length} polys, ${fills.length} fills, ${images.length} images,`,
    `${strings.length} strings, ${components.length} components, ${Object.keys(footprints).length} footprints.`
  );
}

parseProject();
