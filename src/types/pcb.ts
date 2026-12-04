export type PathToken = number | string;

export interface PolyRecord {
  id: string;
  layer: number;
  net: string;
  width: number;
  path: PathToken[];
}

export interface FillRecord {
  id: string;
  layer: number;
  net: string;
  paths: PathToken[][];
}

export interface ImageRecord {
  id: string;
  layer: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  bounds: [number, number, number, number]; // [minX, minY, maxX, maxY] in raw path space
  paths: PathToken[][];
}

export interface GlyphData {
  scale: number;
  w: number;
  h: number;
  paths: PathToken[][];
}

export interface StringRecord {
  id: string;
  layer: number;
  x: number;
  y: number;
  text: string;
  family: string;
  size: number;
  strokeWidth: number;
  rot: number;
  glyph: GlyphData | null;
}

export interface ViaRecord {
  id: string;
  net: string;
  x: number;
  y: number;
  holeDiameter: number;
  padDiameter: number;
}

export interface ComponentLabel {
  text: string;
  layer: number;
  x: number;
  y: number;
  size: number;
  rot: number;
  glyph: GlyphData | null;
}

export interface ComponentRecord {
  id: string;
  designator: string;
  displayName: string;
  isBuildingLabel: boolean;
  layer: number;
  x: number;
  y: number;
  rot: number;
  footprintId: string;
  footprintTitle: string;
  deviceId: string;
  deviceTitle: string;
  modelTitle: string;
  value: string;
  description: string;
  label: ComponentLabel | null;
}

export interface PadShapeRect {
  kind: 'RECT';
  w: number;
  h: number;
  r: number;
}

export interface PadShapeEllipse {
  kind: 'ELLIPSE';
  w: number;
  h: number;
}

export interface PadRecord {
  layer: number;
  pin: string;
  x: number;
  y: number;
  rot: number;
  shape: PadShapeRect | PadShapeEllipse | null;
}

export interface FootprintShapePoly {
  kind: 'POLY';
  width: number;
  path: PathToken[];
}

export interface FootprintShapeFill {
  kind: 'FILL';
  paths: PathToken[][];
}

export type FootprintGraphic = FootprintShapePoly | FootprintShapeFill;

export interface FootprintRecord {
  id: string;
  title: string;
  pads: PadRecord[];
  silk: FootprintGraphic[];
  bodyShapes: FootprintGraphic[];
  pinShapes: FootprintGraphic[];
  floatingPins: FootprintGraphic[];
  markings: FootprintGraphic[];
}

export interface PcbBoardMeta {
  width: number;
  height: number;
  cornerRadius: number;
  thickness: number;
  copperThickness: number;
  originOffsetMm: { x: number; y: number };
}

export interface PcbSceneData {
  meta: {
    projectName: string;
    version: string;
    backupTime: string;
    unit: 'mm';
  };
  board: PcbBoardMeta;
  layers: Record<string, { id: number; code: string; name: string; color: string }>;
  polys: PolyRecord[];
  fills: FillRecord[];
  images: ImageRecord[];
  strings: StringRecord[];
  vias: ViaRecord[];
  components: ComponentRecord[];
  footprints: Record<string, FootprintRecord>;
}

export type SolderMaskThemeId = 'black-enig' | 'green-enig' | 'blue-hasl' | 'red-enig' | 'purple-enig' | 'white-black';

export interface SolderMaskTheme {
  id: SolderMaskThemeId;
  name: string;
  maskColor: string;
  maskOverCopperColor: string;
  silkColor: string;
  copperFinishColor: string;
  substrateColor: string;
  maskRoughness: number;
}

export interface LayerVisibility {
  topCopper: boolean;
  topMask: boolean;
  topSilk: boolean;
  bottomCopper: boolean;
  bottomMask: boolean;
  bottomSilk: boolean;
  buildingPins: boolean;
}

export interface DeveloperStat {
  value: string;
  label: string;
}

export interface DeveloperProfile {
  id: string;
  badgeNo: string;
  name: string;
  enName: string;
  handle: string;
  role: string;
  department: string;
  period: string;
  tags: string[];
  stats: [DeveloperStat, DeveloperStat, DeveloperStat];
  contributions: string[];
  /** Optional image URL or data URL for the circular avatar */
  avatarUrl?: string;
  /** Seed for deterministic heatmap & QR pattern */
  seed: number;
}
